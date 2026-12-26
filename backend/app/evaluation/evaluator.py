"""Core evaluation runner: builds prompts with <student_submission> tags and normalizes output."""
import json
import logging
from pathlib import Path

from app.evaluation.extract.docx import extract_docx
from app.evaluation.extract.ocr import extract_ocr
from app.evaluation.extract.pdf import extract_pdf
from app.evaluation.normalizer import NormalizedResult, normalize
from app.evaluation.providers.base import LLMProvider

logger = logging.getLogger("app.evaluation.evaluator")

PROMPTS_DIR = Path(__file__).parent / "prompts"


def _load_system_prompt(assignment_type: str) -> str:
    filename = "report.txt" if assignment_type == "REPORT" else "written.txt"
    path = PROMPTS_DIR / filename
    return path.read_text(encoding="utf-8").strip()


def extract_submission_text(file_path: str) -> tuple[str, str]:
    ext = Path(file_path).suffix.lower()
    if ext == ".docx":
        return extract_docx(file_path)
    if ext == ".pdf":
        text, quality = extract_pdf(file_path)
        if quality == "PARTIAL":
            ocr_text, ocr_quality = extract_ocr(file_path)
            if ocr_text.strip():
                return ocr_text, ocr_quality
            if ocr_quality == "OCR_UNAVAILABLE":
                return text, "OCR_UNAVAILABLE"
            if not text.strip() and ocr_quality == "EMPTY":
                return "", "EMPTY"
        return text, quality
    try:
        content = Path(file_path).read_text(encoding="utf-8", errors="ignore")
        return content, "GOOD" if content.strip() else "EMPTY"
    except Exception:
        logger.exception("Failed to read submission file at %s", file_path)
        return "", "FAILED"


def evaluate_text(
    provider: LLMProvider,
    *,
    title: str,
    core_idea: str,
    rubric: list[dict],
    student_text: str,
    assignment_type: str = "WRITTEN",
    samples: list[dict] | None = None,
    extraction_quality: str = "GOOD",
) -> tuple[NormalizedResult, dict]:
    system_prompt = _load_system_prompt(assignment_type)
    sample_block = ""
    if samples:
        formatted = [f"[{s['kind']}]\n{s['text']}" for s in samples if s.get("text")]
        if formatted:
            sample_block = "Calibration Samples:\n" + "\n\n".join(formatted) + "\n\n"

    user_prompt = (
        f"Assignment: {title}\n"
        f"Core Idea: {core_idea}\n"
        f"Rubric: {json.dumps(rubric)}\n\n"
        f"{sample_block}"
        f"<student_submission>\n{student_text}\n</student_submission>"
    )
    raw = provider.generate_json(system_prompt, user_prompt)
    normalized = normalize(raw, rubric, student_text, extraction_quality=extraction_quality)
    return normalized, raw
