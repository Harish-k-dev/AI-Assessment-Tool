---
name: api-builder
description: FastAPI, OpenAPI 3.1, and auth patterns aligned with /docs/02_Auth_and_Security.md and /docs/05_API_Specification.md.
---

# API Builder

Build and modify FastAPI endpoints, Pydantic schemas, and authentication/authorization dependencies in strict alignment with the project specifications.

## Governed Project Files
- `/docs/02_Auth_and_Security.md`
- `/docs/05_API_Specification.md`
- `/docs/06_Errors_Logging_and_Audit.md`
- `/backend/app/`

## Standards
1. **Contract First**: Match route paths, HTTP methods, status codes, and request/response schemas in `/docs/05_API_Specification.md`.
2. **Auth & RBAC**: Enforce JWT/session validation and role checks per `/docs/02_Auth_and_Security.md` on every protected route.
3. **Error Envelope**: Return structured error responses matching `/docs/06_Errors_Logging_and_Audit.md` without leaking stack traces or secrets.
4. **OpenAPI 3.1**: Keep Pydantic models, descriptions, and response_model annotations accurate for clean OpenAPI generation.
