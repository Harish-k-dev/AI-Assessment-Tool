"""Idempotent seed script: python -m app.seed"""
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from app.db.models import (
    Assignment,
    AssignmentStatus,
    AssignmentType,
    Enrollment,
    FacultySubject,
    RubricCriterion,
    Subject,
    User,
    UserRole,
)
from app.db.session import SessionLocal


def _get_or_create_user(db, *, email: str, name: str, role: UserRole, register_no: str | None = None) -> User:
    user = db.query(User).filter(User.email == email).first()
    if user:
        return user
    user = User(email=email, name=name, role=role, register_no=register_no)
    db.add(user)
    db.flush()
    return user


def _get_or_create_subject(db, *, code: str, name: str, department: str) -> Subject:
    subj = db.query(Subject).filter(Subject.code == code).first()
    if subj:
        return subj
    subj = Subject(code=code, name=name, department=department)
    db.add(subj)
    db.flush()
    return subj


def seed() -> None:
    db = SessionLocal()
    try:
        _get_or_create_user(db, email="admin@tce.edu", name="TCE Admin", role=UserRole.ADMIN)
        fac1 = _get_or_create_user(db, email="faculty1@tce.edu", name="Dr. Kavitha R", role=UserRole.FACULTY)
        fac2 = _get_or_create_user(db, email="faculty2@tce.edu", name="Prof. Karthik S", role=UserRole.FACULTY)

        students = [
            _get_or_create_user(
                db,
                email=f"student{i}@tce.edu",
                name=f"Student {i}",
                role=UserRole.STUDENT,
                register_no=f"22CS{i:03d}",
            )
            for i in range(1, 6)
        ]

        subj1 = _get_or_create_subject(db, code="22CS410", name="Design and Analysis of Algorithms", department="CSE")
        subj2 = _get_or_create_subject(db, code="22CS420", name="Operating Systems", department="CSE")

        for fac, subj in [(fac1, subj1), (fac2, subj2)]:
            if not db.query(FacultySubject).filter_by(faculty_id=fac.id, subject_id=subj.id).first():
                db.add(FacultySubject(faculty_id=fac.id, subject_id=subj.id))

        for st in students:
            for subj in (subj1, subj2):
                if not db.query(Enrollment).filter_by(student_id=st.id, subject_id=subj.id).first():
                    db.add(Enrollment(student_id=st.id, subject_id=subj.id))

        existing_assignment = (
            db.query(Assignment)
            .filter(Assignment.subject_id == subj1.id, Assignment.title == "Case Study: Sorting Algorithms")
            .first()
        )
        if not existing_assignment:
            a = Assignment(
                subject_id=subj1.id,
                created_by=fac1.id,
                type=AssignmentType.WRITTEN,
                title="Case Study: Sorting Algorithms",
                instructions="Compare Merge Sort and Quick Sort on time complexity, space complexity, and stability.",
                core_idea="Explain O(n log n) average cases, O(n^2) Quick Sort worst case, O(n) auxiliary space for Merge Sort, and stability.",
                max_marks=Decimal("25.00"),
                deadline=datetime.now(timezone.utc) + timedelta(days=7),
                status=AssignmentStatus.PUBLISHED,
                late_penalty_per_day=Decimal("5.00"),
                late_penalty_cap=Decimal("30.00"),
                hard_cutoff_days=3,
            )
            db.add(a)
            db.flush()
            db.add_all(
                [
                    RubricCriterion(
                        assignment_id=a.id,
                        position=1,
                        name="Complexity Analysis",
                        description="Accurate best, average, and worst-case time & space analysis.",
                        max_marks=Decimal("10.00"),
                    ),
                    RubricCriterion(
                        assignment_id=a.id,
                        position=2,
                        name="Trade-offs & Stability",
                        description="Clear comparison of stability, in-place behavior, and practical use cases.",
                        max_marks=Decimal("10.00"),
                    ),
                    RubricCriterion(
                        assignment_id=a.id,
                        position=3,
                        name="Clarity & Structure",
                        description="Well-organized explanation with concrete examples.",
                        max_marks=Decimal("5.00"),
                    ),
                ]
            )

        db.commit()
        print("Seed completed successfully.")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
