# Frontend Developer Handoff & API Integration Guide

This document is the single integration reference for building the Next.js (`15.x` / React `19.x` / Tailwind) frontend against the implemented FastAPI backend.

---

## 1. Local Environment & Running Both Stacks

### Backend (already configured in `backend/`)
1. Ensure Docker Desktop is running (`docker compose up -d` inside `backend/`).
2. Start the API:
   ```powershell
   cd backend
   .\.venv\Scripts\uvicorn app.main:app --reload
   ```
   - Base URL: `http://localhost:8000/api/v1`
   - Interactive Swagger Docs: `http://localhost:8000/docs`
3. Optional (for async evaluation & deadline scheduler):
   ```powershell
   .\.venv\Scripts\celery -A app.workers.celery_app worker -l info -c 2
   .\.venv\Scripts\celery -A app.workers.celery_app beat -l info
   ```

### Frontend (`frontend/`)
1. Create `frontend/.env.local`:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
   NEXT_PUBLIC_GOOGLE_CLIENT_ID=<your-google-oauth-client-id>
   ```
2. Run dev server:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
   - Runs at `http://localhost:3000` (must match `FRONTEND_ORIGIN` in `backend/.env` for CORS + session cookies).

---

## 2. Core Integration Rules

- **Use `frontend/api.ts` only:** All HTTP calls must go through `api.get/post/put/patch/del/upload` (which already sets `credentials: 'include'` for session cookies).
- **Error Shape:** Every non-2xx response returns:
  ```json
  { "error": { "code": "STRING_CODE", "message": "Human readable message" } }
  ```
- **Pagination:** Paginated list endpoints accept `?page=1&page_size=25` (max `100`) and return:
  ```json
  { "items": [], "total": 0, "page": 1, "page_size": 25 }
  ```
- **Timestamps:** All API timestamps are UTC ISO-8601 strings. Convert to `Asia/Kolkata` only in the frontend (`frontend/format.ts`).
- **Marks:** Stored as `Numeric(6,2)` (`Decimal` on backend). Render with 2 decimals or `.5` precision as needed.
- **File Uploads:**
  - Student submissions: `.pdf`, `.docx` only, max `20 MB`.
  - Faculty samples: `.pdf`, `.docx`, `.txt`, max `20 MB`.
  - Use `api.upload(path, formData)` (do **not** set `Content-Type` manually).
- **Protected File Downloads:** Use `GET /api/v1/submissions/{submission_id}/file` (requires active session cookie).

---

## 3. Enums (Exact Backend Values)

- `UserRole`: `"ADMIN" | "FACULTY" | "STUDENT"`
- `AssignmentType`: `"WRITTEN" | "REPORT" | "GFORM"` (`"CODING"` is rejected as out of scope)
- `AssignmentStatus`: `"DRAFT" | "SAVED" | "PUBLISHED" | "CLOSED" | "EVALUATING" | "EVALUATED" | "MARKS_RELEASED"`
- `SubmissionStatus`: `"SUBMITTED" | "EVALUATING" | "AI_EVALUATED" | "FACULTY_REVIEWED" | "RELEASED" | "EVAL_FAILED" | "NEEDS_MANUAL"`
- `SampleKind`: `"REFERENCE_ANSWER" | "GOOD_SAMPLE" | "POOR_SAMPLE"`
- `EvalStatus`: `"QUEUED" | "RUNNING" | "DONE" | "FAILED"`

---

## 4. API Contract by Role

### A. Auth & Session
| Method | Path | Body / Params | Response | Notes |
|---|---|---|---|---|
| `POST` | `/auth/google` | `{ "id_token": "..." }` | `UserOut` | Rejects non-`@tce.edu` or inactive/missing users with `403`. Sets 8h HTTP-only session cookie. |
| `POST` | `/auth/logout` | — | `{ "ok": true }` | Clears session cookie. |
| `GET` | `/me` | — | `UserOut` (`id, email, name, role, register_no, is_active`) | Returns `401` if unauthenticated. |

### B. Admin (`role === "ADMIN"`)
| Method | Path | Body / Params | Response |
|---|---|---|---|
| `GET` | `/admin/users` | `?page=1&page_size=25&role=` | `PaginatedResponse<UserOut>` |
| `POST` | `/admin/users` | `{ email, name, role, register_no? }` | `UserOut` (`201`) |
| `PATCH` | `/admin/users/{user_id}` | `{ name?, role?, register_no?, is_active? }` | `UserOut` |
| `POST` | `/admin/users/bulk` | `FormData` (`file`: CSV with `email,name,role,register_no`) | `{ created, skipped }` (`201`) |
| `GET` | `/admin/subjects` | `?page=1&page_size=25` | `PaginatedResponse<SubjectOut>` |
| `POST` | `/admin/subjects` | `{ code, name, department? }` | `SubjectOut` (`201`) |
| `PUT` | `/admin/subjects/{subject_id}/faculty` | `{ user_ids: UUID[] }` | `{ ok, count }` |
| `PUT` | `/admin/subjects/{subject_id}/students` | `{ user_ids: UUID[] }` | `{ ok, count }` |
| `GET` | `/admin/audit-log` | `?page=1&page_size=25&actor_id=&entity=&date_from=&date_to=` | `PaginatedResponse<AuditLogOut>` |

