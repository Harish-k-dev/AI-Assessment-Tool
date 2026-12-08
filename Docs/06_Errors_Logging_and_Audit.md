# Errors, Logging and Audit

## 1. Error response shape

```json
{ "error": { "code": "SUBMISSIONS_CLOSED", "message": "Submissions for this assignment are closed." } }
```

Messages are written for people. They say what happened and, where possible, what to do.

## 2. Error codes

| HTTP | Code | When |
|---|---|---|
| 400 | VALIDATION | Body or parameters invalid. Includes `fields` with per-field messages |
| 400 | SAVE_CHECKS_FAILED | Assignment fails save validation. Includes `problems` list |
| 401 | UNAUTHENTICATED | No valid session |
| 403 | NOT_ALLOWED | Sign-in rejected |
| 403 | FORBIDDEN | Role or ownership check failed |
| 403 | NOT_RELEASED | Student asks for a result before release |
| 404 | NOT_FOUND | Missing, or hidden from this user |
| 409 | INVALID_TRANSITION | State change not allowed |
| 409 | SUBMISSIONS_CLOSED | Past the deadline plus cutoff |
| 409 | GROUP_REQUIRED | Group assignment without a group |
| 409 | GROUP_RULE | Group size or membership rule broken |
| 409 | RUBRIC_IN_USE | Removing a criterion that has scores |
| 413 | FILE_TOO_LARGE | Over the size limit |
| 415 | FILE_TYPE | Wrong file type or content |
| 422 | UNREADABLE_FILE | File could not be read |
| 429 | RATE_LIMITED | Too many requests |
| 502 | PROVIDER_ERROR | AI provider unavailable (internal tasks only) |
| 500 | INTERNAL | Unexpected error; message is generic and carries the request id |

## 3. Implementation

- Domain exceptions (`InvalidTransition`, `SubmissionsClosed`, `GroupRule`, and so on) are raised in services.
- One exception handler per class maps it to the status and code above.
- Unexpected exceptions are logged with a stack trace and return `INTERNAL` with the `X-Request-Id`.
- Validation errors from Pydantic are reshaped into `VALIDATION` with `fields`.

## 4. Logging

- JSON logs to standard output: time, level, request id, user id, route, status, duration.
- INFO for requests and task outcomes. WARNING for retries and rejected uploads. ERROR for failures.
- Never log document text, prompts, model output text, tokens, or session cookies.
- Worker logs include the submission id and the attempt number.

## 5. Audit log

Written inside the same transaction as the change.

| Action | Entity | Recorded |
|---|---|---|
| `user.create`, `user.update`, `user.deactivate` | users | before, after |
| `subject.create`, `subject.map` | subjects | before, after |
| `assignment.create`, `assignment.update`, `assignment.publish` | assignments | before, after |
| `rubric.replace` | assignments | old and new criteria |
| `criterion_score.edit` | criterion_scores | old and new `final_marks`, reason |
| `marks.override` | marks | old and new total, reason |
| `submission.approve`, `submission.re_evaluate` | submissions | status before and after |
| `assignment.release` | assignments | counts released |
| `google.connect` | users | scopes, no token |

Audit rows are append-only: no update or delete endpoints. The admin audit screen reads them with filters.

## 6. Health and monitoring (pilot)

- `GET /health` returns `{ "status": "ok" }` after a trivial database query.
- `GET /internal/evaluations/stats` (admin) shows evaluation counts, failure reasons and average duration.
- During evaluation week, check the worker log and the stats endpoint each morning.
