import csv
import io
import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy.orm import Session

from app.db.models import (
    AuditLog,
    Enrollment,
    FacultySubject,
    Subject,
    User,
    UserRole,
)
from app.deps import get_db
from app.schemas.admin import (
    AuditLogOut,
    SubjectCreate,
    SubjectMembersUpdate,
    SubjectOut,
    UserCreate,
    UserUpdate,
)
from app.schemas.auth import UserOut
from app.schemas.common import PaginatedResponse
from app.security import email_allowed, require_role
from app.services.audit import write_audit

router = APIRouter(
    prefix="/admin",
    tags=["admin"],
    dependencies=[Depends(require_role("ADMIN"))],
)


def _paginate(query, page: int, page_size: int):
    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    return {"items": items, "total": total, "page": page, "page_size": page_size}


@router.get("/users", response_model=PaginatedResponse[UserOut])
def list_users(
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    role: UserRole | None = None,
    db: Session = Depends(get_db),
):
    q = db.query(User)
    if role is not None:
        q = q.filter(User.role == role)
    q = q.order_by(User.created_at.desc())
    return _paginate(q, page, page_size)


@router.post("/users", response_model=UserOut, status_code=201)
def create_user(
    body: UserCreate,
    actor: dict = Depends(require_role("ADMIN")),
    db: Session = Depends(get_db),
):
    email = body.email.strip().lower()
    if not email_allowed(email, body.role):
        msg = (
            "Student email must end with @student.tce.edu."
            if body.role == UserRole.STUDENT
            else "Faculty and admin emails must end with @tce.edu."
        )
        raise HTTPException(
            400,
            detail={"error": {"code": "INVALID_EMAIL", "message": msg}},
        )
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(
            409,
            detail={"error": {"code": "DUPLICATE_EMAIL", "message": "User already exists."}},
        )
    user = User(email=email, name=body.name.strip(), role=body.role, register_no=body.register_no)
    db.add(user)
    db.flush()
    write_audit(
        db,
        actor_id=uuid.UUID(actor["id"]),
        action="USER_CREATE",
        entity="users",
        entity_id=user.id,
        after={"email": user.email, "role": user.role.value},
    )
    return user


