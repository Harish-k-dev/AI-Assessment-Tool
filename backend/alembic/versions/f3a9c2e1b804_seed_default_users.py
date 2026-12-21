"""seed_default_users

Revision ID: f3a9c2e1b804
Revises: e71a2c904b12
Create Date: 2026-12-21 20:55:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

from app.security import hash_password


revision: str = "f3a9c2e1b804"
down_revision: Union[str, None] = "e71a2c904b12"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

DEFAULT_PASSWORD = "testuser"


def upgrade() -> None:
    pw_hash = hash_password(DEFAULT_PASSWORD)
    conn = op.get_bind()
    users = [
        ("admin@tce.edu", "TCE Admin", "ADMIN", None),
        ("faculty@tce.edu", "Faculty User", "FACULTY", None),
        ("student@student.tce.edu", "Test Student", "STUDENT", "22CS000"),
    ]
    stmt = sa.text(
        """
        INSERT INTO users (email, name, role, register_no, password_hash, is_active)
        VALUES (:email, :name, CAST(:role AS user_role), :register_no, :password_hash, true)
        ON CONFLICT (email) DO UPDATE
        SET password_hash = COALESCE(users.password_hash, EXCLUDED.password_hash),
            is_active = true
        """
    )
    for email, name, role, register_no in users:
        conn.execute(
            stmt,
            {
                "email": email,
                "name": name,
                "role": role,
                "register_no": register_no,
                "password_hash": pw_hash,
            },
        )


def downgrade() -> None:
    # Keep user records intact on downgrade to avoid deleting user-owned data.
    pass
