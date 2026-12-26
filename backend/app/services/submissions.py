import uuid
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path
from typing import BinaryIO

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db.models import (
    Assignment,
    AssignmentStatus,
    Enrollment,
    FacultySubject,
    Group,
    GroupMember,
    Subject,
    Submission,
    SubmissionStatus,
    User,
)
from app.security import email_allowed
from app.services import penalty
from app.services.audit import write_audit
from app.services.permissions import enrolled_in, owns_group
from app.storage.base import Storage

ALLOWED_SUBMISSION_EXTS = {".pdf", ".docx"}
VISIBLE_STUDENT_STATUSES = {
    AssignmentStatus.PUBLISHED,
    AssignmentStatus.CLOSED,
    AssignmentStatus.EVALUATING,
    AssignmentStatus.EVALUATED,
    AssignmentStatus.MARKS_RELEASED,
}


def list_student_subjects(db: Session, student_id: uuid.UUID) -> list[Subject]:
    return (
        db.query(Subject)
        .join(Enrollment, Enrollment.subject_id == Subject.id)
        .filter(Enrollment.student_id == student_id)
        .order_by(Subject.code.asc())
        .all()
    )


def list_faculty_subjects(db: Session, faculty_id: uuid.UUID) -> list[Subject]:
    return (
        db.query(Subject)
        .join(FacultySubject, FacultySubject.subject_id == Subject.id)
        .filter(FacultySubject.faculty_id == faculty_id)
        .order_by(Subject.code.asc())
        .all()
    )


def list_subject_assignments_for_student(
    db: Session, student_id: uuid.UUID, subject_id: uuid.UUID
) -> list[Assignment]:
    if not enrolled_in(db, student_id, subject_id):
        raise HTTPException(403, detail={"error": {"code": "FORBIDDEN", "message": "Not enrolled in this subject."}})
    return (
        db.query(Assignment)
        .filter(
            Assignment.subject_id == subject_id,
            Assignment.status.in_(VISIBLE_STUDENT_STATUSES),
        )
        .order_by(Assignment.deadline.asc().nullslast(), Assignment.created_at.desc())
        .all()
    )


def _get_student_assignment(db: Session, student_id: uuid.UUID, assignment_id: uuid.UUID) -> Assignment:
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment or assignment.status not in VISIBLE_STUDENT_STATUSES:
        raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": "Assignment not found."}})
    if not enrolled_in(db, student_id, assignment.subject_id):
        raise HTTPException(403, detail={"error": {"code": "FORBIDDEN", "message": "Not enrolled in this subject."}})
    return assignment


def _get_student_group_id(db: Session, student_id: uuid.UUID, assignment_id: uuid.UUID) -> uuid.UUID | None:
    gm = (
        db.query(GroupMember)
        .filter(GroupMember.assignment_id == assignment_id, GroupMember.student_id == student_id)
        .first()
    )
    return gm.group_id if gm else None


def get_student_attempts(db: Session, student_id: uuid.UUID, assignment: Assignment) -> list[Submission]:
    q = db.query(Submission).filter(Submission.assignment_id == assignment.id)
    if assignment.is_group:
        group_id = _get_student_group_id(db, student_id, assignment.id)
        if not group_id:
            return []
        q = q.filter(Submission.group_id == group_id)
    else:
        q = q.filter(Submission.student_id == student_id)
    return q.order_by(Submission.attempt_no.desc()).all()


