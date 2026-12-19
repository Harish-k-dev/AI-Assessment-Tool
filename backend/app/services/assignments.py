import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import BinaryIO

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db.models import (
    Assignment,
    AssignmentStatus,
    AssignmentType,
    CriterionScore,
    Evaluation,
    GformUnmatched,
    Group,
    GroupMember,
    Mark,
    RubricCriterion,
    SampleDocument,
    SampleKind,
    Submission,
)
from app.schemas.assignments import AssignmentCreate, AssignmentUpdate, RubricCriterionIn
from app.services.audit import write_audit
from app.services.permissions import teaches_subject
from app.services.state import InvalidTransition, transition, validate_for_save
from app.storage.base import Storage

ALLOWED_SAMPLE_EXTS = {".pdf", ".docx", ".txt"}


def _get_faculty_assignment(db: Session, assignment_id: uuid.UUID, faculty_id: uuid.UUID) -> Assignment:
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": "Assignment not found."}})
    if not teaches_subject(db, faculty_id, assignment.subject_id):
        raise HTTPException(403, detail={"error": {"code": "FORBIDDEN", "message": "You do not teach this subject."}})
    return assignment


def create_assignment(db: Session, faculty_id: uuid.UUID, body: AssignmentCreate) -> Assignment:
    if body.type == AssignmentType.CODING:
        raise HTTPException(400, detail={"error": {"code": "UNSUPPORTED_TYPE", "message": "Coding assignments are out of scope."}})
    if not teaches_subject(db, faculty_id, body.subject_id):
        raise HTTPException(403, detail={"error": {"code": "FORBIDDEN", "message": "You do not teach this subject."}})

    assignment = Assignment(
        subject_id=body.subject_id,
        created_by=faculty_id,
        type=body.type,
        title=body.title.strip(),
        instructions=body.instructions,
        core_idea=body.core_idea,
        max_marks=body.max_marks,
        deadline=body.deadline,
        status=AssignmentStatus.DRAFT,
        is_group=body.is_group,
        max_group_size=body.max_group_size,
        late_penalty_per_day=body.late_penalty_per_day,
        late_penalty_cap=body.late_penalty_cap,
        hard_cutoff_days=body.hard_cutoff_days,
        show_ai_label=body.show_ai_label,
        config_json=body.config_json,
    )
    db.add(assignment)
    db.flush()
    write_audit(
        db,
        actor_id=faculty_id,
        action="ASSIGNMENT_CREATE",
        entity="assignments",
        entity_id=assignment.id,
        after={"status": assignment.status.value, "title": assignment.title},
    )
    return assignment


def update_assignment(
    db: Session, assignment_id: uuid.UUID, faculty_id: uuid.UUID, body: AssignmentUpdate
) -> Assignment:
    assignment = _get_faculty_assignment(db, assignment_id, faculty_id)
    if assignment.status == AssignmentStatus.MARKS_RELEASED:
        raise HTTPException(409, detail={"error": {"code": "STATE_CONFLICT", "message": "Cannot edit after marks are released."}})

    before = {"title": assignment.title, "max_marks": str(assignment.max_marks)}
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(assignment, field, value)
    db.flush()
    write_audit(
        db,
        actor_id=faculty_id,
        action="ASSIGNMENT_UPDATE",
        entity="assignments",
        entity_id=assignment.id,
        before=before,
        after={"title": assignment.title, "max_marks": str(assignment.max_marks)},
    )
    return assignment


