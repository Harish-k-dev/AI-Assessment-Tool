import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.models import (
    Assignment,
    CriterionScore,
    EvalStatus,
    Evaluation,
    GroupMember,
    Mark,
    RubricCriterion,
    Submission,
)
from app.deps import get_db
from app.schemas.review import LatePenaltyOut, StudentResultCriterion, StudentResultOut
from app.security import require_role
from app.services.permissions import enrolled_in

router = APIRouter(tags=["results"])


@router.get("/me/assignments/{assignment_id}/result", response_model=StudentResultOut)
def get_my_result(
    assignment_id: uuid.UUID,
    user: dict = Depends(require_role("STUDENT")),
    db: Session = Depends(get_db),
):
    student_id = uuid.UUID(user["id"])
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(404, detail={"error": {"code": "NOT_FOUND", "message": "Assignment not found."}})
    if not enrolled_in(db, student_id, assignment.subject_id):
        raise HTTPException(403, detail={"error": {"code": "FORBIDDEN", "message": "Not enrolled in this subject."}})

    sub_q = db.query(Submission).filter(
        Submission.assignment_id == assignment.id,
        Submission.is_latest.is_(True),
    )
    if assignment.is_group:
        gm = (
            db.query(GroupMember)
            .filter(GroupMember.assignment_id == assignment.id, GroupMember.student_id == student_id)
            .first()
        )
        sub = sub_q.filter(Submission.group_id == gm.group_id).first() if gm else None
    else:
        sub = sub_q.filter(Submission.student_id == student_id).first()

    if not sub:
        raise HTTPException(403, detail={"error": {"code": "MARKS_NOT_RELEASED", "message": "Marks have not been released yet."}})

    mark = db.query(Mark).filter(Mark.submission_id == sub.id, Mark.student_id == student_id).first()
    if not mark or mark.released_at is None:
        raise HTTPException(403, detail={"error": {"code": "MARKS_NOT_RELEASED", "message": "Marks have not been released yet."}})

    ev = (
        db.query(Evaluation)
        .filter(Evaluation.submission_id == sub.id, Evaluation.status == EvalStatus.DONE)
        .order_by(Evaluation.created_at.desc())
        .first()
    )
    criteria_out: list[StudentResultCriterion] = []
    if ev:
        rows = (
            db.query(CriterionScore, RubricCriterion)
            .join(RubricCriterion, RubricCriterion.id == CriterionScore.criterion_id)
            .filter(CriterionScore.evaluation_id == ev.id)
            .order_by(RubricCriterion.position.asc())
            .all()
        )
        for cs, rc in rows:
            criteria_out.append(
                StudentResultCriterion(
                    name=rc.name,
                    awarded=cs.final_marks,
                    max=rc.max_marks,
                    reason=cs.reason,
                    ai_assisted=True if assignment.show_ai_label else None,
                )
            )

    late_reason = (
        f"Submitted {sub.hours_late} hours late" if sub.is_late and mark.penalty_percent > 0 else "On time"
    )
    return StudentResultOut(
        total=mark.final_total,
        max=assignment.max_marks,
        late_penalty=LatePenaltyOut(percent=mark.penalty_percent, reason=late_reason),
        criteria=criteria_out,
        remarks=mark.remarks,
    )
