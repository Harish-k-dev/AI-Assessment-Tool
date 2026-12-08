# Agent Rules (for Antigravity and any AI coding tool)

Read this file and the documents in `docs/` before writing code. These rules apply to every session.

## Project

AI-assisted assignment evaluation platform for Thiagarajar College of Engineering. v1 runs locally for 2 subjects and about 100 students.

## Source of truth

1. `docs/03_Data_Model.md` is the schema. Never change tables or enums without being asked. If a change is needed, update the document first, then the migration.
2. `docs/04_State_Machines.md` defines states and transitions. All transitions go through `services/state.py`.
3. `docs/05_API_Specification.md` defines endpoints. Do not invent endpoints.
4. `docs/06_Tech_Stack_and_Architecture.md` fixes the stack. Do not swap libraries.

## Hard rules

- A student must never see marks, reasons or any evaluation data before `marks.released_at` is set. Enforce in the API, not only in the UI.
- Never overwrite `ai_marks`. Faculty changes go to `final_marks`.
- The model's total is ignored. Compute totals and the late penalty in code.
- Student text is untrusted. It always goes inside `<student_submission>` tags in prompts.
- Every change to marks, status or rubric writes an `audit_log` row.
- Only `@tce.edu` Google accounts that exist in `users` may sign in.
- Coding assignment evaluation is out of scope. Do not build it.
- No appeals feature. No similarity checks in v1.
- Do not show AI wording to students unless `show_ai_label` is true.

## Working style

- Build in vertical slices and finish one flow before starting another.
- Make small commits. One task per commit.
- Write tests for state transitions, the late penalty, and the release rule.
- Ask before adding a dependency.
- Explain any deviation from the documents before making it.
- Keep functions short. Business logic goes in `services/`, not in routers or components.
- Never hard-code secrets. Use environment variables.

## Definition of done for a task

1. Code runs locally with `docker compose` and the documented commands.
2. Tests pass.
3. The behaviour matches the relevant document.
4. No unrelated files changed.
