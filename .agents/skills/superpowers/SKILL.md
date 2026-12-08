---
name: superpowers
description: Plan -> TDD -> Debug -> Review workflow enforced against /docs/08_*_Task_Plan.md and /backend/tests/. Coordinates the installed obra/superpowers workflow skills.
---

# Superpowers Workflow

Enforces the disciplined **Plan -> TDD -> Debug -> Review** engineering loop for the TCE AI Assessment Tool.

## Governed Project Files
- `/docs/08_Backend_Task_Plan.md`
- `/docs/08_Frontend_Task_Plan.md`
- `/backend/tests/`

## Workflow
1. **Plan**: Use `writing-plans` against `/docs/08_Backend_Task_Plan.md` or `/docs/08_Frontend_Task_Plan.md`.
2. **TDD**: Use `test-driven-development` — write failing `pytest` tests in `/backend/tests/` before implementing features.
3. **Debug**: Use `systematic-debugging` when tests fail or unexpected behavior occurs.
4. **Review & Verify**: Use `requesting-code-review` and `verification-before-completion` before marking any task done.
