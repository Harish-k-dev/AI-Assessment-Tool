"""allow_student_tce_edu_domain

Revision ID: e71a2c904b12
Revises: d04cb198baca
Create Date: 2026-12-20 11:48:00.000000
"""
from typing import Sequence, Union

from alembic import op


revision: str = 'e71a2c904b12'
down_revision: Union[str, None] = 'd04cb198baca'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("ALTER TABLE users DROP CONSTRAINT IF EXISTS users_email_tce_check")
    op.create_check_constraint(
        "users_email_tce_check",
        "users",
        "email LIKE '%@tce.edu' OR email LIKE '%@student.tce.edu'",
    )


def downgrade() -> None:
    op.execute("ALTER TABLE users DROP CONSTRAINT IF EXISTS users_email_tce_check")
    op.create_check_constraint(
        "users_email_tce_check",
        "users",
        "email LIKE '%@tce.edu'",
    )
