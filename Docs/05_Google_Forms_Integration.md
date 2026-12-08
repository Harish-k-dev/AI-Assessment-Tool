# Google Forms Integration

Faculty can create an assignment of type Google Form. Students answer the form in Google; the platform imports responses after the deadline and scores them.

Verify scope names, field names and limits against the current Google Forms API reference before building.

## 1. What the API can and cannot do

| Can | Cannot |
|---|---|
| Read a form's questions and settings | Close a form at a time (faculty set the form's own limits, or the platform ignores responses after the deadline) |
| List responses with timestamps | Make students sign in with a college account (the form setting must be switched on by faculty) |
| Read quiz scores that Google already calculated, for forms in quiz mode | Edit student responses |

## 2. Faculty setup (shown as a checklist in the wizard)

1. Create the form in Google Forms with a TCE account.
2. Settings, Responses: switch on **Collect email addresses (Verified)**. Without it students cannot be matched reliably.
3. Optional: switch on **Make this a quiz** and set answer keys and points for objective questions.
4. In the wizard, paste the form link and select **Connect Google** if not yet connected.

## 3. OAuth for faculty

- Scopes: `https://www.googleapis.com/auth/forms.body.readonly` and `https://www.googleapis.com/auth/forms.responses.readonly`. Read only.
- Flow: faculty selects Connect Google, the backend starts an authorisation-code flow with `access_type=offline`, stores the refresh token encrypted in `google_tokens`, and redirects back to the wizard.
- Endpoints (additions to the API Specification):

| Method | Path | Description |
|---|---|---|
| GET | /integrations/google/connect | Returns the Google consent URL |
| GET | /integrations/google/callback | Handles the redirect, stores the token |
| GET | /integrations/google/status | `{ connected: bool }` |
| POST | /assignments/{id}/gform/link | Validates the link and reads the form structure (existing endpoint) |
| GET | /assignments/{id}/gform/unmatched | Responses that did not match a student |
| POST | /gform-unmatched/{id}/resolve | Body `{ student_id }` |

- Google sign-in for the app (identity) and the Forms connection (data access) are separate. Students never connect Google data.

## 4. Linking a form

`POST /assignments/{id}/gform/link` with `{ form_url }`:
1. Extract the form id from the URL.
2. Call `forms.get`. If it fails with 403 or 404, return a clear message: the faculty account must have access to the form.
3. Read the question list. Store in `assignments.config_json`:

```json
{
  "gform": {
    "form_id": "abc123",
    "email_collection_verified": true,
    "is_quiz": true,
    "questions": [
      { "question_id": "q1", "title": "Define a stack", "kind": "OPEN", "max": 5,
        "reference_answer": "...", "guide": "..." },
      { "question_id": "q2", "title": "Time complexity of binary search", "kind": "OBJECTIVE",
        "max": 2, "correct": ["O(log n)"] }
    ]
  }
}
```

4. Faculty complete the missing parts in the wizard: marks per question, reference answers and scoring guides for open questions, correct answers for objective questions when the form is not in quiz mode.
5. Warn when verified email collection is off.

The rubric for a Google Form assignment is the list of questions, so the wizard's rubric step shows them as criteria with marks. The total must still equal the assignment maximum.

## 5. Import task: `import_gform(assignment_id)`

Runs at the scheduler step, before evaluation.

1. Load the faculty member's refresh token and build a credentials object. If the token is revoked, set the assignment to a state the dashboard shows as "Google connection needs renewing" and notify faculty. Do not evaluate.
2. List all responses (`forms.responses.list`, following page tokens).
3. For each response:
   - Skip if `response_id` already exists in `submissions.gform_response_id` (the unique index also protects this).
   - Take `respondentEmail`. If missing or not matching an enrolled student's email, insert into `gform_unmatched` and continue.
   - Use the response's last submitted time as `submitted_at`. Compute `is_late` and `hours_late`. If later than the hard cutoff, skip it and record it as rejected in the import summary.
   - If the student has several responses (form allows editing or multiple), keep the latest by time.
   - Insert a submission with `gform_response_id`, status SUBMITTED, and the answers saved as JSON in `extracted_text`.
4. Save an import summary (counts) in `config_json.gform.last_import` and show it on the evaluation dashboard.
5. Queue evaluation jobs for the new submissions.

Group assignments are not supported for Google Form type in v1.

## 6. Scoring: `GFormEvaluator`

| Question kind | Method |
|---|---|
| OBJECTIVE, quiz mode on | Use Google's own grade for that answer if present |
| OBJECTIVE, otherwise | Compare normalised answers with `correct`. Case-insensitive, trimmed. For checkbox questions, all correct options and no wrong ones earn full marks. No partial marks in v1 |
| OPEN | LLM with the Google Form open-text prompt: reference answer, guide, max marks. One call per open question, or one call with all open questions to save requests |

Output is converted into `criterion_scores` the same way as other types: one row per question, with a reason ("Correct answer" or "Expected X but answered Y") and the student's answer as evidence. Objective rows have confidence 1.0 and are never flagged. Open rows follow the normal confidence rules.

The normalizer is used for the LLM part only; objective scores are computed in code.

## 7. Edge cases

| Case | Behaviour |
|---|---|
| Email not collected | All responses go to the unmatched queue; faculty see a banner explaining why |
| Student used a personal email | Unmatched; faculty resolve manually |
| Student did not respond | No submission, shown as "Not submitted" in counts |
| Form edited after responses | Question ids may change; show a warning at import and flag affected rows |
| Very many responses | Page through results; the import is idempotent so it can be re-run |
| Faculty re-run import | `POST /assignments/{id}/gform/import` (faculty only) imports new responses only |

## 8. Tests

- Matching responses to students by email, including case differences.
- Duplicate response id is skipped.
- Latest response per student wins.
- Late response gets a correct penalty. Response after cutoff is rejected.
- Objective scoring for single and checkbox questions.
- Revoked token path.

Use a recorded sample of Forms API JSON in `tests/fixtures/` so tests do not call Google.
