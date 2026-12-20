from fastapi import APIRouter, Depends, HTTPException, Request
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db.models import User
from app.deps import get_db
from app.schemas.auth import GoogleAuthRequest, LoginRequest, ProfileUpdate, UserOut
from app.security import current_user, email_allowed, verify_password
from app.services.audit import write_audit

router = APIRouter(tags=["auth"])


def _verify_google_token(token: str, client_id: str) -> dict:
    try:
        return google_id_token.verify_oauth2_token(
            token, google_requests.Request(), client_id
        )
    except Exception as exc:
        raise HTTPException(
            401,
            detail={"error": {"code": "INVALID_TOKEN", "message": "Invalid Google ID token."}},
        ) from exc


@router.post("/auth/google", response_model=UserOut)
def auth_google(
    body: GoogleAuthRequest,
    request: Request,
    db: Session = Depends(get_db),
) -> User:
    settings = get_settings()
    claims = _verify_google_token(body.id_token, settings.google_client_id)
    email = (claims.get("email") or "").strip().lower()

    if not email or not email_allowed(email):
        raise HTTPException(
            403,
            detail={
                "error": {
                    "code": "DOMAIN_NOT_ALLOWED",
                    "message": "Only @tce.edu (faculty/admin) and @student.tce.edu (student) accounts may sign in.",
                }
            },
        )

    user = db.query(User).filter(User.email == email, User.is_active.is_(True)).first()
    if not user:
        raise HTTPException(
            403,
            detail={
                "error": {
                    "code": "USER_NOT_PROVISIONED",
                    "message": "Account not found or inactive. Contact admin.",
                }
            },
        )
    if not email_allowed(email, user.role):
        raise HTTPException(
            403,
            detail={
                "error": {
                    "code": "DOMAIN_NOT_ALLOWED",
                    "message": "Students must sign in with @student.tce.edu and faculty with @tce.edu.",
                }
            },
        )

    request.session["user"] = {
        "id": str(user.id),
        "email": user.email,
        "name": user.name,
        "role": user.role.value,
    }
    return user


@router.post("/auth/login", response_model=UserOut)
def auth_login(
    body: LoginRequest,
    request: Request,
    db: Session = Depends(get_db),
) -> User:
    email = body.email.strip().lower()
    if not email or not email_allowed(email):
        raise HTTPException(
            403,
            detail={
                "error": {
                    "code": "DOMAIN_NOT_ALLOWED",
                    "message": "Only @tce.edu (faculty/admin) and @student.tce.edu (student) accounts may sign in.",
                }
            },
        )

    user = db.query(User).filter(User.email == email, User.is_active.is_(True)).first()
    if not user or not user.password_hash or not verify_password(body.password, user.password_hash):
        raise HTTPException(
            401,
            detail={
                "error": {
                    "code": "INVALID_CREDENTIALS",
                    "message": "Invalid email or password.",
                }
            },
        )
    if not email_allowed(email, user.role):
        raise HTTPException(
            403,
            detail={
                "error": {
                    "code": "DOMAIN_NOT_ALLOWED",
                    "message": "Students must sign in with @student.tce.edu and faculty with @tce.edu.",
                }
            },
        )

    request.session["user"] = {
        "id": str(user.id),
        "email": user.email,
        "name": user.name,
        "role": user.role.value,
    }
    return user


@router.post("/auth/logout")
def auth_logout(request: Request, _user: dict = Depends(current_user)) -> dict:
    request.session.clear()
    return {"ok": True}


@router.get("/me", response_model=UserOut)
def get_me(user: dict = Depends(current_user), db: Session = Depends(get_db)) -> User:
    db_user = db.query(User).filter(User.id == user["id"]).first()
    if not db_user:
        raise HTTPException(
            401,
            detail={"error": {"code": "UNAUTHENTICATED", "message": "Sign in required."}},
        )
    return db_user


def _clean_optional_text(value: str | None) -> str | None:
    if value is None:
        return None
    stripped = value.strip()
    return stripped or None


@router.patch("/me", response_model=UserOut)
def update_me(
    body: ProfileUpdate,
    request: Request,
    user: dict = Depends(current_user),
    db: Session = Depends(get_db),
) -> User:
    db_user = db.query(User).filter(User.id == user["id"]).first()
    if not db_user:
        raise HTTPException(
            401,
            detail={"error": {"code": "UNAUTHENTICATED", "message": "Sign in required."}},
        )

    updates = body.model_dump(exclude_unset=True)
    if "name" in updates:
        cleaned_name = (updates["name"] or "").strip()
        if not cleaned_name:
            raise HTTPException(
                400,
                detail={"error": {"code": "INVALID_NAME", "message": "Name cannot be empty."}},
            )
        updates["name"] = cleaned_name

    for text_field in ("register_no", "roll_no", "department", "section", "phone", "designation"):
        if text_field in updates:
            updates[text_field] = _clean_optional_text(updates[text_field])

    before = {
        k: (getattr(db_user, k).isoformat() if hasattr(getattr(db_user, k), "isoformat") else getattr(db_user, k))
        for k in updates
    }
    for field, value in updates.items():
        setattr(db_user, field, value)
    db.flush()

    after = {
        k: (value.isoformat() if hasattr(value, "isoformat") else value)
        for k, value in updates.items()
    }
    write_audit(
        db,
        actor_id=db_user.id,
        action="USER_PROFILE_UPDATE",
        entity="users",
        entity_id=db_user.id,
        before=before,
        after=after,
    )

    if isinstance(request.session.get("user"), dict):
        request.session["user"]["name"] = db_user.name

    return db_user
