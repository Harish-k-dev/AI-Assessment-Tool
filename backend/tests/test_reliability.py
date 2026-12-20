from datetime import datetime, timedelta, timezone
from decimal import Decimal
import uuid
from unittest.mock import MagicMock, patch

import pytest

from app.security import email_allowed
from app.services import penalty
from app.services.state import InvalidTransition, transition
from app.workers import tasks


def test_one_second_late_counts_as_one_day():
    deadline = datetime(2026, 12, 14, 10, 0, 0, tzinfo=timezone.utc)
    submitted_at = deadline + timedelta(seconds=1)
    hrs = penalty.hours_late(submitted_at, deadline)
    assert hrs > 0
    assert penalty.days_late(hrs) == 1
    assert penalty.penalty_percent(hrs, Decimal("10"), Decimal("50")) == Decimal("10")


def test_penalty_cap_and_round_half_up():
    pct = penalty.penalty_percent(240.0, Decimal("15.00"), Decimal("50.00"))
    assert pct == Decimal("50.00")
    assert penalty.apply_penalty(Decimal("19.33"), pct) == Decimal("9.67")


def test_released_submission_cannot_be_re_evaluated():
    with pytest.raises(InvalidTransition):
        transition("submission", "RELEASED", "EVALUATING")


def test_email_domain_enforcement():
    assert email_allowed("faculty@tce.edu") is True
    assert email_allowed("student@student.tce.edu") is True
    assert email_allowed("faculty@tce.edu", "FACULTY") is True
    assert email_allowed("student@student.tce.edu", "STUDENT") is True
    assert email_allowed("student@tce.edu", "STUDENT") is False
    assert email_allowed("faculty@student.tce.edu", "FACULTY") is False
    assert email_allowed("student@gmail.com") is False


def test_check_deadlines_commits_before_dispatching_celery():
    events: list[str] = []
    mock_db = MagicMock()
    mock_db.commit.side_effect = lambda: events.append("commit")

    fake_assignment = MagicMock()
    fake_assignment.id = uuid.uuid4()
    fake_eval_id = uuid.uuid4()

    with (
        patch.object(tasks, "SessionLocal", return_value=mock_db),
        patch.object(tasks.sched_svc, "find_due_assignments", return_value=[fake_assignment]),
        patch.object(tasks.sched_svc, "start_assignment_evaluation", return_value=[fake_eval_id]),
        patch.object(tasks.evaluate_submission, "delay", side_effect=lambda eid: events.append(f"delay:{eid}")),
    ):
        queued = tasks.check_deadlines()

    assert queued == 1
    assert events == ["commit", f"delay:{fake_eval_id}"]
