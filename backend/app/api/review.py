import uuid

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.db.models import (
    Assignment,
    CriterionScore,
    Evaluation,
    GroupMember,
    Mark,
    RubricCriterion,
    Submission,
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

router = APIRouter(tags=["review"])


def _check_faculty_assignment(db: Session, assignment_id: uuid.UUID, user: dict) -> Assignment:
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": "Assignment not found."}})
    if user["role"] == "FACULTY" and not teaches_subject(db, uuid.UUID(user["id"]), assignment.subject_id):
        raise HTTPException(403, detail={"error": {"code": "FORBIDDEN", "message": "You do not teach this subject."}})
    return assignment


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
        has_flags = False
        if ev:
            has_flags = (
                db.query(CriterionScore)
                .filter(CriterionScore.evaluation_id == ev.id, CriterionScore.flagged.is_(True))
                .first()
                is not None
            )
        out.append(
            SubmissionListItem(
                id=sub.id,
                student_id=sub.student_id,
                group_id=sub.group_id,
                attempt_no=sub.attempt_no,
                status=sub.status,
                submitted_at=sub.submitted_at,
                is_late=sub.is_late,
                hours_late=sub.hours_late,
                total_ai_marks=ev.total_ai_marks if ev else None,
                has_flags=has_flags,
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
    return {"queued": ev is not None, "evaluation_id": str(ev.id) if ev else None}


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
    eval_ids = sched_svc.start_assignment_evaluation(db, assignment_id)
    return {"queued": len(eval_ids), "evaluation_ids": [str(eid) for eid in eval_ids]}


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

    return FileResponse(path=storage.open_path(sub.file_path))
