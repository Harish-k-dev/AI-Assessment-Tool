---
name: grill-me
description: Interactive edge-case and assumption stress-tester for /docs/04_State_Machines.md and /docs/07_Rubric_and_Evaluation_Spec.md. Use before implementing complex state transitions, rubric scoring, or evaluation workflows.
---

# Grill Me — Edge-Case & Assumption Stress-Tester

Stress-test requirements, state transitions, and scoring assumptions before writing code.

## Governed Project Files
- `/docs/04_State_Machines.md`
- `/docs/07_Rubric_and_Evaluation_Spec.md`
- `/docs/03_Data_Model.md`

## Workflow
1. Read the relevant state machine or rubric specification in `/docs/04_State_Machines.md` and `/docs/07_Rubric_and_Evaluation_Spec.md`.
2. Identify every implicit assumption, boundary condition, invalid transition, concurrency race, and partial-failure mode.
3. Ask targeted, high-signal questions to resolve ambiguities (e.g., idempotency on re-evaluation, tie-breaking, missing rubric criteria, timeout/retry states).
4. Document the resolved invariants before proceeding to implementation.
