"""Allowed state transitions. Every status change in the app goes through `transition`."""
from decimal import Decimal

ASSIGNMENT_TRANSITIONS: dict[str, set[str]] = {
    "DRAFT": {"SAVED"},
    "SAVED": {"DRAFT", "PUBLISHED"},
    "PUBLISHED": {"CLOSED", "DRAFT"} ,
    "CLOSED": {"EVALUATING"},
    "EVALUATING": {"EVALUATED"},
    "EVALUATED": {"EVALUATING", "MARKS_RELEASED"},
    "MARKS_RELEASED": set(),
}

SUBMISSION_TRANSITIONS: dict[str, set[str]] = {
    "SUBMITTED": {"EVALUATING"},
    "EVALUATING": {"AI_EVALUATED", "EVAL_FAILED", "NEEDS_MANUAL"},
    "EVAL_FAILED": {"EVALUATING"},
    "AI_EVALUATED": {"FACULTY_REVIEWED", "EVALUATING"},
    "NEEDS_MANUAL": {"FACULTY_REVIEWED", "EVALUATING"},
    "FACULTY_REVIEWED": {"RELEASED", "EVALUATING"},
    "RELEASED": set(),
}


class InvalidTransition(Exception):
    pass


def transition(kind: str, current: str, target: str) -> str:
    table = ASSIGNMENT_TRANSITIONS if kind == "assignment" else SUBMISSION_TRANSITIONS
    if target not in table.get(current, set()):
        raise InvalidTransition(f"{kind}: {current} -> {target} is not allowed")
    return target


def validate_for_save(a: dict, criteria: list[dict], now) -> list[str]:
    """Returns a list of human-readable failures. Empty list means the assignment can be saved."""
    problems: list[str] = []
    if not (a.get("title") or "").strip():
        problems.append("Add a title.")
    if not (a.get("core_idea") or "").strip():
        problems.append("Add the core idea.")
    if a.get("deadline") is None or a["deadline"] <= now:
        problems.append("Set a deadline in the future.")
    if not criteria:
        problems.append("Add at least one rubric criterion.")
    else:
        total = sum(Decimal(str(c["max_marks"])) for c in criteria)
        if total != Decimal(str(a.get("max_marks", 0))):
            problems.append(f"Rubric marks add up to {total}, but the assignment is out of {a.get('max_marks')}.")
    return problems
