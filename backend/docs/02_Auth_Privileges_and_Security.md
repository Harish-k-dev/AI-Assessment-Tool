# 02. Authentication, Privileges & Security

## Authentication (`app/api/auth.py`, `app/security.py`)

### Session Middleware (`app/main.py`)
- Uses Starlette `SessionMiddleware` signed with `SESSION_SECRET`.
- Cookie settings: `same_site="lax"`, `https_only=False` (local dev), `max_age=8 * 3600` (8 hours).
- On sign-in, `request.session["user"]` is populated with `{id, email, name, role}`.

### Sign-In Flows
1. **Google OAuth (`POST /api/v1/auth/google`)**:
   - Verifies the Google ID token against `GOOGLE_CLIENT_ID`.
   - Enforces `email_allowed(email)` (`email.lower().endswith("@" + allowed_email_domain)`).
   - Looks up an existing, active (`is_active=True`) user in `users`. Unregistered `@tce.edu` accounts are rejected.
2. **Password Login (`POST /api/v1/auth/login`)**:
   - Verifies `password` against `users.password_hash` using `hashlib.scrypt` (`n=2^14, r=8, p=1`, 16-byte random salt) and `hmac.compare_digest` (`app/security.py`).
   - Enforces `@tce.edu` domain and `is_active=True`.
3. **Logout (`POST /api/v1/auth/logout`)**: Clears `request.session`.

---

## Role-Based Access Control (RBAC)

Enforced via FastAPI dependencies in `app/security.py`:
- `current_user(request)`: Reads `request.session.get("user")`. Raises `401 UNAUTHENTICATED` if missing.
- `require_role(*roles)`: Wraps `current_user`. Raises `403 FORBIDDEN` if `user["role"] not in roles`.

| Role | Capabilities |
| :--- | :--- |
| `ADMIN` | Manage users (create, update, bulk import), manage subjects, assign faculty/students to subjects, view `audit_log`. |
| `FACULTY` | Create/edit/publish assignments, upload rubrics & sample docs, review/override criterion scores & marks, trigger re-evaluation, release marks, download submission files. |
| `STUDENT` | View enrolled subjects & published assignments, form/manage groups, submit assignments, view own submissions, view released results. |

---

## Resource-Level Ownership (`app/services/permissions.py`)

Role checks are combined with database ownership checks:
- `teaches_subject(db, faculty_id, subject_id)`: Verifies a row in `faculty_subjects`. Faculty can only access assignments, submissions, and marks for subjects they teach.
- `enrolled_in(db, student_id, subject_id)`: Verifies a row in `enrollments`. Students can only view assignments and submit work for enrolled subjects.
- `owns_group(db, student_id, group_id)`: Verifies membership in `group_members`.

---

## Hard Security & Integrity Rules

1. **Release Gate (`app/api/results.py`)**:
   - Students calling `GET /api/v1/me/assignments/{assignment_id}/result` receive `403 FORBIDDEN` (or `404` if no mark) whenever `marks.released_at IS NULL`.
   - AI wording/labels are stripped from student responses unless `assignment.show_ai_label` is `True`.
2. **Immutable AI Marks**:
   - `criterion_scores.ai_marks` is written once by the evaluation worker and never overwritten. Faculty edits update `criterion_scores.final_marks` and `edited_by`.
3. **Prompt Injection Defense (`app/evaluation/evaluator.py`)**:
   - Untrusted student text is always wrapped inside `<student_submission>...</student_submission>` tags in LLM prompts.
4. **Path Traversal Defense (`app/storage/base.py`)**:
   - `LocalStorage._safe(key)` resolves `(self.root / key).resolve()` and verifies `self.root in p.parents`, raising `ValueError("Invalid storage key")` otherwise.
5. **Audit Trail (`app/services/audit.py`)**:
   - `write_audit(...)` records `actor_id`, `action`, `entity`, `entity_id`, `before_json`, `after_json` for all status transitions, rubric edits, mark overrides, releases, and admin mutations.
