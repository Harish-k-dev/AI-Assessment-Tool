# Evaluation Engine Implementation

Implements the Rubric and Evaluation Spec. Provided code: `normalizer.py`, `extract/pdf.py`, `providers/base.py`, `providers/gemini.py`.

## 1. Task: `evaluate_submission(submission_id)`

```
1. Load submission, assignment, rubric (current), samples.
2. Skip if the submission is not is_latest.
3. Mark evaluation RUNNING; submission EVALUATING.
4. Extract text (section 2). Save extracted_text and extraction_quality.
5. If quality is FAILED: save NEEDS_MANUAL with reason and stop.
6. Build the prompt (Prompt Library) with the evaluator for the type.
7. Call provider.generate_json (timeout 90 seconds).
8. normalize(raw, rubric, text, quality). On InvalidModelOutput, send the repair prompt once, then normalize again.
9. Save evaluation row (provider, model, prompt version, raw output) and criterion_scores (ai_marks = final_marks).
10. Set submission AI_EVALUATED, or NEEDS_MANUAL if result.needs_manual.
11. Create marks rows (marks service).
12. finish_if_done(assignment_id).
```

Failures:
- Network errors, rate limits and timeouts raise a retryable exception. Celery retries 3 times with delays 30 s, 120 s, 600 s (`autoretry_for`, `retry_backoff`).
- After the last retry set the evaluation FAILED with the error text and the submission EVAL_FAILED, then call `finish_if_done`.
- Invalid output after the repair attempt counts as a failure.
- The task must be safe to run twice: step 3 uses a conditional update, and the unique index `one_active_eval` blocks duplicates.

Celery settings: `task_acks_late = True`, `worker_prefetch_multiplier = 1`, `task_time_limit = 300`.

## 2. Text extraction

| Type | Function | Notes |
|---|---|---|
| PDF | `extract_pdf(path)` (provided) | Returns text and quality. `PARTIAL` means probably scanned |
| Scanned PDF | `ocr_pdf(path)` | `pdf2image.convert_from_path(path, dpi=200)` then `pytesseract.image_to_string` per page, limited to 30 pages. Re-classify the result. Requires the Tesseract binary installed locally |
| DOCX | `extract_docx(path)` | Paragraphs with style names so headings can be detected; tables flattened to text rows |
| Samples | Same functions, run once at upload, saved in `sample_documents.extracted_text` |

If OCR is not installed, a `PARTIAL` PDF becomes NEEDS_MANUAL with the reason "Scanned document, no OCR available". Handwriting quality is not guaranteed; flag short or low-confidence OCR output.

## 3. Report structure facts (Report type)

Computed in code from the DOCX or PDF text:
- Headings found (DOCX heading styles; PDF lines that are short, title case or numbered).
- Word count.
- References detected: lines after a heading named References, Bibliography or Works cited; count of numbered or bracketed entries.
- Figures or tables: DOCX inline shapes and tables; PDF lines starting with "Figure" or "Table".

These facts go in the DOCUMENT FACTS block. Rubric criteria about structure rely on them.

## 4. Prompt building

- Load prompt files from `evaluation/prompts/` by version, for example `written_v1.txt`.
- Substitute placeholders. Escape any `</student_submission>` found in student text by replacing it with `[removed]` so a student cannot close the tag.
- Truncate very long text: if over 60,000 characters keep the first 45,000 and last 10,000 with a marker, and add a note for the reviewer. Flag the submission.
- Include samples only when present and keep total prompt size under the model limit.
- Record `prompt_version` inside `raw_output_json`.

## 5. Evaluator classes

```python
class Evaluator(Protocol):
    def evaluate(self, ctx: EvalContext) -> NormalizedResult: ...
```

`EvalContext` holds the assignment, rubric list, extracted text, extraction quality, samples and the provider.

| Class | Behaviour |
|---|---|
| `WrittenEvaluator` | One model call for all criteria |
| `ReportEvaluator` | Adds structure facts, then the same call |
| `GFormEvaluator` | See the Google Forms document |

One call per submission, not one per criterion. This is cheaper, faster and fits free tier limits.

## 6. Provider rate limits (free tier)

- Celery task `rate_limit="10/m"` as a starting point; read the limits for the chosen model and set the value below them.
- 429 and quota errors are retryable with backoff.
- For 100 students and one call each, an assignment evaluates in roughly 10 to 15 minutes at that rate. The evaluation dashboard shows progress.
- Keep the provider behind `LLMProvider` so the model or vendor can change by configuration.

## 7. Group submissions

One evaluation for the group's single submission. `create_marks_for_submission` writes a marks row for every member.

## 8. Late submissions after evaluation started

The submit service queues an evaluation for that single submission. After it finishes, if the assignment is already EVALUATED, notify faculty "1 new late submission to review" and keep the assignment status. If the assignment is MARKS_RELEASED, the late marks are not visible until faculty release again.

## 9. Observability

Log per evaluation: submission id, assignment id, provider, model, prompt version, duration, token counts if returned, outcome. Do not log document text or prompts.

Admin endpoint for the pilot: `GET /internal/evaluations/stats` returns counts by status, average duration and failure reasons.

## 10. Calibration harness

`python -m app.calibrate --assignment <id> --graded graded.csv` runs the evaluator on submissions listed in `graded.csv` (columns: submission_file, criterion scores, total), then prints:
- Mean absolute error per criterion and in total.
- Share of totals within 10 percent.
- The five largest disagreements with the reasons the model gave.

Results are saved to `docs/calibration/{date}_{prompt_version}.md`.
