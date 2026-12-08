# Frontend Architecture

## 1. Technology

| Concern | Choice |
|---|---|
| Framework | Next.js 14, App Router, TypeScript strict |
| Styling | Tailwind CSS 3 with CSS variable tokens |
| Components | shadcn/ui (copied into `components/ui`) |
| Icons | lucide-react |
| Forms | React Hook Form with Zod |
| Server state | TanStack Query v5 |
| Tables | TanStack Table v8 |
| PDF viewing | `react-pdf` (pdf.js) for the review screen |
| Dates | Native `Intl` (see `lib/format.ts`) |
| Auth | Google sign-in; session cookie issued by the backend |
| Tests | Vitest and Testing Library for components, Playwright for flows |

## 2. Folder structure

```
frontend/
  app/
    layout.tsx                 # fonts, theme provider, query provider
    globals.css                # tokens (provided)
    (public)/
      login/page.tsx
      denied/page.tsx
    admin/
      layout.tsx               # role guard, app shell
      page.tsx
      users/page.tsx
      users/upload/page.tsx
      subjects/page.tsx
      audit-log/page.tsx
    faculty/
      layout.tsx
      page.tsx                 # dashboard
      assignments/new/page.tsx # wizard
      assignments/[id]/page.tsx
      assignments/[id]/edit/page.tsx
      assignments/[id]/evaluation/page.tsx
      assignments/[id]/submissions/[sid]/page.tsx
      assignments/[id]/release/page.tsx
    student/
      layout.tsx               # top bar shell
      page.tsx                 # dashboard
      subjects/[id]/page.tsx
      assignments/[id]/page.tsx
      assignments/[id]/group/page.tsx
      assignments/[id]/result/page.tsx
  components/
    ui/                        # shadcn primitives
    shell/                     # TopBar, Sidebar, PageHeader, RoleGuard
    common/                    # StatusBadge, DeadlineChip, EmptyState, ErrorState, ConfirmDialog, FileDropzone, DataTable
    assignment/                # WizardStepper, RubricBuilder, SamplesUploader, SettingsForm
    review/                    # SubmissionViewer, CriterionRow, MemberMarks, ReleaseSummary
    student/                   # AssignmentCard, SubmitPanel, AttemptHistory, GroupManager, ResultTable
  lib/
    api.ts                     # request client (provided)
    status.ts                  # status labels and tones (provided)
    format.ts                  # dates and marks (provided)
    auth.ts                    # session hook, role helpers
    queries/                   # one file per resource: assignments.ts, submissions.ts, ...
    schemas/                   # Zod schemas matching the API spec
    types.ts                   # shared TypeScript types
  public/
    logo-tce.png               # supplied by the college
  tailwind.config.ts           # provided
```

## 3. Rendering approach

- Layouts and read-only shells are server components.
- Pages with forms, tables and live data are client components using TanStack Query.
- The review screen and the wizard are client components.
- No server actions. All writes go through the REST API.

## 4. Authentication and role guard

1. The login page shows a "Sign in with Google" button. Google returns an ID token to the frontend, which posts it to `POST /auth/google`.
2. On success the backend sets a session cookie. The frontend calls `GET /me` and redirects by role: admin to `/admin`, faculty to `/faculty`, student to `/student`.
3. `/denied` explains that only `@tce.edu` accounts added by the administrator can sign in. The backend returns 403 for non-TCE or unmapped accounts.
4. Each role layout calls `useMe()`. While loading it renders a skeleton. If the role does not match, it redirects to the user's own home.
5. API 401 responses clear the session and redirect to `/login`.

The guard is a convenience. The backend remains the authority on every permission.

## 5. Data fetching

- One hook per endpoint family in `lib/queries/`, for example `useAssignments(subjectId)` and `useSubmission(id)`.
- Query keys: `['assignments', subjectId]`, `['assignment', id]`, `['submissions', assignmentId]`, `['submission', id]`, `['result', assignmentId]`.
- Mutations invalidate the matching keys.
- Defaults: `staleTime` 30 seconds, retry once, no refetch on window focus except the evaluation dashboard.
- The evaluation dashboard polls every 10 seconds while the assignment status is `EVALUATING`.

## 6. Error handling

| Error | Behaviour |
|---|---|
| 400 validation | Show field errors from the response next to the fields |
| 401 | Redirect to login |
| 403 | Show the access-denied state in place |
| 404 | Show a not-found state with a link home |
| 409 state conflict | Toast with the message, refetch the resource |
| 413 file too large | Inline message under the dropzone |
| 422 unreadable file | Inline message under the dropzone |
| Network or 5xx | Error state with a Retry button |

## 7. Forms and validation

- Zod schemas in `lib/schemas/` mirror the API fields and rules (for example, rubric marks must sum to the assignment total).
- Validate on blur and on submit. Show messages under the field in `danger` colour with an icon.
- Disable the submit button while a request is running, and show a label change ("Saving...").
- Warn before leaving a form with unsaved changes.

## 8. File uploads

- Student upload: PDF or DOCX, maximum 20 MB. Check type and size in the browser first, then rely on the server response.
- Show the file name, size and a remove link before sending.
- Use `FormData` through `api.upload`.
- Show progress with the dropzone's own progress bar when the file is over 2 MB.

## 9. Environment

| Variable | Purpose |
|---|---|
| NEXT_PUBLIC_API_URL | Backend base URL, default `http://localhost:8000/api/v1` |
| NEXT_PUBLIC_GOOGLE_CLIENT_ID | Google sign-in |
| NEXT_PUBLIC_ALLOWED_DOMAIN | `tce.edu` (used only to give a friendlier message) |

## 10. Local run

```
cd frontend
npm install
npm run dev        # http://localhost:3000
npm run lint
npm run typecheck
npm run test
npm run e2e
```
