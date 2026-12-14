# 04. Services, State Machines & Evaluation Pipeline

## State Machines (`app/services/state.py`)

Every status change must pass through `transition(kind, current, target)`, which raises `InvalidTransition` if the edge is not in the transition table:

- **Assignment**:
  - `DRAFT -> SAVED` (requires `validate_for_save`: non-empty title, core_idea, future deadline, at least 1 criterion, sum of criteria `max_marks == assignment.max_marks`)
  - `SAVED -> DRAFT | PUBLISHED`
  - `PUBLISHED -> CLOSED | DRAFT`
  - `CLOSED -> EVALUATING`
  - `EVALUATING -> EVALUATED`
  - `EVALUATED -> EVALUATING | MARKS_RELEASED`
  - `MARKS_RELEASED -> (terminal)`
- **Submission**:
  - `SUBMITTED -> EVALUATING`
  - `EVALUATING -> AI_EVALUATED | EVAL_FAILED | NEEDS_MANUAL`
  - `EVAL_FAILED -> EVALUATING`
  - `AI_EVALUATED -> FACULTY_REVIEWED | EVALUATING`
  - `NEEDS_MANUAL -> FACULTY_REVIEWED | EVALUATING`
  - `FACULTY_REVIEWED -> RELEASED | EVALUATING`
  - `RELEASED -> (terminal)`

---

## Late Penalty & Mark Computation (`app/services/penalty.py`, `app/services/marks.py`)

All math is executed in Python using `Decimal` (the LLM's total is always ignored):
1. `hours_late(submitted_at, deadline)`: `max(0.0, (submitted_at - deadline).total_seconds() / 3600)`
2. `days_late(hours)`: `math.ceil(hours / 24)` if `hours > 0` else `0`
3. `penalty_percent(hours, per_day, cap)`: `min(cap, per_day * days_late(hours))`
4. `apply_penalty(raw_total, percent)`: `(raw_total * (100 - percent) / 100).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)`
5. `compute_and_upsert_marks(db, sub, assignment, evaluation)`: Sums `CriterionScore.final_marks`, applies late penalty, and upserts `Mark` rows for the student (or all `GroupMember`s). Skips rows where `mark.is_overridden` is `True`.

---

## Evaluation Pipeline (`app/evaluation/`)

1. **Text Extraction (`app/evaluation/extract/`)**:
   - `pdf.py`: Extracts text from PDFs.
   - `docx.py`: Extracts text from `.docx` files.
   - `ocr.py`: OCR fallback for scanned/image submissions.
2. **Prompting & Providers (`app/evaluation/prompts/`, `app/evaluation/providers/`)**:
   - Templates: `written.txt`, `report.txt`.
   - `evaluator.py` wraps student text in `<student_submission>` tags and injects rubric criteria + sample documents.
   - `LLMProvider` protocol (`base.py`) implemented by `GeminiProvider` (`gemini.py`) and `FakeProvider` (deterministic test double).
3. **Normalization (`app/evaluation/normalizer.py`)**:
   - Validates and clamps per-criterion scores to `[0, criterion.max_marks]`, flags low-confidence or malformed outputs, and computes `overall_confidence`.

---

## Storage (`app/storage/base.py`)

- `LocalStorage(root)` implements `save(key, data)` (1 MB chunked write) and `open_path(key)`.
- `_safe(key)` prevents path traversal outside `STORAGE_ROOT`.

---

## Background Workers (`app/workers/celery_app.py`, `app/workers/tasks.py`)

- **Broker / Backend**: Redis (`REDIS_URL`).
- **Beat Schedule**: `check-deadlines-every-60s` runs `app.workers.tasks.check_deadlines` every 60 seconds.
- **Workflow**:
  1. `check_deadlines` calls `find_due_assignments(db)` for `PUBLISHED` assignments past `deadline`.
  2. `start_assignment_evaluation(db, assignment_id)` transitions `PUBLISHED -> CLOSED -> EVALUATING` and idempotently creates `QUEUED` `Evaluation` rows via `queue_submission_evaluation`.
  3. Worker task processes each `QUEUED` evaluation, writes `CriterionScore` rows, calls `compute_and_upsert_marks`, transitions the submission to `AI_EVALUATED` (or `EVAL_FAILED` / `NEEDS_MANUAL`), and calls `maybe_complete_assignment` to transition `EVALUATING -> EVALUATED` when all latest submissions finish.
