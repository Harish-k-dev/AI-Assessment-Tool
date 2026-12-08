from decimal import Decimal
import pytest
from app.evaluation.normalizer import normalize, InvalidModelOutput

RUBRIC = [{"name": "Analysis", "max_marks": 10}, {"name": "Structure", "max_marks": 5}]
TEXT = "We used merge sort because it is commonly taught.   All sections are present."


def out(**over):
    base = {"criteria": [
        {"criterion": "Analysis", "awarded": 6, "reason": "Missing comparison.", "evidence": "merge sort because it is commonly taught", "confidence": 0.8},
        {"criterion": "Structure", "awarded": 5, "reason": "Fully met.", "evidence": "", "confidence": 0.9}],
        "overall_confidence": 0.8, "total": 999}
    base.update(over)
    return base


def test_total_is_computed_not_trusted():
    r = normalize(out(), RUBRIC, TEXT)
    assert r.total == Decimal(11)


def test_clamps_and_rounds_to_half():
    o = out()
    o["criteria"][0]["awarded"] = 14
    o["criteria"][1]["awarded"] = 3.3
    r = normalize(o, RUBRIC, TEXT)
    assert r.criteria[0].awarded == Decimal(10)
    assert r.criteria[1].awarded == Decimal("3.5")


def test_missing_criterion_raises():
    o = out()
    o["criteria"].pop()
    with pytest.raises(InvalidModelOutput):
        normalize(o, RUBRIC, TEXT)


def test_empty_reason_raises():
    o = out()
    o["criteria"][0]["reason"] = " "
    with pytest.raises(InvalidModelOutput):
        normalize(o, RUBRIC, TEXT)


def test_fabricated_evidence_is_flagged():
    o = out()
    o["criteria"][0]["evidence"] = "A sentence the student never wrote"
    r = normalize(o, RUBRIC, TEXT)
    assert r.criteria[0].flagged and r.problems


def test_evidence_matching_ignores_whitespace_and_case():
    o = out()
    o["criteria"][1]["evidence"] = "ALL sections   are present."
    assert not normalize(o, RUBRIC, TEXT).criteria[1].flagged


def test_low_confidence_flagged():
    o = out()
    o["criteria"][1]["confidence"] = 0.4
    assert normalize(o, RUBRIC, TEXT).criteria[1].flagged


def test_needs_manual_on_low_overall_or_failed_extraction():
    assert normalize(out(overall_confidence=0.3), RUBRIC, TEXT).needs_manual
    assert normalize(out(), RUBRIC, TEXT, extraction_quality="FAILED").needs_manual
    assert not normalize(out(), RUBRIC, TEXT).needs_manual
