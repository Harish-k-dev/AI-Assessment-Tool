import uuid
from datetime import datetime, timezone
from decimal import Decimal

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.db.models import (
    Assignment,
    AssignmentStatus,
    CriterionScore,
    EvalStatus,
    Evaluation,
    GroupMember,
    Mark,
    Submission,
    SubmissionStatus,
)
from app.services import penalty
from app.services.audit import write_audit
from app.services.permissions import teaches_subject
from app.services.state import InvalidTransition, transition


def _get_submission_for_faculty(db: Session, submission_id: uuid.UUID, faculty_id: uuid.UUID) -> tuple[Submission, Assignment]:
    sub = db.query(Submission).filter(Submission.id == submission_id).first()
    if not sub:
        raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": "Submission not found."}})
    assignment = db.query(Assignment).filter(Assignment.id == sub.assignment_id).first()
    if not assignment or not teaches_subject(db, faculty_id, assignment.subject_id):
        raise HTTPException(403, detail={"error": {"code": "FORBIDDEN", "message": "You do not teach this subject."}})
    return sub, assignment


def _target_student_ids(db: Session, sub: Submission) -> list[uuid.UUID]:
    if sub.student_id is not None:
        return [sub.student_id]
    if sub.group_id is not None:
        rows = db.query(GroupMember.student_id).filter(GroupMember.group_id == sub.group_id).all()
        return [r[0] for r in rows]
    return []


def compute_and_upsert_marks(db: Session, sub: Submission, assignment: Assignment, evaluation: Evaluation) -> list[Mark]:
    """Compute raw_total from CriterionScore.final_marks and apply late penalty in code."""
    scores = db.query(CriterionScore).filter(CriterionScore.evaluation_id == evaluation.id).all()
    raw_total = sum((Decimal(s.final_marks) for s in scores), Decimal("0"))
    hrs = float(sub.hours_late or 0)
    pct = penalty.penalty_percent(hrs, assignment.late_penalty_per_day, assignment.late_penalty_cap)
    final_total = penalty.apply_penalty(raw_total, pct)

    upserted: list[Mark] = []
    for sid in _target_student_ids(db, sub):
        mark = db.query(Mark).filter(Mark.submission_id == sub.id, Mark.student_id == sid).first()
        if mark is None:
            mark = Mark(
                submission_id=sub.id,
                student_id=sid,
                raw_total=raw_total,
                penalty_percent=pct,
                final_total=final_total,
            )
            db.add(mark)
        elif not mark.is_overridden:
            mark.raw_total = raw_total
            mark.penalty_percent = pct
            mark.final_total = final_total
        upserted.append(mark)

    db.flush()
    return upserted


def edit_criterion_score(
    db: Session,
    score_id: uuid.UUID,
    faculty_id: uuid.UUID,
    final_marks: Decimal,
    reason: str | None = None,
) -> CriterionScore:
    score = db.query(CriterionScore).filter(CriterionScore.id == score_id).first()
    if not score:
        raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": "Criterion score not found."}})
    evaluation = db.query(Evaluation).filter(Evaluation.id == score.evaluation_id).first()
    if not evaluation:
        raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": "Evaluation not found."}})

    sub, assignment = _get_submission_for_faculty(db, evaluation.submission_id, faculty_id)

    before = {"final_marks": str(score.final_marks), "reason": score.reason}
    score.final_marks = final_marks
    if reason is not None:
        score.reason = reason
    score.edited_by = faculty_id
    db.flush()

    compute_and_upsert_marks(db, sub, assignment, evaluation)
    write_audit(
        db,
        actor_id=faculty_id,
        action="CRITERION_SCORE_EDIT",
        entity="criterion_scores",
        entity_id=score.id,
        before=before,
        after={"final_marks": str(score.final_marks), "reason": score.reason},
    )
    return score


def update_submission_marks(
    db: Session,
    submission_id: uuid.UUID,
    faculty_id: uuid.UUID,
    remarks: str | None,
    overrides: list[dict] | None,
) -> list[Mark]:
    sub, _ = _get_submission_for_faculty(db, submission_id, faculty_id)
    marks = db.query(Mark).filter(Mark.submission_id == sub.id).all()
    by_student = {m.student_id: m for m in marks}

    if remarks is not None:
        for m in marks:
            m.remarks = remarks

    if overrides:
        for ov in overrides:
            sid = ov["student_id"]
            m = by_student.get(sid)
            if not m:
                raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": f"Mark not found for student {sid}."}})
            before = {"final_total": str(m.final_total), "is_overridden": m.is_overridden}
            m.final_total = ov["final_total"]
            m.is_overridden = True
            if ov.get("remarks") is not None:
                m.remarks = ov["remarks"]
            write_audit(
                db,
                actor_id=faculty_id,
                action="MARK_OVERRIDE",
                entity="marks",
                entity_id=m.id,
                before=before,
                after={"final_total": str(m.final_total), "is_overridden": True},
            )

    db.flush()
    return marks


