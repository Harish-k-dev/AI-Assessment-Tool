import uuid
from datetime import date

from pydantic import BaseModel, Field

from app.db.models import UserRole


class GoogleAuthRequest(BaseModel):
    id_token: str


class LoginRequest(BaseModel):
    email: str
    password: str


class ProfileUpdate(BaseModel):
    name: str | None = Field(default=None, max_length=120)
    register_no: str | None = Field(default=None, max_length=40)
    roll_no: str | None = Field(default=None, max_length=40)
    date_of_birth: date | None = None
    semester: int | None = Field(default=None, ge=1, le=12)
    department: str | None = Field(default=None, max_length=80)
    section: str | None = Field(default=None, max_length=20)
    phone: str | None = Field(default=None, max_length=30)
    designation: str | None = Field(default=None, max_length=80)


class UserOut(BaseModel):
    id: uuid.UUID
    email: str
    name: str
    role: UserRole
    register_no: str | None = None
    roll_no: str | None = None
    date_of_birth: date | None = None
    semester: int | None = None
    department: str | None = None
    section: str | None = None
    phone: str | None = None
    designation: str | None = None
    is_active: bool

    model_config = {"from_attributes": True}
