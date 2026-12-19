import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from sqlalchemy.orm import Session, selectinload

from app.db.models import Assignment, AssignmentStatus, FacultySubject, SampleKind
from app.deps import get_db, get_storage
from app.schemas.assignments import (
    AssignmentCreate,
    AssignmentDetailOut,
    AssignmentOut,
    AssignmentUpdate,
    GformLinkRequest,
    RubricCriterionOut,
    RubricReplace,
    SampleDocumentOut,
)
from app.schemas.common import PaginatedResponse
from app.security import require_role
from app.services import assignments as svc
from app.services.permissions import teaches_subject
from app.storage.base import Storage

router = APIRouter(prefix="/assignments", tags=["assignments"])


@router.post("", response_model=AssignmentOut, status_code=201)
def create_assignment(
    body: AssignmentCreate,
    user: dict = Depends(require_role("FACULTY")),
    db: Session = Depends(get_db),
):
    return svc.create_assignment(db, uuid.UUID(user["id"]), body)


@router.get("", response_model=PaginatedResponse[AssignmentOut])
def list_assignments(
    subject_id: uuid.UUID | None = None,
    status: AssignmentStatus | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    user: dict = Depends(require_role("FACULTY", "ADMIN")),
    db: Session = Depends(get_db),
):
    q = db.query(Assignment)
    if user["role"] == "FACULTY":
        taught_ids = db.query(FacultySubject.subject_id).filter(
            FacultySubject.faculty_id == uuid.UUID(user["id"])
        )
        q = q.filter(Assignment.subject_id.in_(taught_ids))
    if subject_id is not None:
        q = q.filter(Assignment.subject_id == subject_id)
    if status is not None:
        q = q.filter(Assignment.status == status)

    q = q.order_by(Assignment.created_at.desc())
    total = q.count()
    items = q.offset((page - 1) * page_size).limit(page_size).all()
    return {"items": items, "total": total, "page": page, "page_size": page_size}


@router.get("/{assignment_id}", response_model=AssignmentDetailOut)
def get_assignment(
    assignment_id: uuid.UUID,
    user: dict = Depends(require_role("FACULTY", "ADMIN")),
    db: Session = Depends(get_db),
):
    assignment = (
        db.query(Assignment)
        .options(selectinload(Assignment.criteria), selectinload(Assignment.sample_documents))
        .filter(Assignment.id == assignment_id)
        .first()
    )
    if not assignment:
        raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": "Assignment not found."}})
    if user["role"] == "FACULTY" and not teaches_subject(db, uuid.UUID(user["id"]), assignment.subject_id):
        raise HTTPException(403, detail={"error": {"code": "FORBIDDEN", "message": "You do not teach this subject."}})
    return assignment


@router.put("/{assignment_id}", response_model=AssignmentOut)
def update_assignment(
    assignment_id: uuid.UUID,
    body: AssignmentUpdate,
    user: dict = Depends(require_role("FACULTY")),
    db: Session = Depends(get_db),
):
    return svc.update_assignment(db, assignment_id, uuid.UUID(user["id"]), body)


@router.delete("/{assignment_id}", status_code=204)
def delete_assignment(
    assignment_id: uuid.UUID,
    user: dict = Depends(require_role("FACULTY")),
    db: Session = Depends(get_db),
):
    svc.delete_assignment(db, assignment_id, uuid.UUID(user["id"]))


@router.put("/{assignment_id}/rubric", response_model=list[RubricCriterionOut])
def replace_rubric(
    assignment_id: uuid.UUID,
    body: RubricReplace,
    user: dict = Depends(require_role("FACULTY")),
    db: Session = Depends(get_db),
):
    return svc.replace_rubric(db, assignment_id, uuid.UUID(user["id"]), body.criteria)


@router.post("/{assignment_id}/samples", response_model=SampleDocumentOut, status_code=201)
def upload_sample(
    assignment_id: uuid.UUID,
    kind: SampleKind = Form(...),
    file: UploadFile = File(...),
    user: dict = Depends(require_role("FACULTY")),
    db: Session = Depends(get_db),
    storage: Storage = Depends(get_storage),
):
    file.file.seek(0, 2)
    size_bytes = file.file.tell()
    file.file.seek(0)
    return svc.add_sample_document(
        db,
        storage,
        assignment_id,
        uuid.UUID(user["id"]),
        kind,
        file.filename or "sample.txt",
        file.file,
        size_bytes,
    )


@router.delete("/{assignment_id}/samples/{sample_id}", status_code=204)
def delete_sample(
    assignment_id: uuid.UUID,
    sample_id: uuid.UUID,
    user: dict = Depends(require_role("FACULTY")),
    db: Session = Depends(get_db),
):
    svc.delete_sample_document(db, assignment_id, sample_id, uuid.UUID(user["id"]))


@router.post("/{assignment_id}/save", response_model=AssignmentOut)
def save_assignment(
    assignment_id: uuid.UUID,
    user: dict = Depends(require_role("FACULTY")),
    db: Session = Depends(get_db),
):
    return svc.save_assignment(db, assignment_id, uuid.UUID(user["id"]))


@router.post("/{assignment_id}/publish", response_model=AssignmentOut)
def publish_assignment(
    assignment_id: uuid.UUID,
    user: dict = Depends(require_role("FACULTY")),
    db: Session = Depends(get_db),
):
    return svc.publish_assignment(db, assignment_id, uuid.UUID(user["id"]))


@router.post("/{assignment_id}/gform/link", response_model=AssignmentOut)
def link_gform(
    assignment_id: uuid.UUID,
    body: GformLinkRequest,
    user: dict = Depends(require_role("FACULTY")),
    db: Session = Depends(get_db),
):
    return svc.link_gform(db, assignment_id, uuid.UUID(user["id"]), body.form_url)
