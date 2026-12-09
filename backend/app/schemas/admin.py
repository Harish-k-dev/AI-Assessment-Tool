import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field

from app.db.models import UserRole


class UserCreate(BaseModel):
    email: str
    name: str
    role: UserRole
    register_no: str | None = None


class UserUpdate(BaseModel):
    name: str | None = None
    role: UserRole | None = None
    register_no: str | None = None
    is_active: bool | None = None


class SubjectCreate(BaseModel):
    code: str
    name: str
    department: str | None = None


class SubjectOut(BaseModel):
    id: uuid.UUID
    code: str
    name: str
    department: str | None = None

    model_config = {"from_attributes": True}


class SubjectMembersUpdate(BaseModel):
    user_ids: list[uuid.UUID] = Field(default_factory=list)


class AuditLogOut(BaseModel):
    id: int
    actor_id: uuid.UUID | None
    action: str
    entity: str
    entity_id: uuid.UUID | None
    before_json: dict[str, Any] | None
    after_json: dict[str, Any] | None
    at: datetime

    model_config = {"from_attributes": True}
