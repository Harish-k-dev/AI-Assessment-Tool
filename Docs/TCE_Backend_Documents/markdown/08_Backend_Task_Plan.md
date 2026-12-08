# Backend Task Plan

Follows the one-month plan. Each task is one prompt-sized unit with a clear check. Tasks marked "provided" already have working code in the pack and only need wiring.

## Week 1: Foundations

| ID | Task | Done when |
|---|---|---|
| BE-01 | Project setup: virtualenv, `requirements.txt`, `docker-compose.yml`, `.env` | `docker compose up` works, config loads |
| BE-02 | Apply `schema.sql` and `schema_additions.sql`; write SQLAlchemy models; baseline Alembic migration | All 16 tables exist, models import |
| BE-03 | App factory, middleware, error handlers, health endpoint, request ids | `/health` and `/docs` work; errors use the standard shape |
| BE-04 | Google sign-in endpoint, session, `/me`, `/auth/logout`, `require_role`, dev-login for local | Non-TCE and unmapped accounts rejected; tests pass |
| BE-05 | Permission helpers and audit service | Helpers tested; audit row written on a sample change |
| BE-06 | Admin endpoints: users, CSV bulk upload, subjects, mappings, audit log | Admin can set up two subjects and 100 students |
| BE-07 | Wire `state.py`, `penalty.py` (provided) into services; confirm the 25 tests pass in CI | `pytest` green |
| BE-08 | Seed script | `python -m app.seed` produces the data listed in the Testing document |

## Week 2: Assignments and submissions

| ID | Task | Done when |
|---|---|---|
| BE-09 | Assignment create, get, list, update with ownership checks | Faculty see only their subjects |
| BE-10 | Rubric replace with versioning and `RUBRIC_IN_USE` rule | Version increments; tests pass |
| BE-11 | Sample document upload, extraction and storage (provided storage) | Samples saved with extracted text |
| BE-12 | Save and publish with `validate_for_save` and notifications | Invalid save returns the problems list |
| BE-13 | Student listing and `student-view` (published only, 404 otherwise) | Visibility tests pass |
| BE-14 | Student submit: file validation, attempts, late flags, cutoff | Resubmission and late tests pass |
| BE-15 | Groups: create, add, remove, rules | Group tests pass |
| BE-16 | File download endpoint with ownership checks | Another student's file is refused |

## Week 3: Evaluation, review, release

| ID | Task | Done when |
|---|---|---|
| BE-17 | Celery app, beat schedule, `check_deadlines` with conditional claim | Running twice queues one job per submission |
| BE-18 | PDF and DOCX extraction, OCR fallback, report structure facts | Scanned file gives PARTIAL or NEEDS_MANUAL as specified |
| BE-19 | Prompt files and prompt builder with tag escaping | Prompts match the Prompt Library |
| BE-20 | `WrittenEvaluator` and `ReportEvaluator` using the normalizer (provided) and `FakeProvider` | Full evaluation path works offline |
| BE-21 | Gemini provider wiring, retries, rate limit, `evaluate_submission` task | Real model scores a sample; failures end as EVAL_FAILED |
| BE-22 | Marks service: create, recalculate, group overrides | Totals and penalties match the spec example |
| BE-23 | Review endpoints: list, detail, edit score, marks, approve, approve-unflagged, re-evaluate | Edits keep `ai_marks`; audit rows written |
| BE-24 | Release summary and release; notifications | Student can read results only after release |
| BE-25 | Student result endpoint | Response contains no AI fields |

## Week 4: Google Form, calibration, hardening

| ID | Task | Done when |
|---|---|---|
| BE-26 | Google connect flow and encrypted token storage | Faculty can connect and see status |
| BE-27 | Form link, structure read, answer key config | Questions saved to `config_json` |
| BE-28 | `import_gform` with matching, unmatched queue, lateness | Import tests with recorded fixtures pass |
| BE-29 | `GFormEvaluator` | Objective and open scoring tested |
| BE-30 | Calibration harness and first calibration run | Report saved in `docs/calibration/` |
| BE-31 | Full permission and visibility test suite | All listed tests pass |
| BE-32 | End-to-end run with 100 seeded submissions with the frontend | No manual steps needed |
| BE-33 | Logging review, stats endpoint, documentation of run steps | Another team member can run it from the README |

## Dependencies on the frontend

| Backend delivers | Frontend needs it for |
|---|---|
| `/auth/google`, `/me` | Sign-in and role guard |
| Assignment CRUD, save, publish | Wizard |
| Student view and submit | S3 |
| Review endpoints | F5 |
| Release and result | F6, S5 |

Share the generated OpenAPI file (`/openapi.json`) with the frontend team at the end of weeks 1, 2 and 3.

## Suggested split for the backend team

| Person | Focus |
|---|---|
| Backend lead | Auth, permissions, state, marks and release |
| Backend 2 | Assignments, submissions, groups, files |
| AI and evaluation lead | Extraction, prompts, evaluators, provider, calibration |
| Integration | Google Forms, scheduler, Celery |
| QA | Test suites, seed data, calibration support |
