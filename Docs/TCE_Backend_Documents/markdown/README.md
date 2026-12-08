# Backend Document Pack

**Thiagarajar College of Engineering**  |  AI-assisted Assignment Evaluation Platform  |  Backend, Version 1.0

## Contents

| File | Document | Purpose |
|---|---|---|
| 00_BACKEND_AGENT_RULES | Backend Agent Rules | Rules the AI coding tool follows on every backend task |
| 01_Backend_Architecture_and_Setup | Architecture and Setup | Processes, project layout, middleware, first-time setup |
| 02_Auth_and_Security | Auth and Security | Google sign-in checks, authorisation, uploads, injection defence |
| 03_Business_Logic_Services | Business Logic Services | Step-by-step rules for assignments, submissions, groups, marks, release, scheduler |
| 04_Evaluation_Engine_Implementation | Evaluation Engine | Worker task, extraction, prompts, retries, rate limits, calibration |
| 05_Google_Forms_Integration | Google Forms Integration | OAuth, linking, import, matching, scoring |
| 06_Errors_Logging_and_Audit | Errors, Logging and Audit | Error codes, logs, audit actions |
| 07_Testing_and_Seed_Data | Testing and Seed Data | Provided tests, tests to write, seed data, quality gates |
| 08_Backend_Task_Plan | Backend Task Plan | 33 tasks by week with done checks |

## Code files (in the code folder)

| File | Status | Use |
|---|---|---|
| schema.sql | Syntax checked | Enums and all 15 tables |
| schema_additions.sql | Syntax checked | Override flag, idempotency index, Google tables |
| app/services/penalty.py | Tested | Late penalty and cutoff rules |
| app/services/state.py | Tested | State transitions and save validation |
| app/evaluation/normalizer.py | Tested | Validates model output, computes totals, sets flags |
| app/evaluation/extract/pdf.py | Tested (classify) | PDF text and scan detection |
| app/evaluation/providers/ | Gemini not run | Provider interface, fake provider, Gemini provider |
| app/storage/base.py | Tested | Local file storage with path protection |
| app/config.py, app/security.py | Not run | Settings, email check, role dependencies |
| tests/ | 25 passing | Unit tests for the logic above |
| docker-compose.yml, .env.example, requirements.txt | Not run | Local services and configuration |

## Reading order

1. Architecture and Setup, then Auth and Security.
2. Business Logic Services, then Evaluation Engine.
3. Google Forms Integration.
4. Errors, Testing and Seed Data, then the Task Plan.
5. Put the Agent Rules in the repo root and copy the code folder into `backend/`.

## Changes to earlier documents

- Data Model: add `marks.is_overridden`, `google_tokens`, `gform_unmatched` and the two extra indexes (see schema_additions.sql).
- API Specification: add the Google integration endpoints and `POST /assignments/{id}/gform/import` (see the Google Forms document).
- The earlier SQL block had no `CREATE TYPE` statements; schema.sql adds them.