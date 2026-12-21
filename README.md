# TCE AI-Assisted Assignment Evaluation Platform

An AI-assisted assignment evaluation platform built for **Thiagarajar College of Engineering (TCE)** to streamline first-pass grading while keeping faculty in full control of final marks, feedback, and grade release.

> **Core Philosophy:** The AI acts strictly as a grading assistant. It drafts per-criterion marks, deductions, and evidence, while **faculty always own the final score** and **no mark is ever visible to students until explicitly released**.

---

## Table of Contents

1. [Purpose & Real-World Context](#1-purpose--real-world-context)
2. [Core Design Principles & Hard Rules](#2-core-design-principles--hard-rules)
3. [System Architecture & End-to-End Flow](#3-system-architecture--end-to-end-flow)
4. [Tech Stack: Why, Where & Purpose](#4-tech-stack-why-where--purpose)
5. [State Machines & Business Logic](#5-state-machines--business-logic)
6. [AI Evaluation Pipeline & Safeguards](#6-ai-evaluation-pipeline--safeguards)
7. [Database Schema Overview](#7-database-schema-overview)
8. [API Surface (`/api/v1`)](#8-api-surface-apiv1)
9. [Repository Structure](#9-repository-structure)
10. [Local Setup & Running the Project](#10-local-setup--running-the-project)

---

## 1. Purpose & Real-World Context

### Why This Project Exists
In university courses, grading subjective written assignments, lab reports, and open-ended responses across 60–100+ students per subject is time-consuming and prone to fatigue-induced inconsistency. Students often receive a single total score without understanding *why* marks were deducted.

This platform solves both problems:
- **For Faculty:** Cuts first-pass evaluation time by automatically extracting submission text, scoring each rubric criterion against the faculty's core idea and calibration samples, flagging low-confidence or unreadable submissions, and providing an interactive review workspace.
- **For Students:** Provides transparent, criterion-by-criterion breakdowns with explicit reasons for every deduction and clear late-penalty calculations—only after faculty review and release.
- **For Administrators:** Centralizes user provisioning, subject-to-faculty/student mappings, CSV bulk onboarding, and an immutable audit log.

### Where It Is Used (v1 Scope)
- **Target Institution:** Thiagarajar College of Engineering (TCE), Madurai.
- **Deployment Scope (v1):** Local pilot supporting 2 subjects and ~100 students across three roles: `ADMIN`, `FACULTY`, and `STUDENT`.
- **Supported Assignment Types:**
  - `WRITTEN`: Typed or scanned PDFs (extracted via `pdfplumber` with Tesseract OCR fallback).
  - `REPORT`: PDF or Word (`.docx`) documents evaluated against structural and content rubrics.
  - `GFORM`: Linked Google Forms (objective + open-ended responses).
  - `CODING`: Reserved in schema/enums only; coding evaluation is intentionally out of scope for v1.

---

## 2. Core Design Principles & Hard Rules

The codebase enforces several non-negotiable invariants at the API, service, and database layers:

1. **API-Enforced Release Gate:** Students can never view marks, deduction reasons, or evaluation metadata before `marks.released_at` is set (`GET /api/v1/me/assignments/{assignment_id}/result` returns `403 MARKS_NOT_RELEASED`).
2. **Immutable AI Baseline (`ai_marks` vs. `final_marks`):** AI-generated scores are stored in `criterion_scores.ai_marks` and are never overwritten. Faculty edits update `criterion_scores.final_marks`, preserving a full comparison between AI drafts and human decisions.
3. **Deterministic Totals & Late Penalties:** Any total score returned by an LLM is **ignored**. Totals (`raw_total`), late-penalty percentages, and `final_total` are computed deterministically in Python (`app/services/penalty.py` and `app/services/marks.py`).
4. **Prompt-Injection Isolation:** Untrusted student submission text is always wrapped inside `<student_submission>...</student_submission>` tags in LLM prompts (`app/evaluation/evaluator.py`).
5. **Immutable Audit Trail:** Every change to marks, assignment/submission status, or rubric criteria writes a row to `audit_log` with `before_json` and `after_json` snapshots (`app/services/audit.py`).
6. **Domain-Restricted, Pre-Provisioned Auth:** Only pre-provisioned active accounts in `users` may sign in, restricted to `@tce.edu` (faculty/admin) and `@student.tce.edu` (students), enforced both in the API (`app/api/auth.py`) and via a PostgreSQL `CHECK` constraint (`users_email_tce_check`).
7. **Configurable AI Disclosure:** AI-assisted indicators are hidden from student result views unless the assignment's `show_ai_label` flag is enabled (`false` by default).

---

## 3. System Architecture & End-to-End Flow

### High-Level Architecture

```text
+-----------------------------------+
|   Browser (Next.js 15 / React 19) |
|   /admin  |  /faculty  | /student |
+-----------------+-----------------+
                  | HTTP + Session Cookie (credentials: 'include')
                  v
+-----------------------------------+         +------------------------+
|     FastAPI Backend (/api/v1)     |<------->|     PostgreSQL 16      |
|  Routers -> Services -> DB/Storage|         |  (SQLAlchemy + Alembic)|
+--------+-----------------+--------+         +------------------------+
         |                 |
         v                 v
+-----------------+  +----------------------+
| Local Disk      |  | Redis 7 (Broker)     |
| StorageService  |  +----------+-----------+
+-----------------+             ^
                                |
         +----------------------+----------------------+
         |                                             |
+--------+---------+                         +---------+--------+
|   Celery Beat    |                         |  Celery Worker   |
| (60s deadline    |                         | (Async Eval Job) |
|  check scheduler)|                         +---------+--------+
+------------------+                                   |
                                                       v
                                             +--------------------+
                                             | Extraction Layer   |
                                             | PDF / DOCX / OCR   |
                                             +---------+----------+
                                                       |
                                                       v
                                             +--------------------+
                                             | LLMProvider        |
                                             | (Gemini API)       |
                                             +---------+----------+
                                                       |
                                                       v
                                             +--------------------+
                                             | Normalizer & Marks |
                                             | Validation/Penalty |
                                             +--------------------+
```

### End-to-End Lifecycle

1. **Provisioning (Admin):** Admin creates subjects, adds faculty/students (individually or via CSV bulk upload), and maps faculty and students to subjects.
2. **Assignment Authoring (Faculty):** Faculty creates an assignment (`DRAFT`), defines the `core_idea`, builds rubric criteria whose `max_marks` sum to the assignment's `max_marks`, optionally uploads calibration samples (`REFERENCE_ANSWER`, `GOOD_SAMPLE`, `POOR_SAMPLE`), sets deadline/late-penalty rules, saves (`SAVED`), and publishes (`PUBLISHED`).
3. **Submission (Student):** Enrolled students view published assignments, form groups (if `is_group` is enabled), and upload PDF/DOCX files. Resubmissions before the deadline (or within `hard_cutoff_days`) increment `attempt_no` and mark only the newest attempt with `is_latest = true`. Late duration (`hours_late`) is recorded at upload time.
4. **Automated Trigger (Celery Beat):** Every 60 seconds, `app.workers.tasks.check_deadlines` queries for `PUBLISHED` assignments past their `deadline`, transitions them to `CLOSED -> EVALUATING`, creates `QUEUED` `Evaluation` rows for every latest submission, and dispatches `evaluate_submission` tasks to Redis.
5. **Evaluation Pipeline (Celery Worker):**
   - Extracts text from the uploaded file (`pdfplumber`, `python-docx`, or `pytesseract` OCR fallback).
   - Builds the prompt with the assignment's rubric, `core_idea`, calibration samples, and `<student_submission>` text.
   - Calls `GeminiProvider.generate_json(...)` and validates/normalizes the response via `normalizer.py`.
   - Saves `CriterionScore` rows, transitions the submission to `AI_EVALUATED` (or `NEEDS_MANUAL` / `EVAL_FAILED`), and computes `Mark` rows with late penalties.
   - When all submissions finish, transitions the assignment to `EVALUATED`.
6. **Review & Release (Faculty):** Faculty inspects submissions, reviews flagged criteria, edits `final_marks` or adds remarks/group-member overrides, approves submissions (`FACULTY_REVIEWED`), and triggers release (`MARKS_RELEASED`), which sets `marks.released_at` and transitions submissions to `RELEASED`.
7. **Result Viewing (Student):** Once `released_at` is set, students view their total, late penalty deduction, and per-criterion marks and reasons.

---

## 4. Tech Stack: Why, Where & Purpose

| Layer | Technology | Where It Is Used | Why It Is Used & Purpose |
|---|---|---|---|
| **Frontend Framework** | **Next.js 15** (App Router) + **React 19** + **TypeScript** | `frontend/app/`, `frontend/components/` | Provides file-based role routing (`/admin`, `/faculty`, `/student`), server/client component separation, and strict compile-time type safety across API contracts. |
| **Styling & UI** | **Tailwind CSS** | `frontend/tailwind.config.ts`, `frontend/globals.css`, `frontend/tokens.json` | Enforces TCE's design tokens (light/dark palette, typography, spacing) consistently without custom CSS bloat. |
| **Data Fetching & State** | **TanStack React Query** (`@tanstack/react-query`) | `frontend/components/providers/QueryProvider.tsx`, `frontend/lib/queries/` | Manages server-state caching, loading/error states, and automatic cache invalidation after mutations (score edits, submissions, releases). |
| **Forms & Validation** | **React Hook Form** + **Zod** | `frontend/lib/schemas/`, `frontend/components/` | Handles complex multi-step forms (e.g., Assignment Wizard) with declarative schema validation before hitting the API. |
| **Icons & Motion** | **Lucide React** & **GSAP** | `frontend/components/ui/`, `frontend/components/animations/` | Lightweight, accessible iconography (`lucide-react`) and controlled landing-page/reveal animations (`gsap`). |
| **Backend API** | **Python 3.11+**, **FastAPI**, **Pydantic v2** | `backend/app/main.py`, `backend/app/api/`, `backend/app/schemas/` | High-performance async-capable REST API with automatic OpenAPI 3.1 schema generation, strict request/response validation, and clean dependency injection. |
| **Database & ORM** | **PostgreSQL 16**, **SQLAlchemy 2.0**, **Alembic** | `backend/app/db/models.py`, `backend/alembic/`, `backend/schema.sql` | Relational integrity for complex academic mappings, partial unique indexes (e.g., one `is_latest` submission per student/group), `JSONB` for rubric levels/audit diffs, and versioned migrations. |
| **Async Queue & Scheduler** | **Redis 7** + **Celery** + **Celery Beat** | `backend/app/workers/celery_app.py`, `backend/app/workers/tasks.py` | Offloads slow PDF/OCR/LLM calls from HTTP request threads so the API stays responsive, enables retries, and runs the 60-second deadline sweep automatically. |
| **Document Extraction** | **pdfplumber**, **python-docx**, **pytesseract** + **pdf2image** | `backend/app/evaluation/extract/` | Extracts clean text from digital PDFs (`pdfplumber`) and Word docs (`python-docx`), automatically falling back to Tesseract OCR (`extract_ocr`) when a PDF has `< 100` chars/page (scanned documents). |
| **AI Provider** | **Google GenAI SDK** (`google-genai`, default `gemini-2.5-flash`) | `backend/app/evaluation/providers/gemini.py` | Abstracted behind `LLMProvider` (`base.py`) so the underlying model/vendor can be swapped without touching evaluation or service logic; uses `temperature=0.1` and `application/json` mode for deterministic structured output. |
| **Authentication & Sessions** | **Google OAuth (OIDC)** (`google-auth`) + **Starlette SessionMiddleware** (`itsdangerous`) | `backend/app/api/auth.py`, `backend/app/security.py`, `backend/app/main.py` | Verifies institutional Google ID tokens (plus local password login fallback), signs HTTP-only `lax` session cookies (`8h` max age), and enforces role/domain checks server-side. |
| **File Storage** | **LocalStorage** behind `Storage` Protocol | `backend/app/storage/base.py` | Stores uploaded assignments and calibration samples on disk with path-traversal protection (`_safe()`), abstracted behind a `Storage` interface for future S3 migration. |
| **Testing & Containers** | **Pytest** + **HTTPX**, **Docker Compose** | `backend/tests/`, `backend/docker-compose.yml` | Reproducible local PostgreSQL 16 + Redis 7 services and isolated unit/integration tests for state transitions, late penalties, normalizer validation, and release rules. |

---

## 5. State Machines & Business Logic

All status changes are validated through a single central gatekeeper in [`backend/app/services/state.py`](backend/app/services/state.py) (`transition(kind, current, target)`), raising `InvalidTransition` on illegal jumps.

### Assignment Lifecycle
```text
DRAFT ──► SAVED ──► PUBLISHED ──► CLOSED ──► EVALUATING ──► EVALUATED ──► MARKS_RELEASED
  ▲         │           │                         ▲              │
  └─────────┴───────────┘                         └──────────────┘ (re-evaluation)
```
- **Save Validation (`validate_for_save`):** Requires a non-empty `title`, `core_idea`, a future `deadline`, at least one rubric criterion, and exact equality between `sum(criterion.max_marks)` and `assignment.max_marks`.

### Submission Lifecycle
```text
SUBMITTED ──► EVALUATING ──► AI_EVALUATED ──► FACULTY_REVIEWED ──► RELEASED
                  │    ▲           │                  │
                  │    │           ▼                  │
                  ├──► EVAL_FAILED │                  │
                  │                │                  │
                  └──► NEEDS_MANUAL┴──────────────────┘ (re-evaluate -> EVALUATING)
```

### Late Penalty Calculation
Implemented as pure functions in [`backend/app/services/penalty.py`](backend/app/services/penalty.py):
- `hours_late = max(0, (submitted_at - deadline) / 3600)`
- `days_late = ceil(hours_late / 24)` (any fraction of a day counts as a full day)
- `penalty_percent = min(late_penalty_cap, late_penalty_per_day * days_late)`
- `final_total = round_half_up(raw_total * (100 - penalty_percent) / 100, 2)`
- Submissions past `deadline + hard_cutoff_days` (when configured) are rejected.

### Group Submissions
When `assignment.is_group` is `true`, students form groups (`groups` + `group_members`). One submission is shared across all group members, generating one `Mark` row per member. Faculty can override an individual member's mark (`is_overridden = true`) without affecting the rest of the group.

---

## 6. AI Evaluation Pipeline & Safeguards

1. **Text Extraction (`app/evaluation/evaluator.py` & `extract/`):**
   - `.docx` → `extract_docx` (`python-docx`).
   - `.pdf` → `extract_pdf` (`pdfplumber`). If average extracted text is `< 100` characters per page (`PARTIAL`), it automatically triggers `extract_ocr` (`pdf2image` + `pytesseract`).
   - Quality is classified as `GOOD`, `PARTIAL`, or `FAILED`.
2. **Prompt Construction (`app/evaluation/prompts/`):**
   - Loads `written.txt` or `report.txt` system prompt.
   - Injects `title`, `core_idea`, JSON `rubric`, optional calibration `samples`, and wraps student text in `<student_submission>...</student_submission>`.
3. **Output Normalization & Hallucination Checks (`app/evaluation/normalizer.py`):**
   - Ensures every rubric criterion is present with a non-empty `reason`.
   - Clamps `awarded` to `[0, max_marks]` and rounds to the nearest `0.5`.
   - **Ignores** any total score produced by the LLM and sums normalized criterion scores in Python.
   - **Evidence Verification:** Checks whether the quoted `evidence` substring (whitespace-normalized) actually exists in the extracted student text. If not, the criterion is automatically `flagged = True`.
   - **Confidence Flagging:** Criteria with `confidence < 0.6` (`LOW_CONFIDENCE`) are flagged for faculty attention. Submissions with `overall_confidence < 0.5` (`MANUAL_OVERALL`) or `extraction_quality == "FAILED"` are routed to `NEEDS_MANUAL`.

---

## 7. Database Schema Overview

Defined in [`backend/app/db/models.py`](backend/app/db/models.py) and [`backend/schema.sql`](backend/schema.sql):

| Table | Purpose |
|---|---|
| `users` | Accounts (`ADMIN`, `FACULTY`, `STUDENT`), TCE email constraint, profile metadata, optional `password_hash`. |
| `subjects` | Course catalog (`code`, `name`, `department`). |
| `faculty_subjects` | Many-to-many mapping of faculty to subjects they teach. |
| `enrollments` | Many-to-many mapping of students to enrolled subjects. |
| `assignments` | Assignment config, `core_idea`, `max_marks`, `deadline`, `status`, late-penalty settings, `rubric_version`. |
| `rubric_criteria` | Ordered criteria (`position`, `name`, `max_marks`, `levels_json`) linked to an assignment. |
| `sample_documents` | Faculty-uploaded calibration files (`REFERENCE_ANSWER`, `GOOD_SAMPLE`, `POOR_SAMPLE`) and extracted text. |
| `groups` / `group_members` | Student teams per group assignment (unique constraint prevents a student joining multiple groups in one assignment). |
| `submissions` | Student/group attempts (`attempt_no`, `is_latest` partial unique indexes, `file_path`, `extracted_text`, `is_late`, `hours_late`). |
| `evaluations` | Evaluation runs (`rubric_version`, `provider`, `model`, `status`, `raw_output_json`, `overall_confidence`). |
| `criterion_scores` | Per-criterion `ai_marks`, `final_marks`, `reason`, `evidence`, `confidence`, `flagged`, `edited_by`. |
| `marks` | Per-student `raw_total`, `penalty_percent`, `final_total`, `remarks`, `released_at`, `is_overridden`. |
| `audit_log` | Append-only log (`actor_id`, `action`, `entity`, `entity_id`, `before_json`, `after_json`, `at`). |
| `notifications` | User notifications for evaluation/release events. |
| `google_tokens` / `gform_unmatched` | OAuth token storage and unresolved Google Form respondent email queue. |

---

## 8. API Surface (`/api/v1`)

All endpoints are mounted under `/api/v1` in [`backend/app/main.py`](backend/app/main.py) and return standardized error payloads (`{"error": {"code": "...", "message": "..."}}`) with `X-Request-Id` headers.

- **Health:** `GET /health`
- **Auth & Profile:** `POST /auth/google`, `POST /auth/login`, `POST /auth/logout`, `GET /me`, `PATCH /me`
- **Admin (`/admin`):**
  - Users: `GET /users`, `POST /users`, `PATCH /users/{user_id}`, `POST /users/bulk` (CSV upload)
  - Subjects & Mappings: `GET /subjects`, `POST /subjects`, `PUT /subjects/{subject_id}/faculty`, `PUT /subjects/{subject_id}/students`
  - Audit: `GET /audit-log`
- **Faculty Assignments (`/assignments`):**
  - `POST ""`, `GET ""`, `GET /{assignment_id}`, `PUT /{assignment_id}`, `DELETE /{assignment_id}`
  - `PUT /{assignment_id}/rubric`, `POST /{assignment_id}/samples`, `DELETE /{assignment_id}/samples/{sample_id}`
  - `POST /{assignment_id}/save`, `POST /{assignment_id}/publish`, `POST /{assignment_id}/gform/link`
- **Faculty Review & Release:**
  - `GET /assignments/{assignment_id}/submissions`, `GET /submissions/{submission_id}`, `GET /submissions/{submission_id}/file`
  - `PATCH /criterion-scores/{score_id}`, `PATCH /submissions/{submission_id}/marks`
  - `POST /submissions/{submission_id}/approve`, `POST /submissions/{submission_id}/re-evaluate`, `POST /assignments/{assignment_id}/approve-unflagged`
  - `GET /assignments/{assignment_id}/release-summary`, `POST /assignments/{assignment_id}/release`
  - `POST /internal/assignments/{assignment_id}/start-evaluation`
- **Student Submissions, Groups & Results:**
  - `GET /me/subjects`, `GET /subjects/{subject_id}/assignments`, `GET /assignments/{assignment_id}/student-view`
  - `POST /assignments/{assignment_id}/submissions`, `GET /assignments/{assignment_id}/my-submissions`
  - `POST /assignments/{assignment_id}/groups`, `POST /groups/{group_id}/members`, `DELETE /groups/{group_id}/members/{student_id}`
  - `GET /me/assignments/{assignment_id}/result`

---

## 9. Repository Structure

```text
AI Assessment Tool/
├── GEMINI.md                     # Project rules & invariants for AI coding agents
├── Docs/                         # PRD, Data Model, State Machines, API & UI specs
├── backend/
│   ├── docker-compose.yml        # PostgreSQL 16 + Redis 7 containers
│   ├── requirements.txt          # Python dependencies
│   ├── alembic/                  # Database migrations
│   ├── schema.sql                # Base PostgreSQL DDL
│   ├── app/
│   │   ├── main.py               # FastAPI app, CORS, session & error middleware
│   │   ├── config.py             # Pydantic Settings (.env)
│   │   ├── security.py           # Session & domain/role auth guards
│   │   ├── seed.py               # Idempotent local pilot seed script
│   │   ├── api/                  # Thin HTTP routers
│   │   ├── db/                   # SQLAlchemy models & session factory
│   │   ├── evaluation/           # Prompt builder, extractors (PDF/DOCX/OCR), Gemini provider, normalizer
│   │   ├── schemas/              # Pydantic v2 request/response schemas
│   │   ├── services/             # Business logic (state, penalty, marks, audit, permissions, scheduler)
│   │   ├── storage/              # LocalStorage implementation behind Storage protocol
│   │   └── workers/              # Celery app, beat schedule, and evaluation tasks
│   └── tests/                    # Pytest suite (state, penalty, release rule, normalizer, etc.)
└── frontend/
    ├── package.json              # Next.js 15, React 19, TanStack Query, Zod, Tailwind
    ├── api.ts                    # Centralized fetch client (credentials: 'include')
    ├── tailwind.config.ts        # TCE design tokens
    ├── app/                      # App Router pages (/login, /admin, /faculty, /student)
    ├── components/               # Reusable UI, landing, layout, faculty, and student components
    └── lib/                      # Types, Zod schemas, React Query hooks, utilities
```

---

## 10. Local Setup & Running the Project

### Prerequisites
- **Docker & Docker Compose** (for PostgreSQL 16 and Redis 7)
- **Python 3.11+**
- **Node.js 18+ & npm**
- **Tesseract OCR** & **Poppler** (required on PATH for `pytesseract` and `pdf2image` scanned-PDF fallback)

### 1. Start Infrastructure (PostgreSQL & Redis)
```bash
docker compose -f backend/docker-compose.yml up -d db redis
```

### 2. Configure Backend Environment
Create `backend/.env` from [`backend/.env.example`](backend/.env.example):
```env
DATABASE_URL=postgresql+psycopg://tce:tce_local_password@localhost:5432/tce_assignments
REDIS_URL=redis://localhost:6379/0
GOOGLE_CLIENT_ID=your-google-oauth-client-id
GOOGLE_CLIENT_SECRET=your-google-oauth-client-secret
ALLOWED_EMAIL_DOMAIN=tce.edu
AI_PROVIDER=gemini
AI_API_KEY=your-gemini-api-key
AI_MODEL=gemini-2.5-flash
STORAGE_ROOT=./storage_data
SESSION_SECRET=replace-with-a-random-secret
MAX_UPLOAD_MB=20
FRONTEND_ORIGIN=http://localhost:3000
```

### 3. Run Migrations, Seed Data & Start Backend Services
From `backend/`:
```bash
# Install dependencies (inside a virtual environment)
pip install -r requirements.txt

# Apply database migrations
alembic upgrade head

# Load sample users, subjects, and assignments
python -m app.seed

# Terminal 1: Start FastAPI server
uvicorn app.main:app --reload

# Terminal 2: Start Celery worker
celery -A app.workers.celery_app worker --loglevel=info

# Terminal 3: Start Celery beat scheduler (checks deadlines every 60s)
celery -A app.workers.celery_app beat --loglevel=info
```

#### Default Seeded Login Credentials
Running `alembic upgrade head` automatically seeds the core Admin, Faculty, and Student login accounts (and `python -m app.seed` adds extra demo faculty/students, subjects, enrollments, and a sample assignment). All seeded accounts share the default password `testuser` (configurable via `SEED_DEFAULT_PASSWORD` when running `app.seed`):

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@tce.edu` | `testuser` |
| **Faculty** | `faculty@tce.edu` | `testuser` |
| **Student** | `student@student.tce.edu` | `testuser` |

### 4. Start Frontend
From `frontend/`:
```bash
npm install
npm run dev
```
The frontend runs at `http://localhost:3000` and communicates with the backend at `http://localhost:8000/api/v1` (override via `NEXT_PUBLIC_API_URL`).

### 5. Run Backend Tests
From `backend/`:
```bash
pytest
```
