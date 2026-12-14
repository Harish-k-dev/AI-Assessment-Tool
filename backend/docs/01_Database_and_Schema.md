# 01. Database & Schema

## Engine & Session Management (`app/db/session.py`)

- **`engine`**: Created via `create_engine(settings.database_url, pool_pre_ping=True, future=True)`. `pool_pre_ping=True` validates connections before checkout to prevent stale-connection errors.
- **`SessionLocal`**: `sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)`.
- **`get_db()` (`app/deps.py`)**: FastAPI request-scoped dependency. Yields a `Session`, calls `db.commit()` on clean return, `db.rollback()` on any exception, and `db.close()` in `finally`.

---

## PostgreSQL Enums (`schema.sql` & `app/db/models.py`)

| Enum Name | Values |
| :--- | :--- |
| `user_role` | `ADMIN`, `FACULTY`, `STUDENT` |
| `assignment_type` | `WRITTEN`, `REPORT`, `GFORM`, `CODING` |
| `assignment_status` | `DRAFT`, `SAVED`, `PUBLISHED`, `CLOSED`, `EVALUATING`, `EVALUATED`, `MARKS_RELEASED` |
| `submission_status` | `SUBMITTED`, `EVALUATING`, `AI_EVALUATED`, `FACULTY_REVIEWED`, `RELEASED`, `EVAL_FAILED`, `NEEDS_MANUAL` |
| `sample_kind` | `REFERENCE_ANSWER`, `GOOD_SAMPLE`, `POOR_SAMPLE` |
| `eval_status` | `QUEUED`, `RUNNING`, `DONE`, `FAILED` |

---

## Tables & Constraints

### Identity & Academic Structure
- **`users`**: `id (uuid PK)`, `email (text UNIQUE, CHECK email LIKE '%@tce.edu')`, `name`, `role (user_role)`, `register_no`, `password_hash` (added via Alembic `1ef3a39e785c`), `is_active (bool DEFAULT true)`, `created_at`, `updated_at`.
- **`subjects`**: `id (uuid PK)`, `code (text UNIQUE)`, `name`, `department`, timestamps.
- **`faculty_subjects`**: Composite PK `(faculty_id, subject_id)` referencing `users(id)` and `subjects(id)`.
- **`enrollments`**: Composite PK `(student_id, subject_id)` referencing `users(id)` and `subjects(id)`.

### Assignments & Rubrics
- **`assignments`**: `id (uuid PK)`, `subject_id -> subjects(id)`, `created_by -> users(id)`, `type (assignment_type)`, `title`, `instructions`, `core_idea`, `max_marks numeric(6,2)`, `deadline timestamptz`, `status (assignment_status DEFAULT 'DRAFT')`, `is_group (bool)`, `max_group_size (int)`, `late_penalty_per_day numeric(5,2) DEFAULT 0`, `late_penalty_cap numeric(5,2) DEFAULT 100`, `hard_cutoff_days (int)`, `show_ai_label (bool DEFAULT false)`, `rubric_version (int DEFAULT 1)`, `config_json (jsonb DEFAULT '{}')`, timestamps.
- **`rubric_criteria`**: `id (uuid PK)`, `assignment_id -> assignments(id) ON DELETE CASCADE`, `position (int)`, `name`, `description`, `max_marks numeric(6,2)`, `levels_json (jsonb DEFAULT '[]')`, timestamps.
- **`sample_documents`**: `id (uuid PK)`, `assignment_id -> assignments(id) ON DELETE CASCADE`, `kind (sample_kind)`, `file_path`, `extracted_text`, timestamps.

### Groups & Submissions
- **`groups`**: `id (uuid PK)`, `assignment_id -> assignments(id)`, `name`, `created_by -> users(id)`, timestamps.
- **`group_members`**: Composite PK `(group_id, student_id)`, `assignment_id -> assignments(id)`, `UNIQUE (assignment_id, student_id)` (a student can belong to at most one group per assignment).
- **`submissions`**: `id (uuid PK)`, `assignment_id -> assignments(id)`, `student_id -> users(id)`, `group_id -> groups(id)`, `attempt_no (int)`, `is_latest (bool DEFAULT true)`, `status (submission_status DEFAULT 'SUBMITTED')`, `submitted_at`, `is_late`, `hours_late numeric(8,2)`, `file_path`, `extracted_text`, `extraction_quality`, `gform_response_id`, `CHECK (student_id IS NOT NULL OR group_id IS NOT NULL)`.
  - Partial unique indexes:
    - `one_latest_per_student`: `ON submissions (assignment_id, student_id) WHERE is_latest AND student_id IS NOT NULL`
    - `one_latest_per_group`: `ON submissions (assignment_id, group_id) WHERE is_latest AND group_id IS NOT NULL`
    - `one_submission_per_gform_response`: `ON submissions (assignment_id, gform_response_id) WHERE gform_response_id IS NOT NULL`

### Evaluation, Marks & Audit
- **`evaluations`**: `id (uuid PK)`, `submission_id -> submissions(id)`, `rubric_version (int)`, `provider`, `model`, `status (eval_status DEFAULT 'QUEUED')`, `total_ai_marks numeric(6,2)`, `overall_confidence numeric(3,2)`, `raw_output_json (jsonb)`, `error`, `started_at`, `finished_at`.
  - Partial unique index `one_active_eval`: `ON evaluations (submission_id, rubric_version) WHERE status IN ('QUEUED', 'RUNNING', 'DONE')` — guarantees idempotent queueing.
- **`criterion_scores`**: `id (uuid PK)`, `evaluation_id -> evaluations(id) ON DELETE CASCADE`, `criterion_id -> rubric_criteria(id)`, `ai_marks numeric(6,2)` *(immutable)*, `final_marks numeric(6,2)` *(faculty-editable)*, `reason`, `evidence`, `confidence numeric(3,2)`, `flagged (bool DEFAULT false)`, `edited_by -> users(id)`.
- **`marks`**: `id (uuid PK)`, `submission_id -> submissions(id)`, `student_id -> users(id)`, `raw_total numeric(6,2)`, `penalty_percent numeric(5,2)`, `final_total numeric(6,2)`, `remarks`, `released_at timestamptz`, `is_overridden (bool DEFAULT false)`, `UNIQUE (submission_id, student_id)`.
- **`notifications`**: `id (uuid PK)`, `user_id -> users(id)`, `kind`, `message`, `link`, `read_at`.
- **`audit_log`**: `id (bigserial PK)`, `actor_id -> users(id)`, `action`, `entity`, `entity_id (uuid)`, `before_json (jsonb)`, `after_json (jsonb)`, `at timestamptz DEFAULT now()`.
- **`google_tokens`** & **`gform_unmatched`** (`schema_additions.sql`): Support Google Forms OAuth refresh tokens and unmatched form respondent resolution.

---

## Migrations (`alembic/`)

- `alembic.ini` & `alembic/env.py`: Configured to read `Base.metadata` from `app.db.models` and `DATABASE_URL` from `app.config.get_settings()`.
- `alembic/versions/1ef3a39e785c_add_password_hash_to_users.py`: Adds `password_hash` (`Text`, nullable) to `users`.
