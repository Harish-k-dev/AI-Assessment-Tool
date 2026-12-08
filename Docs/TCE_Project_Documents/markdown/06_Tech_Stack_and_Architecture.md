# Tech Stack and Architecture

## 1. Stack (pinned for v1)

| Layer | Choice | Notes |
|---|---|---|
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS | |
| UI components | shadcn/ui | |
| Backend | Python 3.11, FastAPI | |
| ORM and migrations | SQLAlchemy 2, Alembic | |
| Database | PostgreSQL 16 | |
| Queue | Redis 7 and Celery | |
| Scheduler | Celery beat | Runs the deadline check every minute |
| File storage | Local disk behind a storage interface | Swap for S3 later |
| Auth | Google OAuth (OpenID Connect) | `@tce.edu` only |
| PDF text | pdfplumber | |
| Word text | python-docx | |
| OCR fallback | Tesseract via pytesseract, or a vision-capable LLM | For scanned PDFs |
| AI | Provider interface; default Gemini API, swappable | See evaluation spec |
| Containers | Docker Compose | Local run |
| Tests | pytest, Playwright | |

Do not change these without team agreement.

## 2. System diagram

```
Browser (Next.js)
     |
     v
FastAPI  ----------  PostgreSQL
  |   \
  |    +----------- Local file storage
  v
Redis (queue) --> Celery workers --> AI provider
       ^                         \-> Google Forms API
       |
 Celery beat (scheduler)
```

## 3. Repository layout

```
repo/
  README.md
  AGENT_RULES.md
  docker-compose.yml
  docs/                 # these documents
  backend/
    app/
      main.py
      config.py
      db/               # models, session, migrations
      api/              # routers: auth, admin, assignments, submissions, results
      services/         # business logic: penalties, state transitions, release
      evaluation/
        base.py         # Evaluator interface
        written.py
        report.py
        gform.py
        providers/      # gemini.py, base.py
        prompts/        # prompt files (versioned)
        extract/        # pdf.py, docx.py, ocr.py
      workers/          # celery app and tasks
      storage/          # storage interface and local implementation
    tests/
  frontend/
    app/                # routes by role: /admin, /faculty, /student
    components/
    lib/                # api client, auth
  samples/              # seed data and test fixtures
```

## 4. Conventions

**Backend**
- Routers are thin. Business rules live in `services/`.
- All state changes go through one function per transition in `services/state.py`.
- Every write that changes marks, status or rubric writes an `audit_log` row.
- Use Pydantic models for all request and response bodies.
- Config comes from environment variables only.

**Frontend**
- Server components for read pages, client components for forms.
- One API client in `lib/api.ts`. No fetch calls scattered in components.
- Role-based route groups: `/admin`, `/faculty`, `/student`.
- Show marks only from the result endpoint. Never compute them in the browser.

**Naming**
- Python: snake_case. TypeScript: camelCase variables, PascalCase components.
- Tables: plural snake_case. Enum values: UPPER_SNAKE.

## 5. Evaluator interface

```python
class Evaluator(Protocol):
    def evaluate(self, submission: Submission, assignment: Assignment,
                 rubric: list[RubricCriterion]) -> EvaluationResult: ...
```

`EvaluationResult` holds a list of criterion results (awarded, reason, evidence, confidence), an overall confidence and a `needs_manual` flag with reason. Implementations: `WrittenEvaluator`, `ReportEvaluator`, `GFormEvaluator`. A `CodingEvaluator` is out of scope for v1; do not create a stub beyond raising `NotImplementedError`.

## 6. Environment variables

| Name | Purpose |
|---|---|
| DATABASE_URL | Postgres connection |
| REDIS_URL | Queue |
| GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET | OAuth |
| ALLOWED_EMAIL_DOMAIN | `tce.edu` |
| AI_PROVIDER | `gemini` (default) |
| AI_API_KEY | Provider key |
| AI_MODEL | Model name |
| STORAGE_ROOT | Local file path |
| SESSION_SECRET | Cookie signing |

## 7. Local run

```
docker compose up -d db redis
cd backend && alembic upgrade head && uvicorn app.main:app --reload
cd backend && celery -A app.workers.celery_app worker --loglevel=info
cd backend && celery -A app.workers.celery_app beat --loglevel=info
cd frontend && npm install && npm run dev
```

Seed data: `python -m app.seed` loads sample users, two subjects, assignments and submissions.

## 8. Security basics

- Server-side role and ownership checks on every endpoint.
- Reject any Google account outside `@tce.edu`, and any email not present in `users`.
- Student text is untrusted input to the AI. See the prompt library.
- No secrets in the repository.
- Uploaded files are never executed and never served from a public path.
