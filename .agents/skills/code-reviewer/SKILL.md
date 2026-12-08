---
name: code-reviewer
description: Cross-stack Python + TypeScript standards, contract sync, and security reviewer across /backend/ and /frontend/.
---

# Code Reviewer

Perform a thorough cross-stack review of Python backend and TypeScript frontend changes before considering work complete.

## Governed Project Files
- `/GEMINI.md`
- `/.agents/rules/backend.md`
- `/.agents/rules/frontend.md`
- `/backend/`
- `/frontend/`

## Review Dimensions
1. **Contract Sync**: Verify TypeScript types and API clients (`/frontend/api.ts`, `/frontend/status.ts`) match FastAPI/Pydantic schemas and `/docs/05_API_Specification.md`.
2. **Security**: Check for injection, missing auth/RBAC guards, unvalidated inputs, or exposed secrets.
3. **Code Quality**: Flag duplicated logic, overly complex functions, missing error handling, or deviations from `/GEMINI.md` and stack rules.
4. **Tests**: Confirm relevant `pytest` suites in `/backend/tests/` pass after final edits.
