---
trigger: model_decision
description: "Apply whenever editing Python backend services, evaluation providers, SQL schemas, Google Forms integration, or pytest suites."
---
# Backend Agent Rules (for Antigravity and any AI coding tool)

Read this file, the Data Model, State Machines, API Specification and the documents in this pack before writing backend code.

## Stack

Python 3.11, FastAPI, SQLAlchemy 2, Alembic, PostgreSQL 16, Redis 7, Celery, pytest. Do not add other frameworks.

## Source of truth

1. `schema.sql` plus `schema_additions.sql` define the database. Do not change tables, columns or enums unless asked. If a change is needed, update the Data Model document first, then add an Alembic migration.
2. State changes happen only through `app/services/state.py`. Never assign a status string directly.
3. Late penalty and mark arithmetic happen only in `app/services/penalty.py` and the marks service. Never in routers, never by the model.
4. Model output is validated only through `app/evaluation/normalizer.py`.
5. Endpoints must match the API Specification. Do not invent endpoints.

## Hard rules

1. **No marks before release.** Student endpoints read from `marks` where `released_at IS NOT NULL`. A student route must never join `evaluations` or `criterion_scores` directly.
2. **Never overwrite `ai_marks`.** Faculty edits write `final_marks`.
3. **Every change to marks, status, rubric or users writes an `audit_log` row** in the same transaction.
4. **Check the role and the ownership on every endpoint** with `require_role` plus a subject-membership check. A valid role is not enough.
5. **Only `@tce.edu` accounts that exist in `users` and are active may sign in.** Verify the Google ID token on the server.
6. **Student text is untrusted.** It goes inside `<student_submission>` tags and is never used to build SQL, file paths or shell commands.
7. **Uploaded files** are validated by extension, content type and size, stored under server-generated keys, and never served from a public path.
8. **Routers stay thin.** Business rules live in `services/`. Routers parse input, call a service, return output.
9. **Use transactions.** One request, one transaction. Use `SELECT ... FOR UPDATE` or conditional `UPDATE ... WHERE status = ...` when claiming work.
10. **No secrets in code or logs.** Never log student document text or AI prompts at INFO level.
11. Coding assignment evaluation is out of scope. Do not build it. No appeals. No similarity checks.

## Working style

- Build one vertical slice at a time, following the Task Plan.
- Write the test first for state, penalty, marks, release and permission rules.
- Keep functions short. Type-hint everything. Use Pydantic models for every request and response.
- Ask before adding a dependency.
- Explain any deviation from the documents before making it.

## Definition of done for a task

1. Runs locally with the documented commands.
2. `pytest` passes, including new tests.
3. Behaviour matches the relevant document.
4. Permission and visibility rules have a test.
5. No unrelated files changed.

