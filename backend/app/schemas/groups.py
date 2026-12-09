import uuid
from datetime import datetime

from pydantic import BaseModel, Field


class GroupCreate(BaseModel):
    name: str


class GroupMemberAdd(BaseModel):
    email: str


class GroupMemberOut(BaseModel):
    group_id: uuid.UUID
    student_id: uuid.UUID
    assignment_id: uuid.UUID

    model_config = {"from_attributes": True}


class GroupOut(BaseModel):
    id: uuid.UUID
    assignment_id: uuid.UUID
    name: str
    created_by: uuid.UUID
    created_at: datetime
    members: list[GroupMemberOut] = Field(default_factory=list)

    model_config = {"from_attributes": True}
