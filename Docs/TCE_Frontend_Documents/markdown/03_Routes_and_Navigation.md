# Routes and Navigation

## 1. Route map

| Route | Role | Screen | Notes |
|---|---|---|---|
| `/login` | Public | L1 Sign in | Redirects by role if already signed in |
| `/denied` | Public | L2 Access denied | |
| `/admin` | Admin | A1 Dashboard | |
| `/admin/users` | Admin | A2 Users | |
| `/admin/users/upload` | Admin | A3 CSV upload | |
| `/admin/subjects` | Admin | A4 Subjects and mappings | |
| `/admin/audit-log` | Admin | A5 Audit log | |
| `/faculty` | Faculty | F1 Dashboard | |
| `/faculty/assignments/new` | Faculty | F2 Wizard | Creates a draft on first step |
| `/faculty/assignments/[id]` | Faculty | Assignment overview | Status, actions, counts |
| `/faculty/assignments/[id]/edit` | Faculty | F2 Wizard (edit) | Same wizard, prefilled |
| `/faculty/assignments/[id]/evaluation` | Faculty | F4 Evaluation dashboard | |
| `/faculty/assignments/[id]/submissions/[sid]` | Faculty | F5 Review | |
| `/faculty/assignments/[id]/release` | Faculty | F6 Release confirmation | |
| `/student` | Student | S1 Dashboard | |
| `/student/subjects/[id]` | Student | S2 Subject page | |
| `/student/assignments/[id]` | Student | S3 Detail and submit | |
| `/student/assignments/[id]/group` | Student | S4 Group manager | Only for group assignments |
| `/student/assignments/[id]/result` | Student | S5 Result | Shows "not released" state until marks are released |

## 2. Navigation by role

**Admin sidebar:** Dashboard, Users, Subjects, Audit log.

**Faculty sidebar:** Dashboard, then one entry per subject taught. Inside a subject: list of assignments with status filter. Primary action in page header: "Create assignment".

**Student top bar:** Product name on the left, subject tabs in the middle (horizontal scroll on mobile), user menu on the right. Dashboard is the home link.

**User menu (all roles):** name and email, theme toggle (Light, Dark, System), Sign out.

## 3. Breadcrumbs

Faculty and admin pages under two or more levels show breadcrumbs above the title.
Example: `Subjects / Data Structures / Case study: Sorting / Review`.
Student pages use a simple "Back to {subject}" link instead.

## 4. Redirect rules

| Situation | Behaviour |
|---|---|
| Signed out opens any protected route | `/login?next=<route>` then back after sign in |
| Wrong role opens a route | Redirect to own home |
| Student opens a DRAFT or SAVED assignment id | 404 state (the API returns 404) |
| Student opens result before release | Result page shows the "not released" state (API 403 is handled in place) |
| Faculty opens an assignment of another subject | 403 state |

## 5. Page titles

Format: `{Page} | TCE Assignments`. Set with the Next.js metadata API on every page.
