"""PDF text extraction distinguishing GOOD, EMPTY (blank), PARTIAL (scanned/needs OCR), and FAILED."""
import logging
import pdfplumber

logger = logging.getLogger("app.evaluation.extract.pdf")

MIN_CHARS_PER_PAGE = 100


def extract_pdf(path: str) -> tuple[str, str]:
    """Returns (text, quality) where quality is GOOD, EMPTY, PARTIAL (needs OCR), or FAILED."""
    try:
        with pdfplumber.open(path) as pdf:
            pages: list[str] = []
            has_images = False
            for p in pdf.pages:
                pages.append(p.extract_text() or "")
                if not has_images and (getattr(p, "images", None) or []):
                    has_images = True
    except Exception:
        logger.exception("Failed to read PDF file at %s", path)
        return "", "FAILED"

    quality = classify(pages, has_images=has_images)
    return "\n\n".join(pages), quality


def classify(pages: list[str], *, has_images: bool | None = None) -> str:
    """Classify extracted page texts. Keeps PARTIAL when has_images is omitted for backwards compat."""
    if not pages:
        return "FAILED"
    total_chars = sum(len(p.strip()) for p in pages)
    if total_chars == 0 and has_images is False:
        return "EMPTY"
    avg = total_chars / len(pages)
    if avg >= MIN_CHARS_PER_PAGE:
        return "GOOD"
    return "PARTIAL"  # probably scanned or image-based: run OCR
