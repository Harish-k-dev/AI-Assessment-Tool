"""OCR fallback for scanned PDFs."""
import pytesseract
from pdf2image import convert_from_path


def extract_ocr(path: str) -> tuple[str, str]:
    """Convert PDF pages to images and run Tesseract OCR."""
    try:
        images = convert_from_path(path)
        pages = [pytesseract.image_to_string(img) for img in images]
        text = "\n\n".join(p.strip() for p in pages if p.strip())
        return (text, "GOOD" if text else "FAILED")
    except Exception:
        return "", "FAILED"
