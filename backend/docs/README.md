# Backend Technical Documentation

Technical reference for the TCE AI-Assisted Assignment Evaluation Platform backend (`backend/`).

## Documentation Index

| Document | Scope |
| :--- | :--- |
| [01_Database_and_Schema.md](./01_Database_and_Schema.md) | PostgreSQL 16 schema, enums, partial indexes, Alembic migrations, SQLAlchemy 2.0 ORM models |
| [02_Auth_Privileges_and_Security.md](./02_Auth_Privileges_and_Security.md) | Session cookies, Google OAuth & `scrypt` password auth, RBAC, subject/group ownership, release gate, audit logging |
| [03_API_Specification.md](./03_API_Specification.md) | All `/api/v1` endpoints, request/response schemas, middleware, error envelope |
| [04_Services_State_and_Evaluation.md](./04_Services_State_and_Evaluation.md) | State machines, late penalty math, mark computation, AI evaluation pipeline, file storage, Celery workers |

---

## Architecture & Stack

- **Web Framework**: FastAPI (`app/main.py`) served under `/api/v1`
- **Database**: PostgreSQL 16 via SQLAlchemy 2.0 (`app/db/session.py`, `app/db/models.py`) + Alembic (`alembic/`)
- **Async / Background**: Celery + Redis (`app/workers/celery_app.py`, `app/workers/tasks.py`) with Celery Beat polling deadlines every 60s
- **AI Evaluation**: Pluggable `LLMProvider` (`GeminiProvider` using `gemini-2.5-flash` by default, or `FakeProvider` for tests)
- **File Storage**: `Storage` protocol implemented by `LocalStorage` (`app/storage/base.py`) rooted at `STORAGE_ROOT`

---

## Directory Map

```text
backend/
├── alembic/                  # Alembic migration environment and versioned scripts
├── app/
│   ├── api/                  # FastAPI routers (thin HTTP layer; delegates to services/)
│   ├── db/                   # SQLAlchemy engine, SessionLocal, Base, and ORM models
│   ├── evaluation/           # Text extraction (PDF/DOCX/OCR), prompts, LLM providers, normalizer
│   ├── schemas/              # Pydantic v2 request/response models
│   ├── services/             # Core business logic, state machine, penalty, marks, permissions, audit
│   ├── storage/              # File storage abstraction (LocalStorage)
│   ├── workers/              # Celery app, beat schedule, and background tasks
│   ├── config.py             # Pydantic BaseSettings (.env loader)
│   ├── deps.py               # FastAPI dependency providers (get_db, get_storage, get_provider)
│   ├── main.py               # FastAPI app factory, middleware, exception handlers, router registration
│   ├── security.py           # Password hashing (scrypt), @tce.edu check, session & role dependencies
│   └── seed.py               # Local development database seeder
├── tests/                    # Pytest suite (state, penalty, release rule, normalizer, extract/storage)
├── docker-compose.yml        # Local PostgreSQL, Redis, API, and Celery worker/beat services
├── requirements.txt          # Python dependencies
├── schema.sql                # Base PostgreSQL 16 DDL
└── schema_additions.sql      # Incremental DDL additions (overrides, idempotent evals, Google Forms)
```

---

## Configuration (`app/config.py`)

Loaded via `pydantic_settings.BaseSettings` from `.env` (`extra="ignore"`):

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `DATABASE_URL` | *(required)* | PostgreSQL connection string |
| `REDIS_URL` | `redis://localhost:6379/0` | Celery broker and result backend |
| `SESSION_SECRET` | *(required)* | HMAC key for Starlette `SessionMiddleware` |
| `ALLOWED_EMAIL_DOMAIN` | `tce.edu` | Enforced institutional email domain |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | `""` | Google OAuth 2.0 credentials |
| `AI_PROVIDER` | `gemini` | `gemini` or `fake` |
| `AI_API_KEY` | `""` | Gemini API key |
| `AI_MODEL` | `gemini-2.5-flash` | Model identifier |
| `STORAGE_ROOT` | `./storage_data` | Root directory for `LocalStorage` |
| `MAX_UPLOAD_MB` | `20` | Maximum submission/sample upload size |
| `FRONTEND_ORIGIN` | `http://localhost:3000` | Allowed CORS origin |
