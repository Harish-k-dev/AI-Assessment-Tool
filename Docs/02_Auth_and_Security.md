# Authentication and Security

## 1. Sign-in flow

1. The frontend gets a Google ID token (Google Identity Services) and posts it to `POST /auth/google`.
2. The backend verifies it with `google.oauth2.id_token.verify_oauth2_token(token, requests.Request(), GOOGLE_CLIENT_ID)`. This checks signature, audience and expiry.
3. Then check, in this order:
   - `email_verified` is true.
   - `hd` claim equals `tce.edu` and the email ends with `@tce.edu` (`security.email_allowed`).
   - A row exists in `users` with that email and `is_active = true`.
4. On any failure return 403 `NOT_ALLOWED` with the message "This account can't use the platform." Do not reveal which check failed.
5. On success store `{ id, role, name, email }` in the signed session cookie and return the user.
6. First sign-in may fill `users.name` from the Google profile if it is empty. The role always comes from the database.

Sessions: signed cookie, 8 hours, `HttpOnly`, `SameSite=Lax`. Logout clears it.

## 2. Authorisation

Two layers on every endpoint:

1. **Role.** `Depends(require_role("FACULTY"))`.
2. **Ownership or membership.** Implemented in `services/permissions.py`.

| Helper | Rule |
|---|---|
| `teaches_subject(user, subject_id)` | Row in `faculty_subjects` |
| `enrolled_in(user, subject_id)` | Row in `enrollments` |
| `owns_submission(user, submission)` | Student is the submitter or a member of the submitting group |
| `can_view_assignment_as_student(user, assignment)` | Enrolled and status is PUBLISHED or later |

Rules that must have tests:
- A faculty member cannot read or edit another subject's assignments.
- A student cannot read another student's submission or file.
- A student cannot read any assignment in DRAFT or SAVED (return 404, not 403, so existence is not leaked).
- A student requesting a result before release gets 403 `NOT_RELEASED`.
- A student cannot reach any `/submissions/{id}`, `/criterion-scores/...` or release endpoint.

## 3. Student result visibility

The results service queries only `marks` where `released_at IS NOT NULL`, plus the `reason` text from `criterion_scores` for that submission. It returns `final_marks`, never `ai_marks`, `confidence` or `flagged`. Include `show_ai_label` in the response only so the frontend can decide whether to display AI wording.

## 4. File upload security

| Check | Rule |
|---|---|
| Extension | Student: `.pdf`, `.docx`. Samples: `.pdf`, `.docx`, `.txt` |
| Content type | Check magic bytes: PDF starts with `%PDF`, DOCX is a ZIP containing `word/document.xml` |
| Size | `MAX_UPLOAD_MB` (default 20); reject early using `Content-Length` and again while streaming |
| Name | Ignore the client's filename. Store under `{assignment_id}/{submission_id}/{attempt}.{ext}` |
| Path | `LocalStorage` rejects keys that resolve outside the storage root |
| Serving | Only through an authenticated endpoint that re-checks ownership |
| Parsing | Run extraction inside the worker with a timeout, never in the request |

## 5. Prompt injection defence

- Student text appears only inside `<student_submission>` tags, with the system prompt telling the model to treat it as data.
- The normalizer ignores model totals and clamps marks, so a model fooled into awarding extra marks cannot exceed the rubric maximum.
- Evidence must be found in the source text, or the criterion is flagged.
- Faculty review is the final safeguard. Documents containing phrases such as "ignore previous instructions" are flagged for review (simple pattern check in the worker).

## 6. Other protections

| Area | Rule |
|---|---|
| SQL | SQLAlchemy parameters only. No string-built SQL |
| CORS | Only `FRONTEND_ORIGIN`, credentials allowed |
| CSRF | `SameSite=Lax` cookie, JSON bodies only for state-changing calls except uploads, which require a custom header `X-Requested-With: tce` |
| Rate limiting | Simple per-user limit on upload and sign-in endpoints (for example 30 per minute) |
| Secrets | Environment variables only. `.env` is git-ignored |
| Logs | No document text, no tokens. Log ids and status |
| Google refresh tokens | Encrypt at rest with a key derived from `SESSION_SECRET` (Fernet) |
| Dependencies | Pin versions in `requirements.txt` |
| Admin | At least one admin created by `python -m app.seed --admin you@tce.edu` |

## 7. Privacy basics for the pilot

- Student documents are sent to the AI provider only for evaluation. Check the provider's data terms before using real student work, and prefer synthetic or consented samples during calibration.
- Keep submissions and marks on the local machine. Define a retention period before any move beyond local.
- The audit log records who changed what, never the document text.
