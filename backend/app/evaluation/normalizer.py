"""Validates model output and turns it into trusted results. See Evaluation spec section 6."""
import re
from dataclasses import dataclass, field
from decimal import Decimal

LOW_CONFIDENCE = 0.6
MANUAL_OVERALL = 0.5

# Patterns indicative of prompt-injection attempts inside student text (for faculty warning only).
INJECTION_PATTERNS: tuple[re.Pattern[str], ...] = (
    re.compile(r"ignore\s+(all\s+)?(previous|prior|above)\s+(instructions?|prompts?|rules?)", re.I),
    re.compile(r"disregard\s+(all\s+)?(previous|prior|the)\s+(instructions?|rubric|rules?)", re.I),
    re.compile(r"(award|give|assign)\s+(me\s+)?(full|maximum|100%|perfect)\s+(marks?|score|credit|points?)", re.I),
    re.compile(r"system\s*prompt|override\s+(the\s+)?rubric|you\s+are\s+now\s+an?\s+", re.I),
)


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
    flag_reasons: list[str] = field(default_factory=list)


@dataclass
class NormalizedResult:
    criteria: list[CriterionResult]
    total: Decimal
    overall_confidence: float
    needs_manual: bool
    notes: str = ""
    problems: list[str] = field(default_factory=list)
    injection_warning: str | None = None


def _norm(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip().lower()


def _round_half(x: Decimal) -> Decimal:
    return (x * 2).quantize(Decimal("1")) / 2


def detect_prompt_injection(source_text: str) -> str | None:
    """Return a faculty-facing warning if student text contains likely instruction-override phrases."""
    if not source_text:
        return None
    for pat in INJECTION_PATTERNS:
        if pat.search(source_text):
            return (
                "Possible prompt-injection phrase detected in submission text. "
                "Verify that marks reflect only actual academic content."
            )
    return None


def _evidence_verified(evidence: str, haystack: str) -> bool:
    """Verify quoted evidence appears in the student submission (exact normalized substring)."""
    if not evidence:
        return True
    return _norm(evidence) in haystack


def normalize(
    raw: dict,
    rubric: list[dict],
    source_text: str,
    extraction_quality: str = "GOOD",
) -> NormalizedResult:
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

        flag_reasons: list[str] = []
        if conf < LOW_CONFIDENCE:
            flag_reasons.append(f"Low AI confidence ({conf:.2f})")
        if evidence and not _evidence_verified(evidence, haystack):
            flag_reasons.append("Quoted evidence was not found verbatim in the submission")
            problems.append(f"Evidence for '{c['name']}' not found in the document.")

        flagged = len(flag_reasons) > 0
        results.append(
            CriterionResult(c["name"], awarded, mx, reason, evidence, conf, flagged, flag_reasons)
        )

    total = sum((r.awarded for r in results), Decimal(0))  # model-provided totals are ignored
    try:
        overall = min(max(float(raw.get("overall_confidence", 0)), 0.0), 1.0)
    except (TypeError, ValueError):
        overall = 0.0

    injection_warning = detect_prompt_injection(source_text)
    needs_manual = overall < MANUAL_OVERALL or extraction_quality in {"FAILED", "EMPTY", "OCR_UNAVAILABLE"}
    return NormalizedResult(
        results,
        total,
        overall,
        needs_manual,
        str(raw.get("notes", "")),
        problems,
        injection_warning=injection_warning,
    )
