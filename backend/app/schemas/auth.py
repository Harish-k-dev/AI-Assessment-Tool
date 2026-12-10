import uuid

from pydantic import BaseModel

from app.db.models import UserRole


class GoogleAuthRequest(BaseModel):
    id_token: str


class LoginRequest(BaseModel):
    email: str
    password: str


class UserOut(BaseModel):
    id: uuid.UUID
    email: str
    name: str
    role: UserRole
    register_no: str | None = None
    is_active: bool

    model_config = {"from_attributes": True}
