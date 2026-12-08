from datetime import datetime, timedelta, timezone
from decimal import Decimal
from app.services.penalty import hours_late, days_late, penalty_percent, apply_penalty, accepts_submission

D = datetime(2026, 12, 14, 11, 30, tzinfo=timezone.utc)


def test_on_time_has_no_penalty():
    h = hours_late(D - timedelta(hours=1), D)
    assert h == 0 and days_late(h) == 0
    assert penalty_percent(h, Decimal(5), Decimal(30)) == 0


def test_any_part_of_a_day_counts_as_a_day():
    h = hours_late(D + timedelta(hours=16), D)
    assert days_late(h) == 1
    assert penalty_percent(h, Decimal(5), Decimal(30)) == Decimal(5)


def test_exactly_24_hours_is_one_day_and_just_over_is_two():
    assert days_late(24.0) == 1
    assert days_late(24.01) == 2


def test_cap_applies():
    assert penalty_percent(24 * 10, Decimal(5), Decimal(30)) == Decimal(30)


def test_apply_penalty_example_from_spec():
    assert apply_penalty(Decimal("20"), Decimal("5")) == Decimal("19.00")


def test_rounding_half_up():
    assert apply_penalty(Decimal("7.5"), Decimal("5")) == Decimal("7.13")  # 7.125 rounds up


def test_hard_cutoff():
    assert accepts_submission(D + timedelta(days=2), D, 3)
    assert not accepts_submission(D + timedelta(days=3, minutes=1), D, 3)
    assert accepts_submission(D + timedelta(days=30), D, None)
