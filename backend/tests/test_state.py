from datetime import datetime, timedelta, timezone
import pytest
from app.services.state import transition, InvalidTransition, validate_for_save

NOW = datetime(2026, 12, 8, tzinfo=timezone.utc)


def test_happy_path_assignment():
    s = "DRAFT"
    for nxt in ["SAVED", "PUBLISHED", "CLOSED", "EVALUATING", "EVALUATED", "MARKS_RELEASED"]:
        s = transition("assignment", s, nxt)
    assert s == "MARKS_RELEASED"


def test_cannot_skip_states():
    with pytest.raises(InvalidTransition):
        transition("assignment", "DRAFT", "PUBLISHED")


def test_released_is_final():
    with pytest.raises(InvalidTransition):
        transition("assignment", "MARKS_RELEASED", "EVALUATING")


def test_submission_failure_can_retry():
    assert transition("submission", "EVAL_FAILED", "EVALUATING") == "EVALUATING"


def test_old_submission_cannot_jump_to_released():
    with pytest.raises(InvalidTransition):
        transition("submission", "SUBMITTED", "RELEASED")


def good():
    return {"title": "T", "core_idea": "x", "deadline": NOW + timedelta(days=1), "max_marks": 25}


def test_validate_ok():
    assert validate_for_save(good(), [{"max_marks": 10}, {"max_marks": 15}], NOW) == []


def test_validate_rubric_sum_mismatch():
    p = validate_for_save(good(), [{"max_marks": 10}, {"max_marks": 10}], NOW)
    assert len(p) == 1 and "20" in p[0]


def test_validate_collects_all_problems():
    a = {"title": "", "core_idea": "", "deadline": NOW - timedelta(days=1), "max_marks": 25}
    assert len(validate_for_save(a, [], NOW)) == 4
