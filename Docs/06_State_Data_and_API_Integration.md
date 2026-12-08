# State, Data and API Integration

Maps each screen to the backend endpoints in the API Specification. Types here must match the API.

## 1. Core types (`lib/types.ts`)

```ts
export type Role = 'ADMIN' | 'FACULTY' | 'STUDENT';
export type AssignmentType = 'WRITTEN' | 'REPORT' | 'GFORM';

export interface Me { id: string; name: string; email: string; role: Role }

export interface RubricLevel { range: [number, number]; descriptor: string }
export interface Criterion {
  id?: string; name: string; description: string; max_marks: number; levels: RubricLevel[];
}

export interface Assignment {
  id: string; subject_id: string; type: AssignmentType; title: string;
  instructions: string; core_idea: string; max_marks: number; deadline: string | null;
  status: AssignmentStatus; is_group: boolean; max_group_size: number | null;
  late_penalty_per_day: number; late_penalty_cap: number; hard_cutoff_days: number | null;
  show_ai_label: boolean; rubric_version: number; criteria: Criterion[];
}

export interface SubmissionRow {
  id: string; student_name: string; group_name?: string; attempt_no: number;
  is_late: boolean; hours_late: number; status: SubmissionStatus;
  ai_total: number | null; flagged_count: number;
}

export interface CriterionScore {
  id: string; criterion_name: string; max: number; ai_marks: number; final_marks: number;
  reason: string; evidence: string; confidence: number; flagged: boolean;
}

export interface StudentResult {
  total: number; max: number;
  late_penalty: { percent: number; reason: string } | null;
  criteria: { name: string; awarded: number; max: number; reason: string }[];
  remarks: string | null;
}
```

`AssignmentStatus` and `SubmissionStatus` come from `lib/status.ts`.

## 2. Screen to endpoint map

| Screen | Reads | Writes |
|---|---|---|
| L1 Sign in | none | `POST /auth/google` |
| Role layouts | `GET /me` | `POST /auth/logout` |
| A2 Users | `GET /admin/users` | `POST /admin/users`, `PATCH /admin/users/{id}` |
| A3 CSV upload | none | `POST /admin/users/bulk` |
| A4 Subjects | `GET /admin/subjects` | `POST /admin/subjects`, `PUT /admin/subjects/{id}/faculty`, `PUT /admin/subjects/{id}/students` |
| A5 Audit log | `GET /admin/audit-log` | none |
| F1 Dashboard | `GET /assignments` | none |
| F2 Wizard | `GET /assignments/{id}` | `POST /assignments`, `PUT /assignments/{id}`, `PUT /assignments/{id}/rubric`, `POST /assignments/{id}/samples`, `DELETE /assignments/{id}/samples/{sid}`, `POST /assignments/{id}/save`, `POST /assignments/{id}/publish`, `POST /assignments/{id}/gform/link` |
| F4 Evaluation | `GET /assignments/{id}/submissions` | `POST /assignments/{id}/approve-unflagged`, `POST /submissions/{id}/re-evaluate` |
| F5 Review | `GET /submissions/{id}` | `PATCH /criterion-scores/{id}`, `PATCH /submissions/{id}/marks`, `POST /submissions/{id}/approve`, `POST /submissions/{id}/re-evaluate` |
| F6 Release | `GET /assignments/{id}/release-summary` | `POST /assignments/{id}/release` |
| S1, S2 | `GET /me/subjects`, `GET /subjects/{id}/assignments` | none |
| S3 Submit | `GET /assignments/{id}/student-view`, `GET /assignments/{id}/my-submissions` | `POST /assignments/{id}/submissions` |
| S4 Group | `GET /assignments/{id}/student-view` | `POST /assignments/{id}/groups`, `POST /groups/{id}/members`, `DELETE /groups/{id}/members/{student_id}` |
| S5 Result | `GET /me/assignments/{id}/result` | none |

## 3. Query hook pattern

```ts
// lib/queries/assignments.ts
export const useAssignment = (id: string) =>
  useQuery({ queryKey: ['assignment', id], queryFn: () => api.get<Assignment>(`/assignments/${id}`) });

export const useSaveAssignment = (id: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post(`/assignments/${id}/save`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['assignment', id] }),
  });
};
```

Invalidation rules:

| Mutation | Invalidate |
|---|---|
| Update assignment or rubric | `['assignment', id]`, `['assignments']` |
| Publish, save | `['assignment', id]`, `['assignments']` |
| Edit criterion score | `['submission', sid]` (optimistic update on the field) |
| Approve | `['submission', sid]`, `['submissions', aid]` |
| Release | `['assignment', aid]`, `['submissions', aid]` |
| Student submit | `['my-submissions', aid]`, `['student-view', aid]` |

## 4. Client-side rules that mirror the backend

These help the user early. The server still decides.

| Rule | Where |
|---|---|
| Rubric max marks sum equals assignment max | `RubricBuilder`, wizard Save |
| Deadline is in the future when saving | Settings step |
| Late penalty per day 0 to 100, cap 0 to 100 | Settings step |
| Student upload: PDF or DOCX, up to 20 MB | `FileDropzone` |
| Email ends with `@tce.edu` | `UserForm`, group add member |
| Mark between 0 and criterion max, step 0.5 | `MarksInput` |

## 5. Penalty preview (student, informational only)

The student detail page shows the rule text from `student-view`, for example "5% per day, up to 30%". It does not calculate a mark. Display the number of hours late if the API provides `hours_late` for a submission.

## 6. Local UI state

| State | Where |
|---|---|
| Wizard draft values | React Hook Form per step, server is the source after each step |
| Filters and sort | URL search params so the view can be shared and survives refresh |
| Theme | `localStorage` key `tce-theme` |
| Review position | Index in the filtered list, held in the review layout |

## 7. Mock mode

While the backend is not ready, use MSW (Mock Service Worker) handlers in `mocks/` that return fixtures matching the types above. Switch with `NEXT_PUBLIC_USE_MOCKS=true`. Fixtures live in `samples/` and cover: one assignment per status, a student with released and unreleased results, a flagged submission and a group submission.
