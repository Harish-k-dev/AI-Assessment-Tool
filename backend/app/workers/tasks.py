import logging
import uuid
from datetime import datetime, timezone
from decimal import Decimal

from app.config import get_settings
from app.db.models import (
    Assignment,
    CriterionScore,
    EvalStatus,
    Evaluation,
    RubricCriterion,
    SampleDocument,
    Submission,
    SubmissionStatus,
)
from app.db.session import SessionLocal
from app.deps import get_provider, get_storage
from app.evaluation.errors import (
    CORRUPT_DOCUMENT_MESSAGE,
    EMPTY_DOCUMENT_MESSAGE,
    OCR_UNAVAILABLE_MESSAGE,
    EvaluationError,
    classify_provider_error,
    validate_provider_config,
)
from app.evaluation.evaluator import evaluate_text, extract_submission_text
from app.evaluation.normalizer import InvalidModelOutput
from app.services import marks as marks_svc
from app.services import scheduler as sched_svc
from app.services.state import transition
from app.workers.celery_app import celery_app

logger = logging.getLogger("app.workers.tasks")


@celery_app.task(name="app.workers.tasks.check_deadlines")
def check_deadlines() -> int:
    db = SessionLocal()
    queued = 0
    try:
        due = sched_svc.find_due_assignments(db)
        all_eval_ids: list[uuid.UUID] = []
        for assignment in due:
            eval_ids = sched_svc.start_assignment_evaluation(db, assignment.id)
            all_eval_ids.extend(eval_ids)
        db.commit()
        for eid in all_eval_ids:
            evaluate_submission.delay(str(eid))
        queued = len(all_eval_ids)
    except Exception:
        logger.exception("check_deadlines failed")
        db.rollback()
        raise
    finally:
        db.close()
    return queued


def _build_rubric_payload(criteria: list[RubricCriterion]) -> list[dict]:
    payload: list[dict] = []
    for c in criteria:
        item: dict = {"name": c.name, "max_marks": float(c.max_marks)}
        if c.description:
            item["description"] = c.description
        if c.levels_json:
            item["levels"] = c.levels_json
        payload.append(item)
    return payload


