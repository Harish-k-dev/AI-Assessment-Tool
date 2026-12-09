import uuid
from datetime import datetime, timezone
from decimal import Decimal
from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest
from fastapi import HTTPException

from app.api.results import get_my_result
from app.db.models import EvalStatus


def _mock_db(assignment, submission, mark, evaluation=None, score_rows=None, enrolled=True):
    db = MagicMock()

    def query_side_effect(model, *extra):
        q = MagicMock()
        q.filter.return_value = q
        q.join.return_value = q
        q.order_by.return_value = q
        name = getattr(model, "__name__", str(model))
        if name == "Assignment":
            q.first.return_value = assignment
        elif name == "Enrollment":
            q.first.return_value = SimpleNamespace() if enrolled else None
        elif name == "Submission":
            q.first.return_value = submission
        elif name == "Mark":
            q.first.return_value = mark
        elif name == "Evaluation":
            q.first.return_value = evaluation
        elif name == "CriterionScore":
            q.all.return_value = score_rows or []
        else:
            q.first.return_value = None
        return q

    db.query.side_effect = query_side_effect
    return db


def test_result_blocked_before_release():
    aid = uuid.uuid4()
    sid = uuid.uuid4()
    assignment = SimpleNamespace(id=aid, subject_id=uuid.uuid4(), is_group=False, max_marks=Decimal("25"), show_ai_label=False)
    sub = SimpleNamespace(id=uuid.uuid4(), assignment_id=aid, student_id=sid, is_late=False, hours_late=Decimal("0"))
    mark = SimpleNamespace(submission_id=sub.id, student_id=sid, final_total=Decimal("20"), penalty_percent=Decimal("0"), remarks="Good", released_at=None)
    db = _mock_db(assignment, sub, mark)

    with pytest.raises(HTTPException) as exc:
        get_my_result(aid, user={"id": str(sid), "role": "STUDENT"}, db=db)
    assert exc.value.status_code == 403


def test_result_allowed_after_release_hides_ai_label():
    aid = uuid.uuid4()
    sid = uuid.uuid4()
    assignment = SimpleNamespace(id=aid, subject_id=uuid.uuid4(), is_group=False, max_marks=Decimal("25"), show_ai_label=False)
    sub = SimpleNamespace(id=uuid.uuid4(), assignment_id=aid, student_id=sid, is_late=True, hours_late=Decimal("16"))
    mark = SimpleNamespace(submission_id=sub.id, student_id=sid, final_total=Decimal("19.00"), penalty_percent=Decimal("5.00"), remarks="Good effort.", released_at=datetime.now(timezone.utc))
    ev = SimpleNamespace(id=uuid.uuid4(), status=EvalStatus.DONE)
    score_rows = [(SimpleNamespace(final_marks=Decimal("20"), reason="Clear"), SimpleNamespace(name="Analysis", max_marks=Decimal("25")))]
    db = _mock_db(assignment, sub, mark, evaluation=ev, score_rows=score_rows)

    res = get_my_result(aid, user={"id": str(sid), "role": "STUDENT"}, db=db)
    assert res.total == Decimal("19.00")
    assert res.late_penalty.percent == Decimal("5.00")
    assert res.criteria[0].ai_assisted is None


def test_result_shows_ai_label_when_enabled():
    aid = uuid.uuid4()
    sid = uuid.uuid4()
    assignment = SimpleNamespace(id=aid, subject_id=uuid.uuid4(), is_group=False, max_marks=Decimal("25"), show_ai_label=True)
    sub = SimpleNamespace(id=uuid.uuid4(), assignment_id=aid, student_id=sid, is_late=False, hours_late=Decimal("0"))
    mark = SimpleNamespace(submission_id=sub.id, student_id=sid, final_total=Decimal("22.00"), penalty_percent=Decimal("0"), remarks=None, released_at=datetime.now(timezone.utc))
    ev = SimpleNamespace(id=uuid.uuid4(), status=EvalStatus.DONE)
    score_rows = [(SimpleNamespace(final_marks=Decimal("22"), reason="Solid"), SimpleNamespace(name="Analysis", max_marks=Decimal("25")))]
    db = _mock_db(assignment, sub, mark, evaluation=ev, score_rows=score_rows)

    res = get_my_result(aid, user={"id": str(sid), "role": "STUDENT"}, db=db)
    assert res.criteria[0].ai_assisted is True