@router.patch("/users/{user_id}", response_model=UserOut)
def update_user(
    user_id: uuid.UUID,
    body: UserUpdate,
    actor: dict = Depends(require_role("ADMIN")),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": "User not found."}})

    updates = body.model_dump(exclude_unset=True)
    if "role" in updates and not email_allowed(user.email, updates["role"]):
        msg = (
            "Student email must end with @student.tce.edu."
            if updates["role"] == UserRole.STUDENT
            else "Faculty and admin emails must end with @tce.edu."
        )
        raise HTTPException(400, detail={"error": {"code": "INVALID_EMAIL", "message": msg}})

    before = {"name": user.name, "role": user.role.value, "is_active": user.is_active}
    for field, value in updates.items():
        setattr(user, field, value)
    db.flush()
    write_audit(
        db,
        actor_id=uuid.UUID(actor["id"]),
        action="USER_UPDATE",
        entity="users",
        entity_id=user.id,
        before=before,
        after={"name": user.name, "role": user.role.value, "is_active": user.is_active},
    )
    return user


@router.post("/users/bulk", status_code=201)
def bulk_create_users(
    file: UploadFile = File(...),
    actor: dict = Depends(require_role("ADMIN")),
    db: Session = Depends(get_db),
):
    raw = file.file.read().decode("utf-8-sig")
    reader = csv.DictReader(io.StringIO(raw))
    created = 0
    skipped = 0
    for row in reader:
        email = (row.get("email") or "").strip().lower()
        name = (row.get("name") or "").strip()
        role_str = (row.get("role") or "").strip().upper()
        reg_no = (row.get("register_no") or "").strip() or None
        if (
            not email
            or not name
            or role_str not in UserRole.__members__
            or not email_allowed(email, role_str)
        ):
            skipped += 1
            continue
        if db.query(User).filter(User.email == email).first():
            skipped += 1
            continue
        db.add(User(email=email, name=name, role=UserRole(role_str), register_no=reg_no))
        created += 1
    db.flush()
    write_audit(
        db,
        actor_id=uuid.UUID(actor["id"]),
        action="USER_BULK_IMPORT",
        entity="users",
        after={"created": created, "skipped": skipped},
    )
    return {"created": created, "skipped": skipped}


@router.get("/subjects", response_model=PaginatedResponse[SubjectOut])
def list_subjects(
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    db: Session = Depends(get_db),
):
    q = db.query(Subject).order_by(Subject.code.asc())
    return _paginate(q, page, page_size)


@router.post("/subjects", response_model=SubjectOut, status_code=201)
def create_subject(
    body: SubjectCreate,
    actor: dict = Depends(require_role("ADMIN")),
    db: Session = Depends(get_db),
):
    if db.query(Subject).filter(Subject.code == body.code).first():
        raise HTTPException(
            409,
            detail={"error": {"code": "DUPLICATE_CODE", "message": "Subject code already exists."}},
        )
    subject = Subject(code=body.code.strip(), name=body.name.strip(), department=body.department)
    db.add(subject)
    db.flush()
    write_audit(
        db,
        actor_id=uuid.UUID(actor["id"]),
        action="SUBJECT_CREATE",
        entity="subjects",
        entity_id=subject.id,
        after={"code": subject.code, "name": subject.name},
    )
    return subject


@router.put("/subjects/{subject_id}/faculty")
def set_subject_faculty(
    subject_id: uuid.UUID,
    body: SubjectMembersUpdate,
    actor: dict = Depends(require_role("ADMIN")),
    db: Session = Depends(get_db),
):
    if not db.query(Subject).filter(Subject.id == subject_id).first():
        raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": "Subject not found."}})

    db.query(FacultySubject).filter(FacultySubject.subject_id == subject_id).delete()
    for uid in body.user_ids:
        db.add(FacultySubject(faculty_id=uid, subject_id=subject_id))
    db.flush()
    write_audit(
        db,
        actor_id=uuid.UUID(actor["id"]),
        action="SUBJECT_FACULTY_SET",
        entity="subjects",
        entity_id=subject_id,
        after={"faculty_ids": [str(u) for u in body.user_ids]},
    )
    return {"ok": True, "count": len(body.user_ids)}


@router.put("/subjects/{subject_id}/students")
def set_subject_students(
    subject_id: uuid.UUID,
    body: SubjectMembersUpdate,
    actor: dict = Depends(require_role("ADMIN")),
    db: Session = Depends(get_db),
):
    if not db.query(Subject).filter(Subject.id == subject_id).first():
        raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": "Subject not found."}})

    db.query(Enrollment).filter(Enrollment.subject_id == subject_id).delete()
    for uid in body.user_ids:
        db.add(Enrollment(student_id=uid, subject_id=subject_id))
    db.flush()
    write_audit(
        db,
        actor_id=uuid.UUID(actor["id"]),
        action="SUBJECT_STUDENTS_SET",
        entity="subjects",
        entity_id=subject_id,
        after={"student_ids": [str(u) for u in body.user_ids]},
    )
    return {"ok": True, "count": len(body.user_ids)}


@router.get("/audit-log", response_model=PaginatedResponse[AuditLogOut])
def get_audit_log(
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    actor_id: uuid.UUID | None = None,
    entity: str | None = None,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
    db: Session = Depends(get_db),
):
    q = db.query(AuditLog)
    if actor_id is not None:
        q = q.filter(AuditLog.actor_id == actor_id)
    if entity is not None:
        q = q.filter(AuditLog.entity == entity)
    if date_from is not None:
        q = q.filter(AuditLog.at >= date_from)
    if date_to is not None:
        q = q.filter(AuditLog.at <= date_to)
    q = q.order_by(AuditLog.at.desc())
    return _paginate(q, page, page_size)
