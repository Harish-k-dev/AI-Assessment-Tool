"""Validates model output and turns it into trusted results. See Evaluation spec section 6."""
import re
from dataclasses import dataclass, field
from decimal import Decimal

LOW_CONFIDENCE = 0.6
MANUAL_OVERALL = 0.5


class InvalidModelOutput(Exception):
    pass


@dataclass
class CriterionResult:
    name: str
    awarded: Decimal
    max: Decimal
    reason: str
    evidence: str
    confidence: float
    flagged: bool = False


@dataclass
class NormalizedResult:
    criteria: list[CriterionResult]
    total: Decimal
    overall_confidence: float
    needs_manual: bool
    notes: str = ""
    problems: list[str] = field(default_factory=list)


def _norm(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip().lower()


def _round_half(x: Decimal) -> Decimal:
    return (x * 2).quantize(Decimal("1")) / 2


def normalize(raw: dict, rubric: list[dict], source_text: str, extraction_quality: str = "GOOD") -> NormalizedResult:
    """rubric: [{"name": str, "max_marks": number}]. Raises InvalidModelOutput if the shape is wrong."""
    items = raw.get("criteria")
    if not isinstance(items, list):
        raise InvalidModelOutput("'criteria' must be a list")

    by_name = {str(i.get("criterion", "")).strip(): i for i in items if isinstance(i, dict)}
    haystack = _norm(source_text)
    results: list[CriterionResult] = []
    problems: list[str] = []

    for c in rubric:
        item = by_name.get(c["name"])
        if item is None:
            raise InvalidModelOutput(f"Missing criterion: {c['name']}")
        mx = Decimal(str(c["max_marks"]))
        try:
            awarded = Decimal(str(item["awarded"]))
        except Exception:
            raise InvalidModelOutput(f"Bad 'awarded' for {c['name']}")
        awarded = _round_half(min(max(awarded, Decimal(0)), mx))
        reason = str(item.get("reason", "")).strip()
        if not reason:
            raise InvalidModelOutput(f"Empty reason for {c['name']}")
        evidence = str(item.get("evidence", "")).strip()
        try:
            conf = min(max(float(item.get("confidence", 0)), 0.0), 1.0)
        except (TypeError, ValueError):
            conf = 0.0
        flagged = conf < LOW_CONFIDENCE
        if evidence and _norm(evidence) not in haystack:
            flagged = True
            problems.append(f"Evidence for '{c['name']}' not found in the document.")
        results.append(CriterionResult(c["name"], awarded, mx, reason, evidence, conf, flagged))

    total = sum((r.awarded for r in results), Decimal(0))  # model-provided totals are ignored
    try:
        overall = min(max(float(raw.get("overall_confidence", 0)), 0.0), 1.0)
    except (TypeError, ValueError):
        overall = 0.0
    needs_manual = overall < MANUAL_OVERALL or extraction_quality == "FAILED"
    return NormalizedResult(results, total, overall, needs_manual, str(raw.get("notes", "")), problems)
