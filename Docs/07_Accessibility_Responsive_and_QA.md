# Accessibility, Responsive Design and QA

## 1. Accessibility checklist (WCAG 2.1 AA)

| Area | Requirement |
|---|---|
| Contrast | Text 4.5:1 or better, large text and UI 3:1. Use tokens listed in the Design System |
| Colour | Never the only signal. Every status has a text label |
| Focus | Visible ring on every interactive element (`ring` token). Never remove outlines |
| Keyboard | Every action works by keyboard. Logical tab order. Dialogs trap focus and return it on close |
| Forms | Every input has a visible label. Errors are linked with `aria-describedby` and announced |
| Tables | Use real `<table>` with `<th scope>`. Sortable headers are buttons with `aria-sort` |
| Images | Logo has alt text "Thiagarajar College of Engineering". Decorative icons use `aria-hidden` |
| Icon buttons | `aria-label` and tooltip |
| Live updates | Toasts and evaluation progress use `aria-live="polite"` |
| Motion | Honour `prefers-reduced-motion` |
| Zoom | Layout works at 200 percent zoom and 320 px width |
| Language | `<html lang="en">` |
| File upload | Dropzone is a button; selected file and errors are announced |
| PDF viewer | Provide the extracted-text toggle as the accessible alternative |

## 2. Responsive behaviour

| Breakpoint | Width | Behaviour |
|---|---|---|
| Mobile | below 640 px | Single column. Sidebar becomes a drawer. Tables become stacked cards for student pages |
| Tablet | 640 to 1023 px | Two columns where useful. Sidebar as drawer |
| Desktop | 1024 px and above | Sidebar visible. Review screen shows document and scores side by side |

Targets:
- Students are most likely to use phones. S1 to S5 must be fully usable at 375 px.
- Faculty screens are designed for desktop. The review screen must still work at 768 px using a tab switch between document and scores.
- Admin screens are desktop first, usable on tablet.
- Tables with many columns scroll horizontally inside their own container. The page itself never scrolls sideways.

## 3. Performance targets

- First load of any page under 3 seconds on a local network.
- Lazy-load the PDF viewer (`next/dynamic`) only on the review and student preview screens.
- Paginate tables at 25 rows.
- Images: only the logo; use `next/image`.

## 4. Test plan

**Component tests (Vitest and Testing Library)**
- `StatusBadge` renders the right label and tone for every status.
- `DeadlineChip` shows due soon, due in, and late states.
- `RubricBuilder` totals, danger message on mismatch, add and remove.
- `MarksInput` clamps to range and step.
- `FileDropzone` rejects wrong type and oversize files.

**End-to-end flows (Playwright, against mock mode and then the real backend)**

| Flow | Steps | Expected |
|---|---|---|
| Sign in | Non-TCE account | Access denied page |
| Create and publish | Wizard through to Publish | Status Published, visible to a student |
| Rubric validation | Marks do not add up | Save blocked with message |
| Student submit | Upload PDF, then resubmit | Attempt 2 counts for marks |
| Late submit | After deadline | Late warning shown, submission accepted |
| Group | Create group, add member, submit | One submission for the group |
| Review | Edit a criterion mark | Total updates, saved confirmation |
| Release | Release with unreviewed items | Warning shown, marks released |
| Result before release | Student opens result | "Marks will appear..." state |
| Result after release | Student opens result | Marks, reasons, penalty row |
| Visibility | Student calls an evaluation URL | No data, access denied |

**Manual checks per screen**
1. 375, 768 and 1280 px.
2. Light and dark mode.
3. Keyboard only.
4. Screen reader spot check on forms and tables.
5. Empty, loading and error states.

## 5. Browser support

Latest two versions of Chrome, Edge, Firefox and Safari.

## 6. Quality gates before merge

- `npm run typecheck` and `npm run lint` pass.
- Component tests pass.
- No hex colours or Tailwind palette colours in changed files (a lint rule or grep check enforces this).
- Screen matches its specification.