def replace_rubric(
    db: Session, assignment_id: uuid.UUID, faculty_id: uuid.UUID, criteria: list[RubricCriterionIn]
) -> list[RubricCriterion]:
    assignment = _get_faculty_assignment(db, assignment_id, faculty_id)
    if assignment.status == AssignmentStatus.MARKS_RELEASED:
        raise HTTPException(409, detail={"error": {"code": "STATE_CONFLICT", "message": "Cannot edit rubric after marks are released."}})

    old_version = assignment.rubric_version
    db.query(RubricCriterion).filter(RubricCriterion.assignment_id == assignment.id).delete()
    created: list[RubricCriterion] = []
    for idx, item in enumerate(criteria, start=1):
        row = RubricCriterion(
            assignment_id=assignment.id,
            position=idx,
            name=item.name.strip(),
            description=item.description,
            max_marks=item.max_marks,
            levels_json=item.levels_json,
        )
        db.add(row)
        created.append(row)

    assignment.rubric_version = old_version + 1
    db.flush()
    write_audit(
        db,
        actor_id=faculty_id,
        action="RUBRIC_REPLACE",
        entity="assignments",
        entity_id=assignment.id,
        before={"rubric_version": old_version},
        after={"rubric_version": assignment.rubric_version, "criteria_count": len(created)},
    )
    return created


def add_sample_document(
    db: Session,
    storage: Storage,
    assignment_id: uuid.UUID,
    faculty_id: uuid.UUID,
    kind: SampleKind,
    filename: str,
    file_obj: BinaryIO,
    size_bytes: int,
) -> SampleDocument:
    assignment = _get_faculty_assignment(db, assignment_id, faculty_id)
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_SAMPLE_EXTS:
        raise HTTPException(400, detail={"error": {"code": "INVALID_FILE_TYPE", "message": "Allowed types: .pdf, .docx, .txt."}})

    max_bytes = get_settings().max_upload_mb * 1024 * 1024
    if size_bytes > max_bytes:
        raise HTTPException(413, detail={"error": {"code": "FILE_TOO_LARGE", "message": "File exceeds size limit."}})

    sample_id = uuid.uuid4()
    key = f"samples/{assignment.id}/{sample_id}{ext}"
    storage.save(key, file_obj)

    doc = SampleDocument(
        id=sample_id,
        assignment_id=assignment.id,
        kind=kind,
        file_path=key,
    )
    db.add(doc)
    db.flush()
    return doc


def delete_sample_document(
    db: Session, assignment_id: uuid.UUID, sample_id: uuid.UUID, faculty_id: uuid.UUID
) -> None:
    _get_faculty_assignment(db, assignment_id, faculty_id)
    doc = (
        db.query(SampleDocument)
        .filter(SampleDocument.id == sample_id, SampleDocument.assignment_id == assignment_id)
        .first()
    )
    if not doc:
        raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": "Sample document not found."}})
    db.delete(doc)
    db.flush()


def save_assignment(db: Session, assignment_id: uuid.UUID, faculty_id: uuid.UUID) -> Assignment:
    assignment = _get_faculty_assignment(db, assignment_id, faculty_id)
    try:
        target = transition("assignment", assignment.status.value, AssignmentStatus.SAVED.value)
    except InvalidTransition as exc:
        raise HTTPException(409, detail={"error": {"code": "STATE_CONFLICT", "message": str(exc)}}) from exc

    criteria = (
        db.query(RubricCriterion)
        .filter(RubricCriterion.assignment_id == assignment.id)
        .order_by(RubricCriterion.position.asc())
        .all()
    )
    problems = validate_for_save(
        {"title": assignment.title, "core_idea": assignment.core_idea, "deadline": assignment.deadline, "max_marks": assignment.max_marks},
        [{"max_marks": c.max_marks} for c in criteria],
        datetime.now(timezone.utc),
    )
    if problems:
        raise HTTPException(400, detail={"error": {"code": "SAVE_VALIDATION_FAILED", "message": "; ".join(problems)}})

    before_status = assignment.status.value
    assignment.status = AssignmentStatus(target)
    db.flush()
    write_audit(
        db,
        actor_id=faculty_id,
        action="ASSIGNMENT_SAVE",
        entity="assignments",
        entity_id=assignment.id,
        before={"status": before_status},
        after={"status": assignment.status.value},
    )
    return assignment