def run_evaluation(evaluation_id: str | uuid.UUID) -> str:
    """Execute a single queued/failed evaluation synchronously and update marks."""
    db = SessionLocal()
    stage = "init"
    ev_uuid = evaluation_id if isinstance(evaluation_id, uuid.UUID) else uuid.UUID(evaluation_id)
    sub_id_for_log = "-"
    try:
        ev = db.query(Evaluation).filter(Evaluation.id == ev_uuid).first()
        if not ev or ev.status not in {EvalStatus.QUEUED, EvalStatus.FAILED}:
            return "SKIPPED"

        sub = db.query(Submission).filter(Submission.id == ev.submission_id).first()
        sub_id_for_log = str(sub.id)
        assignment = db.query(Assignment).filter(Assignment.id == sub.assignment_id).first()
        criteria = (
            db.query(RubricCriterion)
            .filter(RubricCriterion.assignment_id == assignment.id)
            .order_by(RubricCriterion.position.asc())
            .all()
        )

        if sub.status in {SubmissionStatus.SUBMITTED, SubmissionStatus.EVAL_FAILED}:
            sub.status = SubmissionStatus(
                transition("submission", sub.status.value, SubmissionStatus.EVALUATING.value)
            )
        ev.status = EvalStatus.RUNNING
        ev.started_at = datetime.now(timezone.utc)
        ev.error = None
        db.commit()

        # Stage 1: Extract and COMMIT text immediately so provider errors never roll it back.
        stage = "extraction"
        storage = get_storage()
        if sub.file_path and (not sub.extracted_text or sub.extraction_quality in {None, "PARTIAL", "FAILED", "EMPTY", "OCR_UNAVAILABLE"}):
            local_path = storage.open_path(sub.file_path)
            text, quality = extract_submission_text(local_path)
            sub.extracted_text = text
            sub.extraction_quality = quality
            db.commit()
            logger.info(
                "Extraction completed eval=%s sub=%s quality=%s chars=%d",
                ev_uuid,
                sub_id_for_log,
                quality,
                len((text or "").strip()),
            )

        quality = sub.extraction_quality or ("GOOD" if (sub.extracted_text or "").strip() else "EMPTY")
        extracted = (sub.extracted_text or "").strip()

        if quality == "OCR_UNAVAILABLE":
            raise EvaluationError("OCR_UNAVAILABLE", OCR_UNAVAILABLE_MESSAGE, retryable=False)
        if quality == "FAILED":
            raise EvaluationError("EXTRACTION_FAILED", CORRUPT_DOCUMENT_MESSAGE, retryable=False)
        if quality == "EMPTY" or not extracted:
            sub.extraction_quality = "EMPTY"
            db.commit()
            raise EvaluationError("EMPTY_DOCUMENT", EMPTY_DOCUMENT_MESSAGE, retryable=False)

        # Stage 2: Validate provider config before calling AI.
        stage = "provider_config"
        settings = get_settings()
        validate_provider_config(settings.ai_provider, settings.ai_api_key, settings.ai_model)

        rubric_payload = _build_rubric_payload(criteria)
        sample_docs = db.query(SampleDocument).filter(SampleDocument.assignment_id == assignment.id).all()
        samples_payload: list[dict] = []
        for sdoc in sample_docs:
            if not sdoc.extracted_text and sdoc.file_path:
                s_text, _ = extract_submission_text(storage.open_path(sdoc.file_path))
                sdoc.extracted_text = s_text
                db.commit()
            if sdoc.extracted_text:
                samples_payload.append({"kind": sdoc.kind.value, "text": sdoc.extracted_text})

        # Stage 3: Invoke provider and normalize output.
        stage = "ai_evaluation"
        provider = get_provider()
        normalized, raw = evaluate_text(
            provider,
            title=assignment.title,
            core_idea=assignment.core_idea or "",
            rubric=rubric_payload,
            student_text=sub.extracted_text or "",
            assignment_type=assignment.type.value,
            samples=samples_payload,
            extraction_quality=quality,
        )

        # Stage 4: Persist scores & guard against stale (superseded) attempts.
        stage = "persistence"
        # Re-read is_latest from DB to avoid overwriting a newer submission's result.
        db.refresh(sub)
        raw_with_meta = dict(raw) if isinstance(raw, dict) else {}
        raw_with_meta["_meta"] = {
            "flag_reasons": {cr.name: cr.flag_reasons for cr in normalized.criteria if cr.flag_reasons},
            "injection_warning": normalized.injection_warning,
            "notes": normalized.notes or None,
        }

        # Clear any partial scores on retry of the same evaluation row.
        db.query(CriterionScore).filter(CriterionScore.evaluation_id == ev.id).delete()
        by_name = {c.name: c for c in criteria}
        for cr in normalized.criteria:
            rc = by_name[cr.name]
            db.add(
                CriterionScore(
                    evaluation_id=ev.id,
                    criterion_id=rc.id,
                    ai_marks=cr.awarded,
                    final_marks=cr.awarded,
                    reason=cr.reason,
                    evidence=cr.evidence,
                    confidence=Decimal(str(round(cr.confidence, 2))),
                    flagged=cr.flagged,
                )
            )

        ev.total_ai_marks = normalized.total
        ev.overall_confidence = Decimal(str(round(normalized.overall_confidence, 2)))
        ev.raw_output_json = raw_with_meta
        ev.status = EvalStatus.DONE
        ev.finished_at = datetime.now(timezone.utc)

        target_sub_status = (
            SubmissionStatus.NEEDS_MANUAL.value
            if normalized.needs_manual
            else SubmissionStatus.AI_EVALUATED.value
        )
        sub.status = SubmissionStatus(transition("submission", sub.status.value, target_sub_status))
        db.flush()

        if sub.is_latest:
            marks_svc.compute_and_upsert_marks(db, sub, assignment, ev)
            sched_svc.maybe_complete_assignment(db, assignment)
        else:
            logger.info(
                "Skipping marks/assignment completion for stale attempt eval=%s sub=%s",
                ev_uuid,
                sub_id_for_log,
            )

        db.commit()
        logger.info(
            "Evaluation DONE eval=%s sub=%s total=%s flagged=%d injection_warning=%s",
            ev_uuid,
            sub_id_for_log,
            normalized.total,
            sum(1 for c in normalized.criteria if c.flagged),
            bool(normalized.injection_warning),
        )
        return "DONE"
    except InvalidModelOutput as exc:
        db.rollback()
        err = EvaluationError(
            "MALFORMED_RESPONSE",
            f"AI returned invalid rubric output: {exc}",
            retryable=False,
        )
        logger.warning(
            "Evaluation failed stage=%s eval=%s sub=%s code=%s msg=%s",
            stage,
            ev_uuid,
            sub_id_for_log,
            err.code,
            err.message,
        )
        _record_failure(db, ev_uuid, err.format_stored())
        raise err from exc
    except EvaluationError as exc:
        db.rollback()
        logger.warning(
            "Evaluation failed stage=%s eval=%s sub=%s code=%s msg=%s",
            stage,
            ev_uuid,
            sub_id_for_log,
            exc.code,
            exc.message,
        )
        _record_failure(db, ev_uuid, exc.format_stored())
        raise
    except Exception as exc:
        db.rollback()
        classified = classify_provider_error(exc)
        logger.exception(
            "Evaluation failed stage=%s eval=%s sub=%s code=%s",
            stage,
            ev_uuid,
            sub_id_for_log,
            classified.code,
        )
        _record_failure(db, ev_uuid, classified.format_stored())
        raise classified from exc
    finally:
        db.close()


def _record_failure(db, ev_uuid: uuid.UUID, message: str) -> None:
    ev = db.query(Evaluation).filter(Evaluation.id == ev_uuid).first()
    if not ev:
        return
    ev.status = EvalStatus.FAILED
    ev.error = message
    ev.finished_at = datetime.now(timezone.utc)
    sub = db.query(Submission).filter(Submission.id == ev.submission_id).first()
    if sub and sub.status == SubmissionStatus.EVALUATING:
        sub.status = SubmissionStatus(
            transition("submission", sub.status.value, SubmissionStatus.EVAL_FAILED.value)
        )
    if sub and sub.is_latest:
        assignment = db.query(Assignment).filter(Assignment.id == sub.assignment_id).first()
        if assignment:
            sched_svc.maybe_complete_assignment(db, assignment)
    db.commit()


@celery_app.task(
    name="app.workers.tasks.evaluate_submission",
    bind=True,
    max_retries=3,
    default_retry_delay=30,
)
def evaluate_submission(self, evaluation_id: str) -> str:
    try:
        return run_evaluation(evaluation_id)
    except EvaluationError as exc:
        if not exc.retryable:
            logger.info("Not retrying permanent failure eval=%s code=%s", evaluation_id, exc.code)
            return "FAILED"
        raise self.retry(exc=exc)
    except Exception as exc:
        raise self.retry(exc=exc)
