from collections.abc import Generator

from sqlalchemy.orm import Session

from app.config import get_settings
from app.db.session import SessionLocal
from app.evaluation.providers.base import FakeProvider, LLMProvider
from app.evaluation.providers.gemini import GeminiProvider
from app.storage.base import LocalStorage, Storage


def get_db() -> Generator[Session, None, None]:
    """Yield a SQLAlchemy session; commit on success, rollback on error."""
    db = SessionLocal()
    try:
        yield db
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def get_storage() -> Storage:
    """Return configured local file storage."""
    return LocalStorage(get_settings().storage_root)


def get_provider() -> LLMProvider:
    """Return the configured LLM provider (Gemini or FakeProvider)."""
    settings = get_settings()
    if settings.ai_provider == "fake":
        return FakeProvider({})
    return GeminiProvider(api_key=settings.ai_api_key, model=settings.ai_model)
