"""DOCX text extraction."""
import docx


def extract_docx(path: str) -> tuple[str, str]:
    """Returns (text, quality) where quality is GOOD or FAILED."""
    try:
        doc = docx.Document(path)
        parts: list[str] = [p.text for p in doc.paragraphs if p.text.strip()]
        for table in doc.tables:
            for row in table.rows:
                row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
                if row_text:
                    parts.append(row_text)
        text = "\n\n".join(parts)
        return (text, "GOOD" if text.strip() else "FAILED")
    except Exception:
        return "", "FAILED"
