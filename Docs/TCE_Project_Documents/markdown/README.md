# Project Document Pack

**Thiagarajar College of Engineering**  |  AI-assisted Assignment Evaluation Platform  |  Version 1.0 (local pilot)

## Contents

| File | Document | Purpose |
|---|---|---|
| 00_AGENT_RULES | Agent Rules | Instructions the AI coding tool reads every session |
| 01_PRD | Product Requirements | Scope, users, requirements, rules, risks |
| 02_User_Flows_and_Screens | User Flows and Screens | Journeys and screen list for each role |
| 03_Data_Model | Data Model | Tables, enums, SQL schema, design rules |
| 04_State_Machines | State Machines | Assignment and submission states, penalty rule, tests |
| 05_API_Specification | API Specification | Endpoints, permissions, file rules |
| 06_Tech_Stack_and_Architecture | Tech Stack and Architecture | Pinned stack, layout, conventions, local run |
| 07_Rubric_and_Evaluation_Spec | Rubric and Evaluation Spec | Rubric format, pipeline, output contract, calibration |
| 08_Prompt_Library | Prompt Library | Versioned prompts and injection defence |

## Reading order

1. PRD, then User Flows and Screens.
2. Data Model, State Machines, API Specification.
3. Tech Stack and Architecture.
4. Rubric and Evaluation Spec, then Prompt Library.
5. Agent Rules: copy into the repository root.

## Locked decisions

- Login: Google sign-in, `@tce.edu` only; admin enters users manually.
- Pilot: local run, 2 subjects, about 100 students, English.
- Types in v1: Written (PDF), Report (PDF or Word), Google Form. Coding is deferred.
- Late work accepted with a penalty. Unlimited resubmission before the deadline.
- No appeals. Rubric is never locked. Group assignments supported.
- Students do not see AI wording by default.

## Still open

- AI provider and data-handling approval
- Similarity checks
- Coding assignment evaluation
- Hosting beyond local