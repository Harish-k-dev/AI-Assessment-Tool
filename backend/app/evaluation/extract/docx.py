"""DOCX text extraction distinguishing GOOD, EMPTY, and FAILED."""
import logging
import docx

logger = logging.getLogger("app.evaluation.extract.docx")


def extract_docx(path: str) -> tuple[str, str]:
    """Returns (text, quality) where quality is GOOD, EMPTY, or FAILED."""
    try:
        doc = docx.Document(path)
        parts: list[str] = [p.text for p in doc.paragraphs if p.text.strip()]
        for table in doc.tables:
            for row in table.rows:
                row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
                if row_text:
                    parts.append(row_text)
        text = "\n\n".join(parts)
        return (text, "GOOD" if text.strip() else "EMPTY")
    except Exception:
        logger.exception("Failed to read DOCX file at %s", path)
        return "", "FAILED"
