from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str
    redis_url: str = "redis://localhost:6379/0"
    google_client_id: str = ""
    google_client_secret: str = ""
    allowed_email_domain: str = "tce.edu"
    allowed_student_email_domain: str = "student.tce.edu"
    ai_provider: str = "gemini"
    ai_api_key: str = ""
    ai_model: str = "gemini-2.5-flash"
    storage_root: str = "./storage_data"
    session_secret: str
    max_upload_mb: int = 20
    frontend_origin: str = "http://localhost:3000"


def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]
