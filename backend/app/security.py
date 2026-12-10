"""Sign-in checks and role dependencies."""
import hashlib
import hmac
import os
from fastapi import Depends, HTTPException, Request
from app.config import get_settings


def hash_password(password: str) -> str:
    salt = os.urandom(16)
    digest = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=2**14, r=8, p=1)
    return f"{salt.hex()}:{digest.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt_hex, digest_hex = stored_hash.split(":", 1)
        salt = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(digest_hex)
    except ValueError:
        return False
    actual = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=2**14, r=8, p=1)
    return hmac.compare_digest(actual, expected)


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
