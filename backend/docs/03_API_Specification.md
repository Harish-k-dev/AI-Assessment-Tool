# 03. API Specification

All endpoints are mounted under `/api/v1` in `app/main.py`.

## Middleware & Error Envelope (`app/main.py`)

- **Request ID**: `request_id_middleware` assigns a UUIDv4 to `request.state.request_id` and returns it in `X-Request-Id`.
- **CORS**: Configured for `settings.frontend_origin` with `allow_credentials=True`.
- **Error Envelope**: All `HTTPException`, `RequestValidationError` (400), and unhandled `Exception` (500) responses return:
  ```json
  { "error": { "code": "...", "message": "..." } }
  ```

---

## Endpoints by Router

### Health (`app/api/health.py`)
| Method & Path | Auth | Description |
| :--- | :--- | :--- |
| `GET /health` | Public | Liveness check (`{"status": "ok"}`). |

### Auth (`app/api/auth.py`)
| Method & Path | Auth | Description |
| :--- | :--- | :--- |
| `POST /auth/google` | Public | Verify Google ID token, enforce `@tce.edu` & active user, set session cookie. |
| `POST /auth/login` | Public | Email + password login (`scrypt`), set session cookie. |
| `POST /auth/logout` | Public | Clear session cookie. |
| `GET /me` | Authenticated | Return current session user (`UserOut`). |

### Admin (`app/api/admin.py`) — Requires `ADMIN`
| Method & Path | Description |
| :--- | :--- |
| `GET /users` | Paginated user list. |
| `POST /users` | Create user (`@tce.edu` validated). |
| `PATCH /users/{user_id}` | Update user name, role, `is_active`, or `register_no`. |
| `POST /users/bulk` | Bulk create users. |
| `GET /subjects` | Paginated subject list. |
| `POST /subjects` | Create subject. |
| `PUT /subjects/{subject_id}/faculty` | Replace faculty assignments for a subject. |
| `PUT /subjects/{subject_id}/students` | Replace student enrollments for a subject. |
| `GET /audit-log` | Paginated `audit_log` entries. |

### Assignments (`app/api/assignments.py`) — Requires `FACULTY` (+ `teaches_subject`)
| Method & Path | Description |
| :--- | :--- |
| `POST /` | Create assignment in `DRAFT` status. |
| `GET /` | Paginated list of assignments for subjects taught by the faculty. |
| `GET /{assignment_id}` | Detailed assignment view including rubric criteria and sample documents. |
| `PUT /{assignment_id}` | Update assignment metadata (only in `DRAFT`/`SAVED`). |
| `PUT /{assignment_id}/rubric` | Replace rubric criteria and increment `rubric_version` if needed. |
| `POST /{assignment_id}/samples` | Upload `REFERENCE_ANSWER`, `GOOD_SAMPLE`, or `POOR_SAMPLE` file. |
| `DELETE /{assignment_id}/samples/{sample_id}` | Delete a sample document. |
| `POST /{assignment_id}/save` | Validate completeness (`validate_for_save`) and transition `DRAFT -> SAVED`. |
| `POST /{assignment_id}/publish` | Transition `SAVED -> PUBLISHED`. |
| `POST /{assignment_id}/gform/link` | Link a Google Form to a `GFORM` assignment. |

### Submissions (`app/api/submissions.py`) — Requires `STUDENT` (+ `enrolled_in`)
| Method & Path | Description |
| :--- | :--- |
| `GET /me/subjects` | List subjects the student is enrolled in. |
| `GET /subjects/{subject_id}/assignments` | List published/active assignments for a subject. |
| `GET /assignments/{assignment_id}/student-view` | Assignment details for students (no rubric/AI internals). |
| `POST /assignments/{assignment_id}/submissions` | Upload submission file (PDF/DOCX/image); computes `is_late`, `hours_late`, `attempt_no`, `is_latest`. |
| `GET /assignments/{assignment_id}/my-submissions` | List the student's (or their group's) submission attempts. |

### Groups (`app/api/groups.py`) — Requires `STUDENT`
| Method & Path | Description |
| :--- | :--- |
| `POST /assignments/{assignment_id}/groups` | Create a group for a group assignment. |
| `POST /groups/{group_id}/members` | Add an enrolled student to the group (enforces `max_group_size`). |
| `DELETE /groups/{group_id}/members/{student_id}` | Remove a member from the group. |

### Review & Release (`app/api/review.py`) — Requires `FACULTY` (+ `teaches_subject`)
| Method & Path | Description |
| :--- | :--- |
| `GET /assignments/{assignment_id}/submissions` | List latest submissions with status, late info, and mark summary. |
| `GET /submissions/{submission_id}` | Full submission detail: extracted text, `evaluations`, `criterion_scores`, `marks`. |
| `PATCH /criterion-scores/{score_id}` | Edit `final_marks` / `reason`; recalculates `marks` and writes `audit_log`. |
| `PATCH /submissions/{submission_id}/marks` | Update `remarks` or per-member `is_overridden` mark totals for group submissions. |
| `POST /submissions/{submission_id}/approve` | Transition submission to `FACULTY_REVIEWED`. |
| `POST /submissions/{submission_id}/re-evaluate` | Queue a new `Evaluation` for the submission. |
| `POST /assignments/{assignment_id}/approve-unflagged` | Bulk-approve all `AI_EVALUATED` submissions with no flagged criterion scores. |
| `GET /assignments/{assignment_id}/release-summary` | Summary of reviewed vs. pending submissions before release. |
| `POST /assignments/{assignment_id}/release` | Set `marks.released_at = now()`, transition submissions to `RELEASED` and assignment to `MARKS_RELEASED`. |
| `POST /internal/assignments/{assignment_id}/start-evaluation` | Manually trigger deadline evaluation (`start_assignment_evaluation`). |
| `GET /submissions/{submission_id}/file` | Stream the raw uploaded submission file. |

### Results (`app/api/results.py`) — Requires `STUDENT`
| Method & Path | Description |
| :--- | :--- |
| `GET /me/assignments/{assignment_id}/result` | Return marks, criterion breakdown, and remarks **only if `marks.released_at` is set**. |
