# Faculty Assignment Wizard & Student Active Assignments Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enable faculty to select an assigned course, configure all assignment details and rubric criteria, review all entered values, and either Save (`SAVED`) or Save and publish (`PUBLISHED`), while ensuring student accounts (`student@tce.edu`) see all active assignments on their dashboard.

**Architecture:** Extend `GET /me/subjects` in FastAPI to serve `FacultySubject` records for `FACULTY` alongside `Enrollment` records for `STUDENT`. Fix `AssignmentWizard.tsx` and `lib/queries/faculty.ts` so both `create` and `edit` modes load real subjects, pass the newly created assignment ID to rubric/save/publish mutations, display the full review summary, and avoid `409` state conflicts. Update `/student` to display all active (`PUBLISHED` and in-progress) assignments across enrolled subjects.

**Tech Stack:** Python 3.11, FastAPI, SQLAlchemy 2, pytest, Next.js 15, React 19, TypeScript, TanStack Query, Tailwind CSS tokens.

**Spec:** `Docs/superpowers/specs/2026-12-19-faculty-assignment-wizard-and-student-active-view-design.md`

## Global Constraints

- Follow `GEMINI.md`: no new DB tables/enums, all assignment transitions via `services/state.py`, no invented endpoints outside `05_API_Specification.md`.
- Frontend styling uses design tokens only (`bg-primary`, `text-fg`, `border-border`, `lib/status.ts`); all API calls go through `lib/api.ts` / `lib/queries/`.
- Students must never see `DRAFT` or `SAVED` assignments, `core_idea`, `ai_marks`, or unreleased results.

## Review Focus

- Creating an assignment in `create` mode and clicking **Save and publish** must pass the created `assignment.id` to `rubric`, `save`, and `publish` (not an empty string `""`).
- If `save` or `publish` fails validation after `POST /assignments` succeeds, retrying must reuse the created `assignment.id` instead of creating duplicate `DRAFT` records.
- Editing an assignment that is already `SAVED` or `PUBLISHED` must not trigger a `409` invalid transition by calling `/save` or `/publish` redundantly.
- Editing an assignment must preserve the local `datetime-local` deadline without shifting UTC by +5:30.
- `GET /me/subjects` must isolate faculty subjects (`faculty_subjects`) from student enrollments (`enrollments`) and reject `ADMIN` with `403`.

---

### Task 1: Expose Faculty Subjects via `GET /me/subjects`

**Files:**
- Modify: `backend/app/services/submissions.py`
- Modify: `backend/app/api/submissions.py`
- Test: `backend/tests/test_me_subjects.py`

**Interfaces:**
- Produces: `list_faculty_subjects(db: Session, faculty_id: uuid.UUID) -> list[Subject]` in `backend/app/services/submissions.py`
- Produces: `GET /api/v1/me/subjects` accepting `STUDENT` or `FACULTY`

- [ ] **Step 1: Write failing tests in `backend/tests/test_me_subjects.py`**
  Test `my_subjects` for:
  1. `FACULTY` user returns `faculty_subjects` subjects (via `list_faculty_subjects`).
  2. `STUDENT` user returns `enrollments` subjects (via `list_student_subjects`).
  3. `require_role("STUDENT", "FACULTY")` rejects `ADMIN` with 403.
- [ ] **Step 2: Run pytest to verify failure**
  Run: `backend\.venv\Scripts\python.exe -m pytest backend\tests\test_me_subjects.py -v`
- [ ] **Step 3: Implement `list_faculty_subjects` and update `GET /me/subjects`**
  - Add `FacultySubject` import and `list_faculty_subjects(db, faculty_id)` in `backend/app/services/submissions.py`.
  - Update `my_subjects` in `backend/app/api/submissions.py` to `require_role("STUDENT", "FACULTY")` and branch on `user["role"] == "FACULTY"`.
- [ ] **Step 4: Run full pytest suite**
  Run: `backend\.venv\Scripts\python.exe -m pytest backend\tests -v`

---

### Task 2: Fix Faculty Hooks & `AssignmentWizard` Flow

**Files:**
- Modify: `frontend/lib/queries/faculty.ts`
- Modify: `frontend/components/faculty/AssignmentWizard.tsx`
- Modify: `frontend/app/faculty/page.tsx`
- Modify: `frontend/app/faculty/assignments/[id]/page.tsx`

**Interfaces:**
- Consumes: `GET /me/subjects` (`SubjectOut[]`)
- Produces: `useFacultySubjects()` in `frontend/lib/queries/faculty.ts`, dynamic ID support in `useUpdateRubric`, `useSaveAssignment`, `usePublishAssignment`

- [ ] **Step 1: Update `frontend/lib/queries/faculty.ts`**
  - Add `useFacultySubjects()` calling `api.get<SubjectOut[]>('/me/subjects')`.
  - Allow `useUpdateRubric`, `useSaveAssignment`, and `usePublishAssignment` to accept an explicit `assignmentId` in `mutateAsync` (falling back to hook `id`) so `create` mode can chain with `saved.id`.
- [ ] **Step 2: Update `frontend/components/faculty/AssignmentWizard.tsx`**
  - Replace hardcoded `SUBJECT_OPTIONS` with `useFacultySubjects()` (loading/empty feedback + auto-select first course when creating; disabled in edit mode since `AssignmentUpdate` does not change subject).
  - Fix local `datetime-local` formatting (`toLocalDateTimeInput`) so existing UTC deadlines don't drift.
  - Add `PUBLISHED` edit warning banner when `initial?.status === 'PUBLISHED'`.
  - Track `persistedId` / `persistedStatus` so retries after validation errors update the created draft instead of creating duplicates, and never call `/save` on `SAVED`/`PUBLISHED` or `/publish` on `PUBLISHED`.
  - Build a complete **Review and publish** summary showing: Course, Title, Type, Instructions, Core idea, Deadline, Max marks, Late penalty, Hard cutoff days, Submission mode & max team count (if group), full Rubric breakdown + validation checks.
  - Show both **Save** (saves for later -> `SAVED`) and **Save and publish** (publishes immediately -> `PUBLISHED`) in both create and edit modes (when not already `PUBLISHED`+).
- [ ] **Step 3: Update `frontend/app/faculty/page.tsx` & `frontend/app/faculty/assignments/[id]/page.tsx`**
  - Add `SAVED` filter option in `frontend/app/faculty/page.tsx`.
  - Add a **Publish** button on `frontend/app/faculty/assignments/[id]/page.tsx` when `assignment.status === 'SAVED'`.

---

### Task 3: Show All Active Assignments on Student Dashboard

**Files:**
- Modify: `frontend/app/student/page.tsx`

- [ ] **Step 1: Add Active assignments section to `frontend/app/student/page.tsx`**
  - Compute `activeAssignments` from `allItems` for statuses `PUBLISHED`, `CLOSED`, `EVALUATING`, `EVALUATED`, sorted by deadline ascending (nulls last).
  - Render an **Active assignments** section with count badge, `EmptyState` when empty, and `AssignmentCard` per assignment showing subject label, type, group badge, status badge, deadline chip, and max marks.

---

### Task 4: Full Verification

- [ ] **Step 1: Run backend tests**
  Run: `backend\.venv\Scripts\python.exe -m pytest backend\tests -v`
- [ ] **Step 2: Run frontend typecheck, lint, and build**
  Run in `frontend/`: `npx tsc --noEmit`, `npm run lint`, `npm run build`
