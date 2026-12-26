import logging
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.evaluation.errors import EvaluationError

logger = logging.getLogger("app.api.review")

from app.db.models import (
    Assignment,
    CriterionScore,
    Evaluation,
    Group,
    GroupMember,
    Mark,
    RubricCriterion,
    Submission,
    User,
)
from app.deps import get_db, get_storage
from app.schemas.review import (
    CriterionScoreOut,
    CriterionScorePatch,
    EvaluationOut,
    MarkOut,
    ReleaseSummaryOut,
    SubmissionDetailOut,
    SubmissionListItem,
    SubmissionMarksPatch,
)
from app.security import current_user, require_role
from app.services import marks as marks_svc
from app.services import scheduler as sched_svc
from app.services.permissions import teaches_subject
from app.storage.base import Storage
from app.workers.tasks import run_evaluation

router = APIRouter(tags=["review"])


def _check_faculty_assignment(db: Session, assignment_id: uuid.UUID, user: dict) -> Assignment:
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": "Assignment not found."}})
    if user["role"] == "FACULTY" and not teaches_subject(db, uuid.UUID(user["id"]), assignment.subject_id):
        raise HTTPException(403, detail={"error": {"code": "FORBIDDEN", "message": "You do not teach this subject."}})
    return assignment


def _submission_owner_label(db: Session, sub: Submission) -> tuple[str | None, str | None]:
    if sub.student_id is not None:
        student = db.query(User).filter(User.id == sub.student_id).first()
        if student:
            return student.name, student.register_no
    if sub.group_id is not None:
        group = db.query(Group).filter(Group.id == sub.group_id).first()
        if group:
            return group.name, None
    return None, None


@router.get("/assignments/{assignment_id}/submissions", response_model=list[SubmissionListItem])
def list_assignment_submissions(
    assignment_id: uuid.UUID,
    user: dict = Depends(require_role("FACULTY", "ADMIN")),
    db: Session = Depends(get_db),
):
    _check_faculty_assignment(db, assignment_id, user)
    subs = (
        db.query(Submission)
        .filter(Submission.assignment_id == assignment_id, Submission.is_latest.is_(True))
        .order_by(Submission.submitted_at.desc())
        .all()
    )
    out: list[SubmissionListItem] = []
    for sub in subs:
        ev = (
            db.query(Evaluation)
            .filter(Evaluation.submission_id == sub.id)
            .order_by(Evaluation.created_at.desc())
            .first()
        )
        flagged_count = 0
        if ev:
            flagged_count = (
                db.query(CriterionScore)
                .filter(CriterionScore.evaluation_id == ev.id, CriterionScore.flagged.is_(True))
                .count()
            )
        marks = db.query(Mark).filter(Mark.submission_id == sub.id).all()
        final_total = marks[0].final_total if marks else None
        student_name, register_no = _submission_owner_label(db, sub)
        ai_total = ev.total_ai_marks if ev else None
        out.append(
            SubmissionListItem(
                id=sub.id,
                student_id=sub.student_id,
                group_id=sub.group_id,
                student_name=student_name,
                register_no=register_no,
                attempt_no=sub.attempt_no,
                status=sub.status,
                submitted_at=sub.submitted_at,
                is_late=sub.is_late,
                hours_late=sub.hours_late,
                total_ai_marks=ai_total,
                ai_total=ai_total,
                final_total=final_total,
                has_flags=flagged_count > 0,
                flagged_count=flagged_count,
            )
        )
    return out


