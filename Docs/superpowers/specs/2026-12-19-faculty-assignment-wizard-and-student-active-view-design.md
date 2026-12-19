# Design: Faculty Assignment Creation Wizard & Student Active Assignments

Date: 2026-12-19

## Intent & Why

Faculty need a complete, working assignment-creation flow where they pick an assigned course, enter assignment details, instructions, evaluation core idea, deadline/penalty/group settings, and rubric criteria, inspect everything on a full review tab, and choose either **Save** (save as `SAVED` for later publishing) or **Save and publish** (publish immediately to `PUBLISHED`). Students signed into `@tce.edu` accounts (such as `student@tce.edu`) need to see all active assignments for their enrolled courses directly on their dashboard, not only assignments due within 7 days.

## Goals & Non-Goals

- **Goals:**
  - Load the faculty member's assigned subjects from the backend instead of hardcoded UUIDs.
  - Complete all 5 steps of `AssignmentWizard` (`Course and basics`, `Core idea`, `Settings`, `Rubric`, `Review and publish`) so create and edit both persist assignment fields and rubric criteria cleanly.
  - Display a complete read-only summary of all entered assignment fields and rubric criteria on the Review tab.
  - Expose both **Save** and **Save and publish** actions in both create and edit modes without state-conflict errors (`409`).
  - Surface all active assignments across enrolled subjects on the student dashboard (`/student`).
- **Non-Goals / Out of Scope:**
  - Allowing faculty to create new subjects on the fly (subjects remain Admin-managed and mapped via `faculty_subjects`).
  - Coding assignments (`CODING`), similarity checks, or appeals.
  - Changing the database schema or enums.

## Constraints

- Follow `GEMINI.md`, `04_State_Machines.md`, and `05_API_Specification.md` (no invented endpoints, all transitions through `services/state.py`, audit logging preserved, tokens-only styling in frontend).
- Never expose `DRAFT` or `SAVED` assignments, `core_idea`, `ai_marks`, or unreleased evaluation data to students.

## Approaches Considered

1. **Approach 1 (Selected): Extend `GET /me/subjects` for Faculty + Commit on Step 5**
   - Allow `FACULTY` on `GET /me/subjects` (returning `faculty_subjects` subjects, matching the permission matrix in `docs/05_API_Specification.md`) and keep `AssignmentWizard` state client-side until **Save** or **Save and publish** on Step 5.
   - *Trade-off:* No orphan `DRAFT` rows in PostgreSQL if the user cancels mid-wizard and no new API endpoints; unsaved inputs are not persisted across a full browser reload until saved.
2. **Approach 2: Add `/faculty/subjects` + Save `DRAFT` on every "Next" step**
   - *Trade-off:* Survives mid-wizard page refreshes, but leaves abandoned `DRAFT` records on cancel, adds extra requests per step, and adds an endpoint outside `docs/05_API_Specification.md`.

**Why Approach 1:** It stays strictly inside the documented API surface, avoids orphaned database drafts, and matches the existing client-state architecture of `AssignmentWizard.tsx`.

## Architecture & Component Changes

1. **Backend — `GET /me/subjects` & Faculty Subject Query**
   - Update `GET /me/subjects` in `backend/app/api/submissions.py` to use `require_role("STUDENT", "FACULTY")`.
   - For `STUDENT`, call `list_student_subjects` (`enrollments`); for `FACULTY`, call a new `list_faculty_subjects` helper (`faculty_subjects`).
   - Add pytest coverage verifying faculty see only their mapped subjects, students see only enrolled subjects, and `ADMIN` / unauthenticated callers are rejected appropriately.

2. **Frontend — Faculty Subjects Hook & `AssignmentWizard.tsx`**
   - Add `useFacultySubjects()` in `frontend/lib/queries/faculty.ts` calling `GET /me/subjects`.
   - Replace hardcoded `SUBJECT_OPTIONS` in `frontend/components/faculty/AssignmentWizard.tsx` with a searchable/selectable course control backed by `useFacultySubjects()` (with loading/empty states if no courses are mapped).
   - Keep the 5-step flow:
     1. **Course and basics:** Subject selector (from faculty's assigned courses), Assignment title, Type (`REPORT`, `WRITTEN`, `GFORM`).
     2. **Core idea:** Instructions for students (`instructions`) and Core idea for evaluation (`core_idea`).
     3. **Settings:** Deadline (local datetime handling fixed so edit mode does not shift UTC timestamps), Maximum marks (`max_marks`), Late penalty marks/day (`late_penalty_per_day`), Hard cutoff days (`hard_cutoff_days`), Group assignment toggle (`is_group`), and conditional Maximum team count (`max_group_size`).
     4. **Rubric:** Add/remove rubric criteria (`name`, `maxMarks`) with running total check against `max_marks`.
     5. **Review and publish:** Full structured summary of all entered fields (selected course, title, type, instructions, core idea, deadline, max marks, late penalty, hard cutoff days, individual vs. group + max team size, and every rubric criterion with marks and total).
   - **Save & Publish behavior (both create and edit modes):**
     - **Save:** Creates (`POST /assignments`) or updates (`PUT /assignments/{id}`) the assignment, replaces rubric (`PUT /assignments/{id}/rubric`), and if status is `DRAFT`, calls `POST /assignments/{id}/save` (`DRAFT → SAVED`). If already `SAVED` or later, skips `/save` (or updates fields/rubric without triggering a `409` invalid transition).
     - **Save and publish:** Creates/updates assignment + replaces rubric, calls `POST /assignments/{id}/save` if `DRAFT`, and calls `POST /assignments/{id}/publish` if `SAVED` (skipping `/publish` if already `PUBLISHED`).
   - Add `SAVED` filter pill on `frontend/app/faculty/page.tsx` and a **Publish** action on `frontend/app/faculty/assignments/[id]/page.tsx` when `status === 'SAVED'`.

3. **Frontend — Student Dashboard (`frontend/app/student/page.tsx`)**
   - Add an **Active assignments** section on `/student` showing all assignments across enrolled subjects whose status is active (`PUBLISHED`, `CLOSED`, `EVALUATING`, `EVALUATED`), sorted by deadline ascending (nulls last), rendered with `AssignmentCard` (subject badge, type, group badge, status badge, deadline chip, max marks).
   - Keep **Upcoming deadlines** (next 7 days), **My subjects**, and **Released marks** intact.

## Left to Implementation Plan

- Exact UI layout details for the searchable course selector and Review tab summary grid using design-system tokens.
- Unit/API tests for `GET /me/subjects` role behavior and faculty save/publish flow, plus TypeScript/Next.js lint & build verification.
