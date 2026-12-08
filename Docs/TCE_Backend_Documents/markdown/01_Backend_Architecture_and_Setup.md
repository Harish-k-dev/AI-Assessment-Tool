# Backend Architecture and Setup

## 1. Runtime pieces

| Process | Command | Purpose |
|---|---|---|
| API | `uvicorn app.main:app --reload` | HTTP API on port 8000 |
| Worker | `celery -A app.workers.celery_app worker -l info -c 2` | Evaluation and Google Form import jobs |
| Beat | `celery -A app.workers.celery_app beat -l info` | Runs the deadline scheduler every 60 seconds |
| PostgreSQL | Docker | Data |
| Redis | Docker | Queue and result backend |

Keep the worker concurrency low (2) in the pilot. The free AI tier has request limits.

## 2. Project layout

```
backend/
  schema.sql, schema_additions.sql
  docker-compose.yml, .env.example, requirements.txt
  alembic/                      # migrations (baseline = schema.sql)
  app/
    main.py                     # app factory, middleware, router registration
    config.py                   # settings from environment
    security.py                 # email check, current_user, require_role
    deps.py                     # db session, storage, provider dependencies
    db/
      models.py                 # SQLAlchemy models matching schema.sql
      session.py
    api/
      auth.py  admin.py  assignments.py  submissions.py
      review.py  results.py  groups.py  health.py
    schemas/                    # Pydantic request and response models
    services/
      state.py                  # transitions (provided)
      penalty.py                # late penalty (provided)
      assignments.py            # create, update, save, publish, rubric versioning
      submissions.py            # upload, attempts, groups, late flags
      marks.py                  # compute, recompute, release
      scheduler.py              # deadline claim and job fan-out
      audit.py                  # write_audit()
      permissions.py            # teaches_subject(), enrolled_in(), owns_group()
    evaluation/
      base.py                   # Evaluator protocol and EvaluationResult
      written.py  report.py  gform.py
      normalizer.py             # provided
      prompts/                  # versioned prompt files
      providers/                # base.py, gemini.py (provided)
      extract/                  # pdf.py (provided), docx.py, ocr.py
    integrations/
      google_forms.py           # OAuth and Forms API client
    workers/
      celery_app.py  tasks.py   # evaluate_submission, import_gform, check_deadlines
    storage/                    # base.py (provided)
    seed.py                     # sample data
  tests/                        # provided tests plus new ones
```

## 3. Application setup (`main.py`)

- Create the FastAPI app with prefix `/api/v1`.
- `SessionMiddleware` with `SESSION_SECRET`, `same_site="lax"`, `https_only=False` locally, `max_age` 8 hours.
- `CORSMiddleware` allowing only `FRONTEND_ORIGIN` with credentials.
- Exception handlers that return the standard error shape `{ "error": { "code", "message" } }` for validation, HTTP and unexpected errors.
- Request id middleware: generate a UUID per request, add to logs and the `X-Request-Id` response header.

## 4. Dependencies (`deps.py`)

| Dependency | Gives |
|---|---|
| `get_db` | A SQLAlchemy session, commit on success, rollback on error |
| `get_storage` | `LocalStorage(STORAGE_ROOT)` |
| `get_provider` | `GeminiProvider` or `FakeProvider` from `AI_PROVIDER` |
| `current_user`, `require_role(...)` | From `security.py` |

## 5. Database

- Baseline migration: apply `schema.sql` then `schema_additions.sql`.
- SQLAlchemy models mirror the SQL exactly. Use `UUID(as_uuid=True)`, `JSONB`, `Numeric(6,2)` and the native enums.
- All timestamps are timezone-aware UTC. Convert to Asia/Kolkata only in the frontend.
- Use `Decimal` for marks everywhere. Never float.

## 6. First-time setup

```
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env            # fill in GOOGLE_CLIENT_ID, AI_API_KEY, SESSION_SECRET
docker compose up -d
psql "postgresql://tce:tce_local_password@localhost:5432/tce_assignments" -f schema.sql -f schema_additions.sql
python -m app.seed              # loads sample data
pytest                          # 25 tests should pass
uvicorn app.main:app --reload
```

Interactive API docs appear at `http://localhost:8000/docs` while developing.

## 7. Configuration reference

See `.env.example`. Settings are read once through `get_settings()`. Do not read `os.environ` elsewhere.

## 8. Pagination and filtering

List endpoints accept `page` and `page_size` (default 25, maximum 100) and return `{ "items": [...], "total": n, "page": n, "page_size": n }`. Filters are explicit query parameters, never free-form SQL.

## 9. Time handling

- Compare deadlines with `datetime.now(timezone.utc)`.
- A submission's `submitted_at` is set by the server, never by the client.
- Tests pass the clock in as an argument to the pure functions in `penalty.py`.