@router.get("/submissions/{submission_id}", response_model=SubmissionDetailOut)
def get_submission_detail(
    submission_id: uuid.UUID,
    user: dict = Depends(require_role("FACULTY", "ADMIN")),
    db: Session = Depends(get_db),
):
    sub = db.query(Submission).filter(Submission.id == submission_id).first()
    if not sub:
        raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": "Submission not found."}})
    _check_faculty_assignment(db, sub.assignment_id, user)

    ev = (
        db.query(Evaluation)
        .filter(Evaluation.submission_id == sub.id)
        .order_by(Evaluation.created_at.desc())
        .first()
    )
    eval_out: EvaluationOut | None = None
    if ev:
        meta = ev.raw_output_json.get("_meta", {}) if isinstance(ev.raw_output_json, dict) else {}
        flag_reasons_map = meta.get("flag_reasons", {}) if isinstance(meta, dict) else {}
        rows = (
            db.query(CriterionScore, RubricCriterion)
            .join(RubricCriterion, RubricCriterion.id == CriterionScore.criterion_id)
            .filter(CriterionScore.evaluation_id == ev.id)
            .order_by(RubricCriterion.position.asc())
            .all()
        )
        eval_out = EvaluationOut(
            id=ev.id,
            rubric_version=ev.rubric_version,
            provider=ev.provider,
            model=ev.model,
            status=ev.status,
            total_ai_marks=ev.total_ai_marks,
            overall_confidence=ev.overall_confidence,
            error=ev.error,
            injection_warning=meta.get("injection_warning") if isinstance(meta, dict) else None,
            notes=meta.get("notes") if isinstance(meta, dict) else None,
            scores=[
                CriterionScoreOut(
                    id=cs.id,
                    criterion_id=cs.criterion_id,
                    criterion_name=rc.name,
                    max_marks=rc.max_marks,
                    ai_marks=cs.ai_marks,
                    final_marks=cs.final_marks,
                    reason=cs.reason,
                    evidence=cs.evidence,
                    confidence=cs.confidence,
                    flagged=cs.flagged,
                    flag_reason=(
                        "; ".join(flag_reasons_map[rc.name])
                        if rc.name in flag_reasons_map and flag_reasons_map[rc.name]
                        else ("Flagged for manual review (check confidence or evidence)" if cs.flagged else None)
                    ),
                    edited_by=cs.edited_by,
                )
                for cs, rc in rows
            ],
        )

    marks = db.query(Mark).filter(Mark.submission_id == sub.id).all()
    return SubmissionDetailOut(
        id=sub.id,
        assignment_id=sub.assignment_id,
        student_id=sub.student_id,
        group_id=sub.group_id,
        attempt_no=sub.attempt_no,
        status=sub.status,
        submitted_at=sub.submitted_at,
        is_late=sub.is_late,
        hours_late=sub.hours_late,
        file_path=sub.file_path,
        extracted_text=sub.extracted_text,
        extraction_quality=sub.extraction_quality,
        evaluation=eval_out,
        marks=marks,
    )


@router.patch("/criterion-scores/{score_id}")
def patch_criterion_score(
    score_id: uuid.UUID,
    body: CriterionScorePatch,
    user: dict = Depends(require_role("FACULTY")),
    db: Session = Depends(get_db),
):
    score = marks_svc.edit_criterion_score(
        db, score_id, uuid.UUID(user["id"]), body.final_marks, body.reason
    )
    return {"id": str(score.id), "final_marks": str(score.final_marks), "reason": score.reason}


@router.patch("/submissions/{submission_id}/marks", response_model=list[MarkOut])
def patch_submission_marks(
    submission_id: uuid.UUID,
    body: SubmissionMarksPatch,
    user: dict = Depends(require_role("FACULTY")),
    db: Session = Depends(get_db),
):
    overrides = [ov.model_dump() for ov in body.overrides] if body.overrides else None
    return marks_svc.update_submission_marks(
        db, submission_id, uuid.UUID(user["id"]), body.remarks, overrides
    )


@router.post("/submissions/{submission_id}/approve")
def approve_submission(
    submission_id: uuid.UUID,
    user: dict = Depends(require_role("FACULTY")),
    db: Session = Depends(get_db),
):
    sub = marks_svc.approve_submission(db, submission_id, uuid.UUID(user["id"]))
    return {"id": str(sub.id), "status": sub.status.value}


@router.post("/submissions/{submission_id}/re-evaluate")
def re_evaluate_submission(
    submission_id: uuid.UUID,
    user: dict = Depends(require_role("FACULTY")),
    db: Session = Depends(get_db),
):
    sub = db.query(Submission).filter(Submission.id == submission_id).first()
    if not sub:
        raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": "Submission not found."}})
    assignment = _check_faculty_assignment(db, sub.assignment_id, user)
    ev = sched_svc.queue_submission_evaluation(db, sub, assignment)
    if not ev:
        return {"queued": False, "evaluation_id": None, "status": "SKIPPED"}
    ev_id = ev.id
    db.commit()
    try:
        outcome = run_evaluation(ev_id)
        err_msg = None
    except EvaluationError as exc:
        logger.warning("Re-evaluation failed eval=%s sub=%s code=%s", ev_id, submission_id, exc.code)
        outcome = "FAILED"
        err_msg = exc.format_stored()
    except Exception:
        logger.exception("Unexpected re-evaluation failure eval=%s sub=%s", ev_id, submission_id)
        outcome = "FAILED"
        err_msg = "Unexpected evaluation failure. Check backend logs."
    return {"queued": True, "evaluation_id": str(ev_id), "status": outcome, "error": err_msg}


