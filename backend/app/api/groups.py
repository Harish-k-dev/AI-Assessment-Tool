import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.deps import get_db
from app.schemas.groups import GroupCreate, GroupMemberAdd, GroupMemberOut, GroupOut
from app.security import require_role
from app.services import submissions as svc

router = APIRouter(tags=["groups"])


@router.post("/assignments/{assignment_id}/groups", response_model=GroupOut, status_code=201)
def create_group(
    assignment_id: uuid.UUID,
    body: GroupCreate,
    user: dict = Depends(require_role("STUDENT")),
    db: Session = Depends(get_db),
):
    return svc.create_group(db, uuid.UUID(user["id"]), assignment_id, body.name)


@router.post("/groups/{group_id}/members", response_model=GroupMemberOut, status_code=201)
def add_member(
    group_id: uuid.UUID,
    body: GroupMemberAdd,
    user: dict = Depends(require_role("STUDENT")),
    db: Session = Depends(get_db),
):
    return svc.add_group_member(db, uuid.UUID(user["id"]), group_id, body.email)


@router.delete("/groups/{group_id}/members/{student_id}", status_code=204)
def remove_member(
    group_id: uuid.UUID,
    student_id: uuid.UUID,
    user: dict = Depends(require_role("STUDENT")),
    db: Session = Depends(get_db),
):
    svc.remove_group_member(db, uuid.UUID(user["id"]), group_id, student_id)