def publish_assignment(db: Session, assignment_id: uuid.UUID, faculty_id: uuid.UUID) -> Assignment:
    assignment = _get_faculty_assignment(db, assignment_id, faculty_id)
    try:
        target = transition("assignment", assignment.status.value, AssignmentStatus.PUBLISHED.value)
    except InvalidTransition as exc:
        raise HTTPException(409, detail={"error": {"code": "STATE_CONFLICT", "message": str(exc)}}) from exc

    before_status = assignment.status.value
    assignment.status = AssignmentStatus(target)
    db.flush()
    write_audit(
        db,
        actor_id=faculty_id,
        action="ASSIGNMENT_PUBLISH",
        entity="assignments",
        entity_id=assignment.id,
        before={"status": before_status},
        after={"status": assignment.status.value},
    )
    return assignment


def link_gform(db: Session, assignment_id: uuid.UUID, faculty_id: uuid.UUID, form_url: str) -> Assignment:
    assignment = _get_faculty_assignment(db, assignment_id, faculty_id)
    if assignment.type != AssignmentType.GFORM:
        raise HTTPException(400, detail={"error": {"code": "INVALID_TYPE", "message": "Only GFORM assignments can link a Google Form."}})
    cfg = dict(assignment.config_json or {})
    cfg["form_url"] = form_url
    assignment.config_json = cfg
    db.flush()
    return assignment


def delete_assignment(db: Session, assignment_id: uuid.UUID, faculty_id: uuid.UUID) -> None:
    """Delete an assignment and all dependent records in FK-safe order."""
    assignment = _get_faculty_assignment(db, assignment_id, faculty_id)
    before = {
        "title": assignment.title,
        "status": assignment.status.value,
        "subject_id": str(assignment.subject_id),
    }

    submission_ids = [
        row[0]
        for row in db.query(Submission.id).filter(Submission.assignment_id == assignment.id).all()
    ]
    criterion_ids = [
        row[0]
        for row in db.query(RubricCriterion.id)
        .filter(RubricCriterion.assignment_id == assignment.id)
        .all()
    ]

    if submission_ids:
        evaluation_ids = [
            row[0]
            for row in db.query(Evaluation.id)
            .filter(Evaluation.submission_id.in_(submission_ids))
            .all()
        ]
        if evaluation_ids:
            db.query(CriterionScore).filter(CriterionScore.evaluation_id.in_(evaluation_ids)).delete(
                synchronize_session=False
            )
        if criterion_ids:
            db.query(CriterionScore).filter(CriterionScore.criterion_id.in_(criterion_ids)).delete(
                synchronize_session=False
            )
        db.query(Mark).filter(Mark.submission_id.in_(submission_ids)).delete(
            synchronize_session=False
        )
        db.query(Evaluation).filter(Evaluation.submission_id.in_(submission_ids)).delete(
            synchronize_session=False
        )
        db.query(Submission).filter(Submission.assignment_id == assignment.id).delete(
            synchronize_session=False
        )
    elif criterion_ids:
        db.query(CriterionScore).filter(CriterionScore.criterion_id.in_(criterion_ids)).delete(
            synchronize_session=False
        )

    db.query(GroupMember).filter(GroupMember.assignment_id == assignment.id).delete(
        synchronize_session=False
    )
    db.query(Group).filter(Group.assignment_id == assignment.id).delete(synchronize_session=False)
    db.query(GformUnmatched).filter(GformUnmatched.assignment_id == assignment.id).delete(
        synchronize_session=False
    )
    db.query(SampleDocument).filter(SampleDocument.assignment_id == assignment.id).delete(
        synchronize_session=False
    )
    db.query(RubricCriterion).filter(RubricCriterion.assignment_id == assignment.id).delete(
        synchronize_session=False
    )

    write_audit(
        db,
        actor_id=faculty_id,
        action="ASSIGNMENT_DELETE",
        entity="assignments",
        entity_id=assignment.id,
        before=before,
    )
    db.delete(assignment)
    db.flush()
