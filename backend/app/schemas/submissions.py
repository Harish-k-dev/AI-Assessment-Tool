import uuid
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel

from app.db.models import AssignmentStatus, AssignmentType, SubmissionStatus


class StudentAssignmentOut(BaseModel):
    id: uuid.UUID
    subject_id: uuid.UUID
    type: AssignmentType
    title: str
    instructions: str | None
    max_marks: Decimal
    deadline: datetime | None
    status: AssignmentStatus
    is_group: bool
    max_group_size: int | None
    late_penalty_per_day: Decimal
    late_penalty_cap: Decimal
    hard_cutoff_days: int | None

    model_config = {"from_attributes": True}


class SubmissionOut(BaseModel):
    id: uuid.UUID
    assignment_id: uuid.UUID
    student_id: uuid.UUID | None
    group_id: uuid.UUID | None
    attempt_no: int
    is_latest: bool
    status: SubmissionStatus
    submitted_at: datetime
    is_late: bool
    hours_late: Decimal
    file_path: str | None

    model_config = {"from_attributes": True}


class PenaltyPreview(BaseModel):
    is_late: bool
    hours_late: Decimal
    penalty_percent: Decimal
    accepts_submission: bool
    closure_reason: str | None = None


class StudentAssignmentViewOut(BaseModel):
    assignment: StudentAssignmentOut
    attempts: list[SubmissionOut]
    penalty_preview: PenaltyPreview
