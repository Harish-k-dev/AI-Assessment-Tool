# API Specification

Base path: `/api/v1`. Format: JSON unless stated. Auth: session cookie or bearer token issued after Google sign-in. Every endpoint enforces role and ownership on the server.

## 1. Conventions

- Timestamps are ISO 8601 in UTC.
- Errors: `{ "error": { "code": "STRING", "message": "Human readable" } }`.
- Common codes: 400 validation, 401 not signed in, 403 forbidden, 404 not found, 409 state conflict, 413 file too large, 422 unreadable file.
- Lists accept `?page=1&page_size=25`.

## 2. Auth

| Method | Path | Role | Description |
|---|---|---|---|
| POST | /auth/google | Public | Exchange Google ID token. Reject if the email does not match role domain (`@tce.edu` for faculty/admin, `@student.tce.edu` for student) or is not in `users`. Returns session. |
| POST | /auth/login | Public | Sign in with `@tce.edu` (faculty/admin) or `@student.tce.edu` (student) email and password. Returns session. |
| POST | /auth/logout | Any | End session |
| GET | /me | Any | Current user and profile |
| PATCH | /me | Any | Update own profile fields (`name`, `register_no`, `roll_no`, `date_of_birth`, `semester`, `department`, `section`, `phone`, `designation`). Writes `audit_log`. |

## 3. Admin

| Method | Path | Description |
|---|---|---|
| GET/POST | /admin/users | List, create user |
| PATCH | /admin/users/{id} | Edit or deactivate |
| POST | /admin/users/bulk | Upload CSV (columns: email, name, role, register_no) |
| GET/POST | /admin/subjects | List, create |
| PUT | /admin/subjects/{id}/faculty | Set faculty list |
| PUT | /admin/subjects/{id}/students | Set student list |
| GET | /admin/audit-log | Filter by actor, entity, date |

## 4. Faculty: assignments

| Method | Path | Description | Rule |
|---|---|---|---|
| POST | /assignments | Create in DRAFT | Faculty must teach the subject |
| GET | /assignments?subject_id=&status= | List own assignments | |
| GET | /assignments/{id} | Detail with rubric and samples | |
| PUT | /assignments/{id} | Update fields | Allowed in any state before MARKS_RELEASED |
| DELETE | /assignments/{id} | Delete assignment and dependent records | Faculty must teach the subject; writes audit log |
| PUT | /assignments/{id}/rubric | Replace criteria list | Increments `rubric_version` |
| POST | /assignments/{id}/samples | Upload sample (multipart: kind, file) | |
| DELETE | /assignments/{id}/samples/{sid} | Remove sample | |
| POST | /assignments/{id}/save | DRAFT to SAVED | 400 with list of failed checks |
| POST | /assignments/{id}/publish | SAVED to PUBLISHED | 409 if not SAVED |
| POST | /assignments/{id}/gform/link | Attach Google Form (body: form_url) | Type GFORM only |

Example create request:

```json
{
  "subject_id": "uuid",
  "type": "WRITTEN",
  "title": "Case study: Sorting algorithms",
  "instructions": "Compare two sorting algorithms...",
  "core_idea": "A good answer explains time complexity and trade-offs...",
  "max_marks": 25,
  "deadline": "2026-12-20T11:30:00Z",
  "is_group": false,
  "late_penalty_per_day": 5,
  "late_penalty_cap": 30,
  "hard_cutoff_days": 3
}
```

## 5. Faculty: evaluation and release

| Method | Path | Description |
|---|---|---|
| GET | /assignments/{id}/submissions | List latest attempts with AI total, flags, status |
| GET | /submissions/{id} | Detail: file URL, extracted text, evaluation, criterion scores |
| PATCH | /criterion-scores/{id} | Body: `final_marks`, optional `reason`. Writes audit log. |
| PATCH | /submissions/{id}/marks | Body: `remarks`, optional per-member overrides |
| POST | /submissions/{id}/approve | Mark FACULTY_REVIEWED |
| POST | /submissions/{id}/re-evaluate | Queue a new evaluation |
| POST | /assignments/{id}/approve-unflagged | Bulk approve |
| GET | /assignments/{id}/release-summary | Counts: total, reviewed, unreviewed, flagged |
| POST | /assignments/{id}/release | Set `released_at` on all marks. Returns counts. |

## 6. Student

| Method | Path | Description | Rule |
|---|---|---|---|
| GET | /me/subjects | Enrolled subjects | |
| GET | /subjects/{id}/assignments | Published and later assignments | Never DRAFT or SAVED |
| GET | /assignments/{id}/student-view | Instructions, deadline, own attempts, penalty preview | |
| POST | /assignments/{id}/submissions | Multipart file upload | Types: PDF, DOCX. Max 20 MB. Sets `is_late` and `hours_late`. |
| GET | /assignments/{id}/my-submissions | Attempt history | |
| POST | /assignments/{id}/groups | Create group | Group assignments only |
| POST | /groups/{id}/members | Add member by email (`@student.tce.edu`) | Member must be enrolled and not in another group for this assignment |
| DELETE | /groups/{id}/members/{student_id} | Leave or remove | Before the deadline only |
| GET | /me/assignments/{id}/result | Total, criterion marks, penalty row, reasons | **403 until `released_at` is set** |

Result response shape:

```json
{
  "total": 19.0,
  "max": 25,
  "late_penalty": { "percent": 5, "reason": "Submitted 16 hours late" },
  "criteria": [
    { "name": "Analysis depth", "awarded": 6, "max": 10,
      "reason": "Identifies the problem but does not compare alternatives." }
  ],
  "remarks": "Good effort."
}
```

Never include `ai_marks`, `confidence`, `flagged` or any AI wording unless the assignment has `show_ai_label = true`.

## 7. System endpoints (internal)

| Method | Path | Description |
|---|---|---|
| POST | /internal/assignments/{id}/start-evaluation | Called by the scheduler |
| GET | /health | Liveness |

## 8. Permission matrix

| Resource | Admin | Faculty | Student |
|---|---|---|---|
| Users, subjects, mappings | Full | Read own subjects | None |
| Assignments | Read | Own subjects: full | Published only, read |
| Submissions | Read | Own subjects: read | Own or own group: create, read |
| Criterion scores | Read | Own subjects: edit | None |
| Marks | Read | Own subjects: edit, release | Own, after release |
| Audit log | Read | None | None |

## 9. File rules

- Accepted: `.pdf`, `.docx` (student), `.pdf`, `.docx`, `.txt` (samples).
- Maximum size: 20 MB.
- Store under `storage/{assignment_id}/{submission_id}/{attempt}.{ext}`.
- Check MIME type and extension. Reject executables.
- Serve files only through authenticated endpoints.