def approve_submission(db: Session, submission_id: uuid.UUID, faculty_id: uuid.UUID) -> Submission:
    sub, _ = _get_submission_for_faculty(db, submission_id, faculty_id)

    if sub.extraction_quality == "EMPTY":
        raise HTTPException(
            409,
            detail={
                "error": {
                    "code": "EMPTY_DOCUMENT",
                    "message": "Cannot approve an empty document submission. Ask the student to upload a valid file.",
                }
            },
        )

    latest_done = (
        db.query(Evaluation)
        .filter(Evaluation.submission_id == sub.id, Evaluation.status == EvalStatus.DONE)
        .order_by(Evaluation.created_at.desc())
        .first()
    )
    has_scores = (
        latest_done is not None
        and db.query(CriterionScore).filter(CriterionScore.evaluation_id == latest_done.id).first()
        is not None
    )
    if not has_scores:
        raise HTTPException(
            409,
            detail={
                "error": {
                    "code": "NO_SCORES",
                    "message": "Cannot approve a submission without evaluated criterion scores.",
                }
            },
        )

    try:
        target = transition("submission", sub.status.value, SubmissionStatus.FACULTY_REVIEWED.value)
    except InvalidTransition as exc:
        raise HTTPException(409, detail={"error": {"code": "STATE_CONFLICT", "message": str(exc)}}) from exc

    before = sub.status.value
    sub.status = SubmissionStatus(target)
    db.flush()
    write_audit(
        db,
        actor_id=faculty_id,
        action="SUBMISSION_APPROVE",
        entity="submissions",
        entity_id=sub.id,
        before={"status": before},
        after={"status": sub.status.value},
    )
    return sub


def approve_unflagged(db: Session, assignment_id: uuid.UUID, faculty_id: uuid.UUID) -> int:
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": "Assignment not found."}})
    if not teaches_subject(db, faculty_id, assignment.subject_id):
        raise HTTPException(403, detail={"error": {"code": "FORBIDDEN", "message": "You do not teach this subject."}})

    subs = (
        db.query(Submission)
        .filter(
            Submission.assignment_id == assignment.id,
            Submission.is_latest.is_(True),
            Submission.status == SubmissionStatus.AI_EVALUATED,
        )
        .all()
    )
    approved = 0
    for sub in subs:
        latest_eval = (
            db.query(Evaluation)
            .filter(Evaluation.submission_id == sub.id, Evaluation.status == EvalStatus.DONE)
            .order_by(Evaluation.created_at.desc())
            .first()
        )
        if not latest_eval:
            continue
        has_flag = (
            db.query(CriterionScore)
            .filter(CriterionScore.evaluation_id == latest_eval.id, CriterionScore.flagged.is_(True))
            .first()
            is not None
        )
        if not has_flag:
            sub.status = SubmissionStatus(
                transition("submission", sub.status.value, SubmissionStatus.FACULTY_REVIEWED.value)
            )
            approved += 1

    db.flush()
    write_audit(
        db,
        actor_id=faculty_id,
        action="ASSIGNMENT_APPROVE_UNFLAGGED",
        entity="assignments",
        entity_id=assignment.id,
        after={"approved_count": approved},
    )
    return approved


def get_release_summary(db: Session, assignment_id: uuid.UUID, faculty_id: uuid.UUID) -> dict:
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": "Assignment not found."}})
    if not teaches_subject(db, faculty_id, assignment.subject_id):
        raise HTTPException(403, detail={"error": {"code": "FORBIDDEN", "message": "You do not teach this subject."}})

    subs = (
        db.query(Submission)
        .filter(Submission.assignment_id == assignment.id, Submission.is_latest.is_(True))
        .all()
    )
    reviewed = sum(1 for s in subs if s.status in {SubmissionStatus.FACULTY_REVIEWED, SubmissionStatus.RELEASED})
    flagged = 0
    for s in subs:
        ev = (
            db.query(Evaluation)
            .filter(Evaluation.submission_id == s.id, Evaluation.status == EvalStatus.DONE)
            .order_by(Evaluation.created_at.desc())
            .first()
        )
        if ev and db.query(CriterionScore).filter(CriterionScore.evaluation_id == ev.id, CriterionScore.flagged.is_(True)).first():
            flagged += 1

    return {
        "total": len(subs),
        "reviewed": reviewed,
        "unreviewed": len(subs) - reviewed,
        "flagged": flagged,
    }


def release_marks(db: Session, assignment_id: uuid.UUID, faculty_id: uuid.UUID) -> dict:
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": "Assignment not found."}})
    if not teaches_subject(db, faculty_id, assignment.subject_id):
        raise HTTPException(403, detail={"error": {"code": "FORBIDDEN", "message": "You do not teach this subject."}})

    try:
        target_assignment_status = transition(
            "assignment", assignment.status.value, AssignmentStatus.MARKS_RELEASED.value
        )
    except InvalidTransition as exc:
        raise HTTPException(409, detail={"error": {"code": "STATE_CONFLICT", "message": str(exc)}}) from exc

    now = datetime.now(timezone.utc)
    subs = (
        db.query(Submission)
        .filter(Submission.assignment_id == assignment.id, Submission.is_latest.is_(True))
        .all()
    )
    released_marks = 0
    for sub in subs:
        if sub.status == SubmissionStatus.FACULTY_REVIEWED:
            sub.status = SubmissionStatus(
                transition("submission", sub.status.value, SubmissionStatus.RELEASED.value)
            )
        marks = db.query(Mark).filter(Mark.submission_id == sub.id).all()
        for m in marks:
            if m.released_at is None:
                m.released_at = now
                released_marks += 1

    before_status = assignment.status.value
    assignment.status = AssignmentStatus(target_assignment_status)
    db.flush()
    write_audit(
        db,
        actor_id=faculty_id,
        action="MARKS_RELEASE",
        entity="assignments",
        entity_id=assignment.id,
        before={"status": before_status},
        after={"status": assignment.status.value, "released_marks": released_marks},
    )
    return {"released_marks": released_marks, "submissions": len(subs)}