def get_student_assignment_view(db: Session, student_id: uuid.UUID, assignment_id: uuid.UUID) -> dict:
    assignment = _get_student_assignment(db, student_id, assignment_id)
    attempts = get_student_attempts(db, student_id, assignment)
    now = datetime.now(timezone.utc)

    if assignment.deadline is None:
        hrs = 0.0
        pct = Decimal("0")
        allowed = assignment.status in {AssignmentStatus.PUBLISHED, AssignmentStatus.CLOSED}
    else:
        hrs = penalty.hours_late(now, assignment.deadline)
        pct = penalty.penalty_percent(hrs, assignment.late_penalty_per_day, assignment.late_penalty_cap)
        allowed = (
            assignment.status in {AssignmentStatus.PUBLISHED, AssignmentStatus.CLOSED}
            and penalty.accepts_submission(now, assignment.deadline, assignment.hard_cutoff_days)
        )

    closure_reason: str | None = None
    if not allowed:
        if assignment.status == AssignmentStatus.MARKS_RELEASED:
            closure_reason = "Marks have already been released for this assignment."
        elif assignment.status in {AssignmentStatus.EVALUATING, AssignmentStatus.EVALUATED}:
            closure_reason = "Evaluation is in progress or completed; submissions are closed."
        elif assignment.deadline is not None and not penalty.accepts_submission(now, assignment.deadline, assignment.hard_cutoff_days):
            closure_reason = "The hard cutoff deadline has passed."
        else:
            closure_reason = "This assignment is no longer accepting submissions."

    return {
        "assignment": assignment,
        "attempts": attempts,
        "penalty_preview": {
            "is_late": hrs > 0,
            "hours_late": Decimal(str(round(hrs, 2))),
            "penalty_percent": pct,
            "accepts_submission": allowed,
            "closure_reason": closure_reason,
        },
    }


def create_submission(
    db: Session,
    storage: Storage,
    student_id: uuid.UUID,
    assignment_id: uuid.UUID,
    filename: str,
    file_obj: BinaryIO,
    size_bytes: int,
) -> Submission:
    assignment = _get_student_assignment(db, student_id, assignment_id)
    if assignment.status not in {AssignmentStatus.PUBLISHED, AssignmentStatus.CLOSED}:
        raise HTTPException(409, detail={"error": {"code": "SUBMISSIONS_CLOSED", "message": "Assignment is no longer accepting submissions."}})

    now = datetime.now(timezone.utc)
    if assignment.deadline and not penalty.accepts_submission(now, assignment.deadline, assignment.hard_cutoff_days):
        raise HTTPException(409, detail={"error": {"code": "DEADLINE_PASSED", "message": "Hard cutoff deadline has passed."}})

    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_SUBMISSION_EXTS:
        raise HTTPException(400, detail={"error": {"code": "INVALID_FILE_TYPE", "message": "Only .pdf and .docx files are accepted."}})

    max_bytes = get_settings().max_upload_mb * 1024 * 1024
    if size_bytes > max_bytes:
        raise HTTPException(413, detail={"error": {"code": "FILE_TOO_LARGE", "message": "File exceeds 20 MB limit."}})

    group_id: uuid.UUID | None = None
    owner_student_id: uuid.UUID | None = None
    if assignment.is_group:
        group_id = _get_student_group_id(db, student_id, assignment.id)
        if not group_id:
            raise HTTPException(400, detail={"error": {"code": "NO_GROUP", "message": "Join or create a group before submitting."}})
        prev_q = db.query(Submission).filter(
            Submission.assignment_id == assignment.id,
            Submission.group_id == group_id,
            Submission.is_latest.is_(True),
        )
    else:
        owner_student_id = student_id
        prev_q = db.query(Submission).filter(
            Submission.assignment_id == assignment.id,
            Submission.student_id == student_id,
            Submission.is_latest.is_(True),
        )

    prev = prev_q.with_for_update().first()
    attempt_no = 1
    if prev:
        attempt_no = prev.attempt_no + 1
        prev.is_latest = False
        db.flush()

    hrs = penalty.hours_late(now, assignment.deadline) if assignment.deadline else 0.0
    submission_id = uuid.uuid4()
    key = f"storage/{assignment.id}/{submission_id}/{attempt_no}{ext}"
    storage.save(key, file_obj)

    rounded_hrs = Decimal(str(round(hrs, 2)))
    if hrs > 0 and rounded_hrs == 0:
        rounded_hrs = Decimal("0.01")

    submission = Submission(
        id=submission_id,
        assignment_id=assignment.id,
        student_id=owner_student_id,
        group_id=group_id,
        attempt_no=attempt_no,
        is_latest=True,
        status=SubmissionStatus.SUBMITTED,
        submitted_at=now,
        is_late=hrs > 0,
        hours_late=rounded_hrs,
        file_path=key,
    )
    db.add(submission)
    db.flush()
    write_audit(
        db,
        actor_id=student_id,
        action="SUBMISSION_CREATE",
        entity="submissions",
        entity_id=submission.id,
        after={"attempt_no": attempt_no, "is_late": submission.is_late},
    )
    return submission


