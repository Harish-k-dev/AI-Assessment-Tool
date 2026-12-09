import uuid

from sqlalchemy.orm import Session

from app.db.models import Enrollment, FacultySubject, GroupMember


def teaches_subject(db: Session, faculty_id: uuid.UUID, subject_id: uuid.UUID) -> bool:
    return (
        db.query(FacultySubject)
        .filter(
            FacultySubject.faculty_id == faculty_id,
            FacultySubject.subject_id == subject_id,
        )
        .first()
        is not None
    )


def enrolled_in(db: Session, student_id: uuid.UUID, subject_id: uuid.UUID) -> bool:
    return (
        db.query(Enrollment)
        .filter(
            Enrollment.student_id == student_id,
            Enrollment.subject_id == subject_id,
        )
        .first()
        is not None
    )


def owns_group(db: Session, student_id: uuid.UUID, group_id: uuid.UUID) -> bool:
    return (
        db.query(GroupMember)
        .filter(
            GroupMember.student_id == student_id,
            GroupMember.group_id == group_id,
        )
        .first()
        is not None
    )