@router.post("/assignments/{assignment_id}/approve-unflagged")
def approve_unflagged(
    assignment_id: uuid.UUID,
    user: dict = Depends(require_role("FACULTY")),
    db: Session = Depends(get_db),
):
    count = marks_svc.approve_unflagged(db, assignment_id, uuid.UUID(user["id"]))
    return {"approved_count": count}


@router.get("/assignments/{assignment_id}/release-summary", response_model=ReleaseSummaryOut)
def release_summary(
    assignment_id: uuid.UUID,
    user: dict = Depends(require_role("FACULTY")),
    db: Session = Depends(get_db),
):
    return marks_svc.get_release_summary(db, assignment_id, uuid.UUID(user["id"]))


@router.post("/assignments/{assignment_id}/release")
def release_marks(
    assignment_id: uuid.UUID,
    user: dict = Depends(require_role("FACULTY")),
    db: Session = Depends(get_db),
):
    return marks_svc.release_marks(db, assignment_id, uuid.UUID(user["id"]))


@router.post("/internal/assignments/{assignment_id}/start-evaluation")
def start_evaluation(
    assignment_id: uuid.UUID,
    user: dict = Depends(require_role("FACULTY", "ADMIN")),
    db: Session = Depends(get_db),
):
    _check_faculty_assignment(db, assignment_id, user)
    eval_ids = sched_svc.start_assignment_evaluation(db, assignment_id)
    db.commit()

    completed = 0
    failed = 0
    errors_out: list[dict] = []
    for eid in eval_ids:
        try:
            outcome = run_evaluation(eid)
            if outcome == "DONE":
                completed += 1
        except EvaluationError as exc:
            failed += 1
            logger.warning("start_evaluation failed eval=%s code=%s", eid, exc.code)
            errors_out.append({"evaluation_id": str(eid), "code": exc.code, "message": exc.message})
        except Exception:
            failed += 1
            logger.exception("Unexpected start_evaluation failure eval=%s", eid)
            errors_out.append(
                {
                    "evaluation_id": str(eid),
                    "code": "EVALUATION_ERROR",
                    "message": "Unexpected evaluation failure. Check backend logs.",
                }
            )

    db.expire_all()
    subs = (
        db.query(Submission)
        .filter(Submission.assignment_id == assignment_id, Submission.is_latest.is_(True))
        .all()
    )
    marks_out: list[dict] = []
    for sub in subs:
        student_name, register_no = _submission_owner_label(db, sub)
        for m in db.query(Mark).filter(Mark.submission_id == sub.id).all():
            marks_out.append(
                {
                    "submission_id": str(sub.id),
                    "student_id": str(m.student_id),
                    "student_name": student_name,
                    "register_no": register_no,
                    "raw_total": str(m.raw_total),
                    "penalty_percent": str(m.penalty_percent),
                    "final_total": str(m.final_total),
                }
            )

    return {
        "queued": len(eval_ids),
        "completed": completed,
        "failed": failed,
        "evaluation_ids": [str(eid) for eid in eval_ids],
        "errors": errors_out,
        "marks": marks_out,
    }


@router.get("/submissions/{submission_id}/file")
def download_submission_file(
    submission_id: uuid.UUID,
    user: dict = Depends(current_user),
    db: Session = Depends(get_db),
    storage: Storage = Depends(get_storage),
):
    sub = db.query(Submission).filter(Submission.id == submission_id).first()
    if not sub or not sub.file_path:
        raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": "File not found."}})

    uid = uuid.UUID(user["id"])
    role = user["role"]
    if role == "STUDENT":
        owns = sub.student_id == uid
        if not owns and sub.group_id is not None:
            owns = (
                db.query(GroupMember)
                .filter(GroupMember.group_id == sub.group_id, GroupMember.student_id == uid)
                .first()
                is not None
            )
        if not owns:
            raise HTTPException(403, detail={"error": {"code": "FORBIDDEN", "message": "Access denied."}})
    elif role == "FACULTY":
        _check_faculty_assignment(db, sub.assignment_id, user)

    file_path = storage.open_path(sub.file_path)
    if not Path(file_path).is_file():
        raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": "File not found on disk."}})
    return FileResponse(path=file_path)
