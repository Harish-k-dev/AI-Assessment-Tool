# Testing and Seed Data

## 1. What is provided

`tests/` contains 25 passing tests for the pure logic:

| File | Covers |
|---|---|
| `test_penalty.py` | Hours and days late, cap, spec example (20 becomes 19.00), rounding, hard cutoff |
| `test_state.py` | Valid and invalid transitions, save validation |
| `test_normalizer.py` | Totals computed in code, clamping, half-mark rounding, missing criteria, empty reasons, fabricated evidence, low confidence, manual review rules |
| `test_extract_storage.py` | Scan detection, storage round trip, path traversal blocked |

Run with `pytest`. These need no database.

## 2. Tests to write (API and database)

Use a separate test database and a `TestClient` with a fixture that signs in as each role.

**Visibility and permissions (highest priority)**

| Test | Expected |
|---|---|
| Student requests a DRAFT or SAVED assignment | 404 |
| Student requests result before release | 403 `NOT_RELEASED` |
| Student requests another student's submission | 404 or 403 |
| Student calls any review or release endpoint | 403 |
| Faculty opens another subject's assignment | 403 |
| Result response contains no `ai_marks`, `confidence` or `flagged` | Pass |
| Non-TCE or unmapped Google account | 403 `NOT_ALLOWED` |

**Assignment lifecycle**

| Test | Expected |
|---|---|
| Save with rubric total mismatch | 400 with problem listed |
| Publish from DRAFT | 409 `INVALID_TRANSITION` |
| Rubric change increments `rubric_version` | Pass |
| Removing a scored criterion | 409 `RUBRIC_IN_USE` |

**Submissions**

| Test | Expected |
|---|---|
| Resubmit before deadline | Attempt 2 is latest, attempt 1 not |
| Submit after deadline within cutoff | Accepted, `is_late` true, hours correct |
| Submit after cutoff | 409 `SUBMISSIONS_CLOSED` |
| Two simultaneous uploads | One latest only |
| Wrong file type, oversized file, fake PDF | 415, 413, 415 |
| Group assignment without group | 409 `GROUP_REQUIRED` |
| Student in two groups for one assignment | Blocked |

**Evaluation and marks**

| Test | Expected |
|---|---|
| Scheduler runs twice | One job per submission |
| Provider returns invalid JSON then valid | Repair prompt used, result saved |
| Provider fails 3 times | EVAL_FAILED, assignment still reaches EVALUATED |
| Scanned file without OCR | NEEDS_MANUAL |
| Faculty edits a criterion | `final_marks` changes, `ai_marks` does not, audit row written, totals recalculated |
| Group marks with a member override | Override survives recalculation |
| Release | `released_at` set, notifications created, student can read result |
| Edit after release | Row hidden again until re-release |

Use `FakeProvider` for all evaluation tests so no network or API key is needed.

## 3. Test configuration

- `pytest.ini`: `testpaths = tests`, markers `unit` and `db`.
- Database tests run against `tce_assignments_test`, created from `schema.sql` and `schema_additions.sql`, with each test in a rolled-back transaction.
- Time-dependent logic receives the clock as an argument so tests do not wait.

## 4. Seed data (`python -m app.seed`)

| Item | Count and detail |
|---|---|
| Admin | 1 (from `--admin` argument) |
| Faculty | 2 |
| Students | 100, `student001@tce.edu` to `student100@tce.edu` for local testing, replaced by real data later |
| Subjects | 2, each with one faculty and all students enrolled |
| Assignments | Written (PUBLISHED, deadline in 2 days), Report (EVALUATED with fake results), Google Form (DRAFT), Group Report (PUBLISHED) |
| Rubrics | 4 criteria each, summing to the assignment maximum |
| Submissions | 10 sample PDFs and 5 sample DOCX in `samples/`, including one blank, one off-topic, one with injected instructions, one scanned |
| Groups | 5 groups of 3 for the group assignment |

Local sign-in for development: if `ENV=local`, expose `POST /auth/dev-login` that accepts an email from `users` without Google. This endpoint must not exist when `ENV` is anything else, and a test checks that.

## 5. Calibration data

Faculty supply 20 to 30 graded submissions per subject. Store them outside the repository, anonymised: file plus faculty marks per criterion in a CSV. Use the calibration harness described in the Evaluation Engine document.

## 6. Quality gates before the pilot

1. All unit and API tests pass.
2. Visibility tests pass.
3. Calibration: at least 80 percent of totals within 10 percent of faculty marks.
4. Injection document scores unaffected.
5. A full run with 100 seeded submissions completes without manual steps.
