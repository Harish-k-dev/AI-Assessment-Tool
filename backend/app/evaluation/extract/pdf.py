"""PDF text extraction with a scan check."""
import pdfplumber

MIN_CHARS_PER_PAGE = 100


def extract_pdf(path: str) -> tuple[str, str]:
    """Returns (text, quality) where quality is GOOD, PARTIAL (needs OCR) or FAILED."""
    try:
        with pdfplumber.open(path) as pdf:
            pages = [(p.extract_text() or "") for p in pdf.pages]
    except Exception:
        return "", "FAILED"
    return "\n\n".join(pages), classify(pages)


def classify(pages: list[str]) -> str:
    if not pages:
        return "FAILED"
    avg = sum(len(p.strip()) for p in pages) / len(pages)
    if avg >= MIN_CHARS_PER_PAGE:
        return "GOOD"
    return "PARTIAL"  # probably scanned: run OCR or the vision prompt, then re-classify
