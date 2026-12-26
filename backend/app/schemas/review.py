import uuid
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field

from app.db.models import EvalStatus, SubmissionStatus


class SubmissionListItem(BaseModel):
    id: uuid.UUID
    student_id: uuid.UUID | None
    group_id: uuid.UUID | None
    student_name: str | None = None
    register_no: str | None = None
    attempt_no: int
    status: SubmissionStatus
    submitted_at: datetime
    is_late: bool
    hours_late: Decimal
    total_ai_marks: Decimal | None = None
    ai_total: Decimal | None = None
    final_total: Decimal | None = None
    has_flags: bool = False
    flagged_count: int = 0


class CriterionScoreOut(BaseModel):
    id: uuid.UUID
    criterion_id: uuid.UUID
    criterion_name: str
    max_marks: Decimal
    ai_marks: Decimal
    final_marks: Decimal
    reason: str
    evidence: str | None
    confidence: Decimal | None
    flagged: bool
    flag_reason: str | None = None
    edited_by: uuid.UUID | None


class EvaluationOut(BaseModel):
    id: uuid.UUID
    rubric_version: int
    provider: str
    model: str
    status: EvalStatus
    total_ai_marks: Decimal | None
    overall_confidence: Decimal | None
    error: str | None
    injection_warning: str | None = None
    notes: str | None = None
    scores: list[CriterionScoreOut] = Field(default_factory=list)


class MarkOut(BaseModel):
    id: uuid.UUID
    student_id: uuid.UUID
    raw_total: Decimal
    penalty_percent: Decimal
    final_total: Decimal
    remarks: str | None
    released_at: datetime | None
    is_overridden: bool

    model_config = {"from_attributes": True}


class SubmissionDetailOut(BaseModel):
    id: uuid.UUID
    assignment_id: uuid.UUID
    student_id: uuid.UUID | None
    group_id: uuid.UUID | None
    attempt_no: int
    status: SubmissionStatus
    submitted_at: datetime
    is_late: bool
    hours_late: Decimal
    file_path: str | None
    extracted_text: str | None
    extraction_quality: str | None
    evaluation: EvaluationOut | None = None
    marks: list[MarkOut] = Field(default_factory=list)


class CriterionScorePatch(BaseModel):
    final_marks: Decimal
    reason: str | None = None


class MemberMarkOverride(BaseModel):
    student_id: uuid.UUID
    final_total: Decimal
    remarks: str | None = None


class SubmissionMarksPatch(BaseModel):
    remarks: str | None = None
    overrides: list[MemberMarkOverride] | None = None


class ReleaseSummaryOut(BaseModel):
    total: int
    reviewed: int
    unreviewed: int
    flagged: int


class StudentResultCriterion(BaseModel):
    name: str
    awarded: Decimal
    max: Decimal
    reason: str
    ai_assisted: bool | None = None


class LatePenaltyOut(BaseModel):
    percent: Decimal
    reason: str


class StudentResultOut(BaseModel):
    total: Decimal
    max: Decimal
    late_penalty: LatePenaltyOut
    criteria: list[StudentResultCriterion]
    remarks: str | None = None
