import uuid
from datetime import datetime, timezone

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db.models import (
    Assignment,
    AssignmentStatus,
    EvalStatus,
    Evaluation,
    Submission,
    SubmissionStatus,
)
from app.services.audit import write_audit
from app.services.state import InvalidTransition, transition


def queue_submission_evaluation(db: Session, sub: Submission, assignment: Assignment) -> Evaluation | None:
    """Idempotently create a QUEUED Evaluation row for (submission_id, rubric_version)."""
    existing = (
        db.query(Evaluation)
        .filter(
            Evaluation.submission_id == sub.id,
            Evaluation.rubric_version == assignment.rubric_version,
            Evaluation.status.in_([EvalStatus.QUEUED, EvalStatus.RUNNING, EvalStatus.DONE]),
        )
        .first()
    )
    if existing:
        return None

    settings = get_settings()
    ev = Evaluation(
        submission_id=sub.id,
        rubric_version=assignment.rubric_version,
        provider=settings.ai_provider,
        model=settings.ai_model,
        status=EvalStatus.QUEUED,
    )
    db.add(ev)
    if sub.status in {SubmissionStatus.SUBMITTED, SubmissionStatus.EVAL_FAILED, SubmissionStatus.AI_EVALUATED, SubmissionStatus.NEEDS_MANUAL, SubmissionStatus.FACULTY_REVIEWED}:
        sub.status = SubmissionStatus(
            transition("submission", sub.status.value, SubmissionStatus.EVALUATING.value)
        )
    db.flush()
    return ev


def start_assignment_evaluation(db: Session, assignment_id: uuid.UUID) -> list[uuid.UUID]:
    """Claim an assignment and queue/collect all pending evaluations for its latest submissions."""
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": "Assignment not found."}})

    if assignment.status == AssignmentStatus.PUBLISHED:
        assignment.status = AssignmentStatus(
            transition("assignment", assignment.status.value, AssignmentStatus.CLOSED.value)
        )
    if assignment.status in {AssignmentStatus.CLOSED, AssignmentStatus.EVALUATED}:
        try:
            assignment.status = AssignmentStatus(
                transition("assignment", assignment.status.value, AssignmentStatus.EVALUATING.value)
            )
        except InvalidTransition as exc:
            raise HTTPException(409, detail={"error": {"code": "STATE_CONFLICT", "message": str(exc)}}) from exc
    elif assignment.status != AssignmentStatus.EVALUATING:
        raise HTTPException(
            409,
            detail={
                "error": {
                    "code": "STATE_CONFLICT",
                    "message": f"assignment: {assignment.status.value} -> EVALUATING is not allowed",
                }
            },
        )

    subs = (
        db.query(Submission)
        .filter(Submission.assignment_id == assignment.id, Submission.is_latest.is_(True))
        .all()
    )
    eval_ids: list[uuid.UUID] = []
    for sub in subs:
        ev = queue_submission_evaluation(db, sub, assignment)
        if ev:
            eval_ids.append(ev.id)
        else:
            queued_ev = (
                db.query(Evaluation)
                .filter(
                    Evaluation.submission_id == sub.id,
                    Evaluation.rubric_version == assignment.rubric_version,
                    Evaluation.status == EvalStatus.QUEUED,
                )
                .first()
            )
            if queued_ev:
                eval_ids.append(queued_ev.id)

    write_audit(
        db,
        actor_id=None,
        action="ASSIGNMENT_START_EVALUATION",
        entity="assignments",
        entity_id=assignment.id,
        after={"queued_evaluations": len(eval_ids)},
    )
    if not eval_ids:
        maybe_complete_assignment(db, assignment)
    db.flush()
    return eval_ids


def find_due_assignments(db: Session, now: datetime | None = None) -> list[Assignment]:
    now = now or datetime.now(timezone.utc)
    return (
        db.query(Assignment)
        .filter(
            Assignment.status == AssignmentStatus.PUBLISHED,
            Assignment.deadline.isnot(None),
            Assignment.deadline <= now,
        )
        .all()
    )


def maybe_complete_assignment(db: Session, assignment: Assignment) -> bool:
    """Transition assignment EVALUATING -> EVALUATED when no latest submissions are still pending."""
    if assignment.status != AssignmentStatus.EVALUATING:
        return False
    pending = (
        db.query(Submission)
        .filter(
            Submission.assignment_id == assignment.id,
            Submission.is_latest.is_(True),
            Submission.status.in_([SubmissionStatus.SUBMITTED, SubmissionStatus.EVALUATING]),
        )
        .first()
    )
    if pending is not None:
        return False
    assignment.status = AssignmentStatus(
        transition("assignment", assignment.status.value, AssignmentStatus.EVALUATED.value)
    )
    write_audit(
        db,
        actor_id=None,
        action="ASSIGNMENT_EVALUATED",
        entity="assignments",
        entity_id=assignment.id,
        after={"status": assignment.status.value},
    )
    db.flush()
    return True
