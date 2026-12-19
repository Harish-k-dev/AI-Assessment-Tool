import uuid
from datetime import datetime, timezone
from decimal import Decimal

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
from app.evaluation.evaluator import evaluate_text, extract_submission_text
from app.services import marks as marks_svc
from app.services import scheduler as sched_svc
from app.services.state import transition
from app.workers.celery_app import celery_app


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
        db.rollback()
        raise
    finally:
        db.close()
    return queued


def run_evaluation(evaluation_id: str | uuid.UUID) -> str:
    """Execute a single queued/failed evaluation synchronously and update marks."""
    db = SessionLocal()
    try:
        ev_uuid = evaluation_id if isinstance(evaluation_id, uuid.UUID) else uuid.UUID(evaluation_id)
        ev = db.query(Evaluation).filter(Evaluation.id == ev_uuid).first()
        if not ev or ev.status not in {EvalStatus.QUEUED, EvalStatus.FAILED}:
            return "SKIPPED"

        sub = db.query(Submission).filter(Submission.id == ev.submission_id).first()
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
        db.commit()

        storage = get_storage()
        if not sub.extracted_text and sub.file_path:
            local_path = storage.open_path(sub.file_path)
            text, quality = extract_submission_text(local_path)
            sub.extracted_text = text
            sub.extraction_quality = quality

        rubric_payload = [{"name": c.name, "max_marks": float(c.max_marks)} for c in criteria]
        sample_docs = db.query(SampleDocument).filter(SampleDocument.assignment_id == assignment.id).all()
        samples_payload: list[dict] = []
        for sdoc in sample_docs:
            if not sdoc.extracted_text and sdoc.file_path:
                s_text, _ = extract_submission_text(storage.open_path(sdoc.file_path))
                sdoc.extracted_text = s_text
            if sdoc.extracted_text:
                samples_payload.append({"kind": sdoc.kind.value, "text": sdoc.extracted_text})

        provider = get_provider()
        normalized, raw = evaluate_text(
            provider,
            title=assignment.title,
            core_idea=assignment.core_idea or "",
            rubric=rubric_payload,
            student_text=sub.extracted_text or "",
            assignment_type=assignment.type.value,
            samples=samples_payload,
            extraction_quality=sub.extraction_quality or "GOOD",
        )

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
        ev.raw_output_json = raw
        ev.status = EvalStatus.DONE
        ev.finished_at = datetime.now(timezone.utc)

        target_sub_status = (
            SubmissionStatus.NEEDS_MANUAL.value
            if normalized.needs_manual
            else SubmissionStatus.AI_EVALUATED.value
        )
        sub.status = SubmissionStatus(transition("submission", sub.status.value, target_sub_status))
        db.flush()

        marks_svc.compute_and_upsert_marks(db, sub, assignment, ev)
        sched_svc.maybe_complete_assignment(db, assignment)
        db.commit()
        return "DONE"
    except Exception as exc:
        db.rollback()
        ev_uuid = evaluation_id if isinstance(evaluation_id, uuid.UUID) else uuid.UUID(evaluation_id)
        ev = db.query(Evaluation).filter(Evaluation.id == ev_uuid).first()
        if ev:
            ev.status = EvalStatus.FAILED
            ev.error = str(exc)
            sub = db.query(Submission).filter(Submission.id == ev.submission_id).first()
            if sub and sub.status == SubmissionStatus.EVALUATING:
                sub.status = SubmissionStatus(
                    transition("submission", sub.status.value, SubmissionStatus.EVAL_FAILED.value)
                )
            if sub:
                assignment = db.query(Assignment).filter(Assignment.id == sub.assignment_id).first()
                if assignment:
                    sched_svc.maybe_complete_assignment(db, assignment)
            db.commit()
        raise
    finally:
        db.close()


@celery_app.task(
    name="app.workers.tasks.evaluate_submission",
    bind=True,
    max_retries=3,
    default_retry_delay=30,
)
def evaluate_submission(self, evaluation_id: str) -> str:
    try:
        return run_evaluation(evaluation_id)
    except Exception as exc:
        raise self.retry(exc=exc)
