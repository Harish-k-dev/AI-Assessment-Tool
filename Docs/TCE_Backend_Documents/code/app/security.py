"""Sign-in checks and role dependencies."""
from fastapi import Depends, HTTPException, Request
from app.config import get_settings


def email_allowed(email: str) -> bool:
    domain = get_settings().allowed_email_domain.lower()
    return email.lower().endswith("@" + domain)


def current_user(request: Request) -> dict:
    user = request.session.get("user")  # populated by SessionMiddleware after /auth/google
    if not user:
        raise HTTPException(401, detail={"error": {"code": "UNAUTHENTICATED", "message": "Sign in required."}})
    return user


def require_role(*roles: str):
    def dep(user: dict = Depends(current_user)) -> dict:
        if user["role"] not in roles:
            raise HTTPException(403, detail={"error": {"code": "FORBIDDEN", "message": "You do not have access."}})
        return user
    return dep