### C. Faculty: Assignments & Rubrics (`role === "FACULTY"`)
| Method | Path | Body / Params | Response |
|---|---|---|---|
| `POST` | `/assignments` | `{ subject_id, type, title, instructions?, core_idea?, max_marks, deadline?, is_group?, max_group_size?, late_penalty_per_day?, late_penalty_cap?, hard_cutoff_days?, show_ai_label?, config_json? }` | `AssignmentOut` (`201`) |
| `GET` | `/assignments` | `?subject_id=&status=&page=1&page_size=25` | `PaginatedResponse<AssignmentOut>` |
| `GET` | `/assignments/{id}` | — | `AssignmentDetailOut` (includes `criteria[]` & `sample_documents[]`) |
| `PUT` | `/assignments/{id}` | Partial assignment fields | `AssignmentOut` (allowed before `MARKS_RELEASED`) |
| `PUT` | `/assignments/{id}/rubric` | `{ criteria: [{ name, description?, max_marks, levels_json? }] }` | `RubricCriterionOut[]` (increments `rubric_version`) |
| `POST` | `/assignments/{id}/samples` | `FormData` (`kind`: `SampleKind`, `file`) | `SampleDocumentOut` (`201`) |
| `DELETE` | `/assignments/{id}/samples/{sample_id}` | — | `204` |
| `POST` | `/assignments/{id}/save` | — | `AssignmentOut` (`DRAFT → SAVED`; `400` if title/core_idea/future deadline/rubric sum fails) |
| `POST` | `/assignments/{id}/publish` | — | `AssignmentOut` (`SAVED → PUBLISHED`; `409` otherwise) |

### D. Faculty: Evaluation, Review & Release (`role === "FACULTY"`)
| Method | Path | Body / Params | Response |
|---|---|---|---|
| `GET` | `/assignments/{id}/submissions` | — | `SubmissionListItem[]` (`id, student_id, group_id, attempt_no, status, submitted_at, is_late, hours_late, total_ai_marks, has_flags`) |
| `GET` | `/submissions/{id}` | — | `SubmissionDetailOut` (includes `extracted_text`, `evaluation.scores[]`, `marks[]`) |
| `GET` | `/submissions/{id}/file` | — | Binary file download |
| `PATCH` | `/criterion-scores/{score_id}` | `{ final_marks, reason? }` | `{ id, final_marks, reason }` (never overwrites `ai_marks`, recomputes `marks`) |
| `PATCH` | `/submissions/{id}/marks` | `{ remarks?, overrides?: [{ student_id, final_total, remarks? }] }` | `MarkOut[]` |
| `POST` | `/submissions/{id}/approve` | — | `{ id, status: "FACULTY_REVIEWED" }` |
| `POST` | `/submissions/{id}/re-evaluate` | — | `{ queued, evaluation_id }` |
| `POST` | `/assignments/{id}/approve-unflagged` | — | `{ approved_count }` |
| `GET` | `/assignments/{id}/release-summary` | — | `{ total, reviewed, unreviewed, flagged }` |
| `POST` | `/assignments/{id}/release` | — | `{ released_marks, submissions }` (sets `released_at` & transitions to `MARKS_RELEASED`) |
| `POST` | `/internal/assignments/{id}/start-evaluation` | — | `{ queued, evaluation_ids }` (manual trigger for testing/admin) |

### E. Student (`role === "STUDENT"`)
| Method | Path | Body / Params | Response |
|---|---|---|---|
| `GET` | `/me/subjects` | — | `SubjectOut[]` |
| `GET` | `/subjects/{subject_id}/assignments` | — | `StudentAssignmentOut[]` (never returns `DRAFT` or `SAVED`) |
| `GET` | `/assignments/{id}/student-view` | — | `{ assignment, attempts, penalty_preview: { is_late, hours_late, penalty_percent, accepts_submission } }` |
| `POST` | `/assignments/{id}/submissions` | `FormData` (`file`: `.pdf` or `.docx`) | `SubmissionOut` (`201`) |
| `GET` | `/assignments/{id}/my-submissions` | — | `SubmissionOut[]` |
| `POST` | `/assignments/{id}/groups` | `{ name }` | `GroupOut` (`201`) |
| `POST` | `/groups/{group_id}/members` | `{ email }` | `GroupMemberOut` (`201`) |
| `DELETE` | `/groups/{group_id}/members/{student_id}` | — | `204` (before deadline only) |
| `GET` | `/me/assignments/{id}/result` | — | `StudentResultOut` (`403` until `marks.released_at` is set; hides AI wording unless `show_ai_label=true`) |

---

## 5. Seeded Local Data (`python -m app.seed`)

- **Admin:** `admin@tce.edu` (password: `testuser`)
- **Faculty:** `faculty@tce.edu`, `faculty1@tce.edu` (`22CS410`), `faculty2@tce.edu` (`22CS420`) (password: `testuser`)
- **Students:** `student@student.tce.edu`, `student1@student.tce.edu` through `student5@student.tce.edu` (password: `testuser`, enrolled in both subjects)
- **Sample Assignment:** `"Case Study: Sorting Algorithms"` (Published, `25.00` marks, 3 rubric criteria)

---

## 6. Deferred / Out-of-Scope Notes for Frontend
- **Google Forms (`GFORM`):** `POST /assignments/{id}/gform/link` exists, but automatic response import (`import_gform` / `gform_unmatched`) is deferred until after the core file-upload flow is verified.
- **Coding Assignments (`CODING`) & Appeals / Similarity Checks:** Out of scope for v1; do not build UI for them.
