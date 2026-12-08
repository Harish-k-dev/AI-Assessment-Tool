# Product Requirements Document

## 1. Overview

**Product:** AI-assisted Assignment Evaluation Platform for Thiagarajar College of Engineering (TCE).
**Version:** v1 (local pilot)
**Timeline:** 1 month, team of 6

Faculty create assignments with a core idea and a rubric. Students submit work. After the deadline the system drafts marks for every submission against the rubric, with a reason for every deduction. Faculty review, adjust and release the marks. Students then see their marks and the reasons.

The AI is an assistant. Faculty always have the final decision.

## 2. Goals and non-goals

**Goals**
- Cut the time faculty spend on first-pass evaluation.
- Give students consistent marks with clear reasons.
- Keep faculty in control: no mark reaches a student without release.

**Non-goals for v1**
- Coding assignment evaluation (the type is reserved, no evaluator is built)
- Plagiarism and similarity checks
- Student appeals or re-check requests
- Cloud deployment, LMS or CAMU integration
- Mobile app

## 3. Users

| Role | Description | Count (pilot) |
|---|---|---|
| Admin | Enters users, subjects and mappings | 1-2 |
| Faculty | Creates assignments, reviews and releases marks | 2-4 |
| Student | Views, submits, reads results | about 100 |

## 4. Pilot scope

- 2 subjects, about 100 students, run on a local machine.
- Login: Google sign-in restricted to `@tce.edu` accounts.
- Admin enters students, faculty, subjects and mappings manually (form or CSV upload).
- Language: English only.

## 5. Assignment types (v1)

| Type | Student submits | Evaluation |
|---|---|---|
| Written | PDF (typed or scanned) | Text extraction (OCR fallback), then LLM per rubric criterion |
| Report | PDF or Word (.docx) | Text and structure extraction, structural checks, LLM per criterion |
| Google Form | Responds to the linked form | Objective questions auto-graded, open text graded by LLM |
| Coding | Reserved | Not built in v1 |

## 6. Functional requirements

### 6.1 Faculty
- F1. Sign in with a `@tce.edu` Google account.
- F2. Create an assignment by choosing a type, subject, title and instructions.
- F3. Set the core idea (what a good answer must cover).
- F4. Build a rubric: criteria, maximum marks per criterion, level descriptors. Maximum marks must add up to the assignment total.
- F5. Upload sample documents: reference answer, good sample, poor sample.
- F6. Configure deadline, late penalty, and whether group submission is allowed.
- F7. Move an assignment through Draft, Saved and Published.
- F8. Edit the rubric at any time (no lock).
- F9. After the deadline, view all submissions with AI marks, reasons, evidence and flags.
- F10. Edit any criterion mark. Add remarks. Re-run AI on a single submission.
- F11. For group submissions, optionally override marks per member.
- F12. Release marks for the whole assignment.

### 6.2 Student
- S1. Sign in with a `@tce.edu` Google account.
- S2. See published assignments grouped by subject, with deadlines.
- S3. Submit work. Resubmit any number of times before the deadline; the latest attempt counts.
- S4. Submit after the deadline with a penalty, until the hard cutoff if one is set.
- S5. Create or join a group for group assignments.
- S6. After release, see the total, the per-criterion marks, the late penalty line and the reason for each deduction.

### 6.3 Admin
- A1. Add, edit and deactivate users.
- A2. Create subjects and map faculty and students to them.
- A3. Bulk upload students by CSV.
- A4. View the audit log.

### 6.4 System
- Y1. At the deadline, close the assignment and queue one evaluation job per submission.
- Y2. Apply the late penalty as a separate step after AI scoring.
- Y3. Flag low-confidence or failed extractions for manual review.
- Y4. Never expose marks to students before release (enforced in the API).
- Y5. Record every score change in the audit log.

## 7. Business rules

1. Rubric maximum marks must sum to the assignment maximum before Save.
2. The evaluation uses the rubric as it stands at evaluation time. Each evaluation stores a `rubric_version`.
3. Late penalty: `penalty_percent = min(cap, per_day * days_late)`, where `days_late = ceil(hours_late / 24)`. Final mark = AI/faculty mark x (1 - penalty_percent / 100).
4. A group submission carries one set of marks for all members unless faculty override a member.
5. Students never see AI-specific wording unless the `show_ai_label` setting is switched on (default off).

## 8. Success criteria

- A faculty member can go from creating an assignment to releasing marks without developer help.
- On calibration samples, AI total marks are within 10 percent of faculty marks for at least 80 percent of submissions.
- Every deduction shown to a student has a stated reason.
- No student can read another student's work or any unreleased mark.

## 9. Risks

| Risk | Mitigation |
|---|---|
| AI marks inconsistent | Calibration on faculty-graded samples before pilot; faculty review of all marks |
| Scanned PDFs unreadable | OCR or vision fallback; flag for manual review |
| Free AI tier rate limits | Queue with retry and backoff; swappable provider |
| Google Form identity mismatch | Verified email collection; manual mapping queue |
| One-month timeline | Cut Google Form first if behind |

## 10. Open items

- AI provider choice and data-handling approval
- Similarity checks
- Coding assignment evaluation
- Hosting beyond local
- Whether to tell students AI assists evaluation
