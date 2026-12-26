"""OCR fallback for scanned PDFs with explicit binary availability detection."""
import logging
import shutil
import pytesseract
from pdf2image import convert_from_path

logger = logging.getLogger("app.evaluation.extract.ocr")


def ocr_available() -> bool:
    """Check whether both Tesseract and Poppler (pdftoppm) binaries are available on PATH."""
    return shutil.which("tesseract") is not None and shutil.which("pdftoppm") is not None


def extract_ocr(path: str) -> tuple[str, str]:
    """Convert PDF pages to images and run Tesseract OCR.

    Returns (text, quality) where quality is GOOD, OCR_UNAVAILABLE, or FAILED.
    """
    if not ocr_available():
        logger.warning(
            "OCR skipped for %s because tesseract=%s, pdftoppm=%s",
            path,
            shutil.which("tesseract") is not None,
            shutil.which("pdftoppm") is not None,
        )
        return "", "OCR_UNAVAILABLE"

    try:
        images = convert_from_path(path)
        pages = [pytesseract.image_to_string(img) for img in images]
        text = "\n\n".join(p.strip() for p in pages if p.strip())
        return (text, "GOOD" if text else "EMPTY")
    except Exception:
        logger.exception("OCR extraction failed for %s", path)
        return "", "FAILED"
