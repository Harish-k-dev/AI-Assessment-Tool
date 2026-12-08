"""Late penalty rules. Pure functions: no database, no clock. See State Machine spec section 3."""
from datetime import datetime, timedelta
from decimal import Decimal, ROUND_HALF_UP
import math


def hours_late(submitted_at: datetime, deadline: datetime) -> float:
    """Hours after the deadline, never negative. Both datetimes must be timezone-aware."""
    delta = submitted_at - deadline
    return max(0.0, delta.total_seconds() / 3600)


def days_late(hours: float) -> int:
    """Any part of a day counts as a full day."""
    return math.ceil(hours / 24) if hours > 0 else 0


def penalty_percent(hours: float, per_day: Decimal, cap: Decimal) -> Decimal:
    pct = Decimal(per_day) * days_late(hours)
    return min(Decimal(cap), pct)


def apply_penalty(raw_total: Decimal, percent: Decimal) -> Decimal:
    final = Decimal(raw_total) * (Decimal(100) - Decimal(percent)) / Decimal(100)
    return final.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def accepts_submission(now: datetime, deadline: datetime, hard_cutoff_days: int | None) -> bool:
    """True if a submission made at `now` is still allowed (on time, or late within the cutoff)."""
    if now <= deadline:
        return True
    if hard_cutoff_days is None:
        return True
    return now <= deadline + timedelta(days=hard_cutoff_days)