def create_group(db: Session, student_id: uuid.UUID, assignment_id: uuid.UUID, name: str) -> Group:
    assignment = _get_student_assignment(db, student_id, assignment_id)
    if not assignment.is_group:
        raise HTTPException(400, detail={"error": {"code": "NOT_GROUP_ASSIGNMENT", "message": "This is not a group assignment."}})
    if _get_student_group_id(db, student_id, assignment.id):
        raise HTTPException(409, detail={"error": {"code": "ALREADY_IN_GROUP", "message": "You are already in a group for this assignment."}})

    group = Group(assignment_id=assignment.id, name=name.strip(), created_by=student_id)
    db.add(group)
    db.flush()
    db.add(GroupMember(group_id=group.id, student_id=student_id, assignment_id=assignment.id))
    db.flush()
    return group


def add_group_member(db: Session, actor_id: uuid.UUID, group_id: uuid.UUID, email: str) -> GroupMember:
    group = db.query(Group).filter(Group.id == group_id).with_for_update().first()
    if not group:
        raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": "Group not found."}})
    if not owns_group(db, actor_id, group.id):
        raise HTTPException(403, detail={"error": {"code": "FORBIDDEN", "message": "You are not a member of this group."}})

    assignment = db.query(Assignment).filter(Assignment.id == group.assignment_id).first()
    if assignment and assignment.deadline and datetime.now(timezone.utc) > assignment.deadline:
        raise HTTPException(409, detail={"error": {"code": "DEADLINE_PASSED", "message": "Cannot modify group after the deadline."}})
    if assignment and assignment.max_group_size:
        current_count = db.query(GroupMember).filter(GroupMember.group_id == group.id).count()
        if current_count >= assignment.max_group_size:
            raise HTTPException(409, detail={"error": {"code": "GROUP_FULL", "message": "Group has reached maximum size."}})

    target_user = db.query(User).filter(User.email == email.strip().lower(), User.is_active.is_(True)).first()
    if not target_user or not email_allowed(target_user.email, target_user.role):
        raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": "Student not found."}})
    if assignment and not enrolled_in(db, target_user.id, assignment.subject_id):
        raise HTTPException(400, detail={"error": {"code": "NOT_ENROLLED", "message": "Student is not enrolled in this subject."}})
    if _get_student_group_id(db, target_user.id, group.assignment_id):
        raise HTTPException(409, detail={"error": {"code": "ALREADY_IN_GROUP", "message": "Student is already in a group for this assignment."}})

    member = GroupMember(group_id=group.id, student_id=target_user.id, assignment_id=group.assignment_id)
    db.add(member)
    db.flush()
    return member


def remove_group_member(db: Session, actor_id: uuid.UUID, group_id: uuid.UUID, student_id: uuid.UUID) -> None:
    group = db.query(Group).filter(Group.id == group_id).with_for_update().first()
    if not group:
        raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": "Group not found."}})
    if actor_id != student_id and actor_id != group.created_by:
        raise HTTPException(403, detail={"error": {"code": "FORBIDDEN", "message": "Only the student or group creator can remove a member."}})

    assignment = db.query(Assignment).filter(Assignment.id == group.assignment_id).first()
    if assignment and assignment.deadline and datetime.now(timezone.utc) > assignment.deadline:
        raise HTTPException(409, detail={"error": {"code": "DEADLINE_PASSED", "message": "Cannot modify group after the deadline."}})

    member = (
        db.query(GroupMember)
        .filter(GroupMember.group_id == group_id, GroupMember.student_id == student_id)
        .first()
    )
    if not member:
        raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": "Member not found in group."}})
    db.delete(member)
    db.flush()
