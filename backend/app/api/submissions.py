import uuid

from fastapi import APIRouter, Depends, File, UploadFile
from sqlalchemy.orm import Session

from app.deps import get_db, get_storage
from app.schemas.admin import SubjectOut
from app.schemas.submissions import (
    StudentAssignmentOut,
    StudentAssignmentViewOut,
    SubmissionOut,
)
from app.security import require_role
from app.services import submissions as svc
from app.storage.base import Storage

router = APIRouter(tags=["student-submissions"])


@router.get("/me/subjects", response_model=list[SubjectOut])
def my_subjects(
    user: dict = Depends(require_role("STUDENT", "FACULTY")),
    db: Session = Depends(get_db),
):
    if user["role"] == "FACULTY":
        return svc.list_faculty_subjects(db, uuid.UUID(user["id"]))
    return svc.list_student_subjects(db, uuid.UUID(user["id"]))


@router.get("/subjects/{subject_id}/assignments", response_model=list[StudentAssignmentOut])
def subject_assignments(
    subject_id: uuid.UUID,
    user: dict = Depends(require_role("STUDENT")),
    db: Session = Depends(get_db),
):
    return svc.list_subject_assignments_for_student(db, uuid.UUID(user["id"]), subject_id)


@router.get("/assignments/{assignment_id}/student-view", response_model=StudentAssignmentViewOut)
def student_assignment_view(
    assignment_id: uuid.UUID,
    user: dict = Depends(require_role("STUDENT")),
    db: Session = Depends(get_db),
):
    return svc.get_student_assignment_view(db, uuid.UUID(user["id"]), assignment_id)


@router.post("/assignments/{assignment_id}/submissions", response_model=SubmissionOut, status_code=201)
def upload_submission(
    assignment_id: uuid.UUID,
    file: UploadFile = File(...),
    user: dict = Depends(require_role("STUDENT")),
    db: Session = Depends(get_db),
    storage: Storage = Depends(get_storage),
):
    file.file.seek(0, 2)
    size_bytes = file.file.tell()
    file.file.seek(0)
    return svc.create_submission(
        db,
        storage,
        uuid.UUID(user["id"]),
        assignment_id,
        file.filename or "submission.pdf",
        file.file,
        size_bytes,
    )


@router.get("/assignments/{assignment_id}/my-submissions", response_model=list[SubmissionOut])
def my_submissions(
    assignment_id: uuid.UUID,
    user: dict = Depends(require_role("STUDENT")),
    db: Session = Depends(get_db),
):
    view = svc.get_student_assignment_view(db, uuid.UUID(user["id"]), assignment_id)
    return view["attempts"]
