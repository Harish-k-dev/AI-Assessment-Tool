'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, Check, Download, ExternalLink, RefreshCw, ShieldAlert } from 'lucide-react';
import { ErrorState } from '@/components/common/ErrorState';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDateTime } from '@/format';
import {
  submissionFileUrl,
  useApproveSubmission,
  usePatchCriterionScore,
  useReEvaluateSubmission,
  useSubmissionDetail,
} from '@/lib/queries/faculty';
import type { SubmissionStatus } from '@/status';

export default function SubmissionReviewPage({
  params,
}: {
  params: Promise<{ id: string; sid: string }>;
}) {
  const { id, sid } = use(params);
  const { data: sub, isLoading, isError, error, refetch } = useSubmissionDetail(sid);
  const patchScore = usePatchCriterionScore(sid);
  const approve = useApproveSubmission(id, sid);
  const reEvaluate = useReEvaluateSubmission(id, sid);
  const [msg, setMsg] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'document' | 'text'>('document');

  if (isLoading) return <CardSkeletonList count={3} />;
  if (isError || !sub) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : 'Unable to load submission.'}
        onRetry={() => refetch()}
      />
    );
  }

  const scores = sub.evaluation?.scores ?? [];
  const markRow = sub.marks?.[0];
  const fileUrl = sub.file_path ? submissionFileUrl(sub.id) : null;
  const isPdf = Boolean(sub.file_path?.toLowerCase().endsWith('.pdf'));
  const isEmptyDoc = sub.extraction_quality === 'EMPTY';
  const evalFailed = sub.evaluation?.status === 'FAILED' || sub.status === 'EVAL_FAILED';
  const canApprove = !isEmptyDoc && !evalFailed && scores.length > 0 && sub.status !== 'RELEASED';
  const approveBlockReason = isEmptyDoc
    ? 'Cannot approve an empty document submission.'
    : evalFailed
      ? 'Cannot approve a failed evaluation. Retry evaluation first.'
      : scores.length === 0
        ? 'No evaluated criterion scores yet.'
        : undefined;

  return (
    <div className="space-y-6 pb-16">
      <nav aria-label="Breadcrumb" className="text-xs text-muted-fg">
        <Link href="/faculty" className="hover:text-fg">
          Assignments
        </Link>
        <span className="mx-2">/</span>
        <Link href={`/faculty/assignments/${id}/evaluation`} className="hover:text-fg">
          Submissions
        </Link>
        <span className="mx-2">/</span>
        <span className="text-fg">Review</span>
      </nav>

      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-secondary">
            Submission review
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-fg">
            <StatusBadge kind="submission" status={sub.status as SubmissionStatus} />
            <span className="tabular-nums">Attempt {sub.attempt_no}</span>
            <span className="tabular-nums">Submitted {formatDateTime(sub.submitted_at)}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {fileUrl && (
            <a href={fileUrl} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" size="sm">
                {isPdf ? (
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Download className="h-4 w-4" aria-hidden="true" />
                )}
                {isPdf ? 'Open PDF' : 'Download file'}
              </Button>
            </a>
          )}
          <Button
            variant="outline"
            size="sm"
            disabled={reEvaluate.isPending}
            onClick={() =>
              reEvaluate.mutate(undefined, {
                onSuccess: (res) => {
                  if (res.status === 'DONE') {
                    setMsg('Evaluation completed successfully.');
                  } else {
                    setMsg(res.error || 'Evaluation failed. Check the error banner below.');
                  }
                },
                onError: (e) => setMsg(e instanceof Error ? e.message : 'Failed to retry evaluation.'),
              })
            }
          >
            <RefreshCw className={`h-4 w-4 ${reEvaluate.isPending ? 'animate-spin' : ''}`} aria-hidden="true" />
            {reEvaluate.isPending ? 'Evaluating...' : evalFailed ? 'Retry evaluation' : 'Re-evaluate'}
          </Button>
          <Button
            size="sm"
            disabled={approve.isPending || !canApprove}
            title={approveBlockReason}
            onClick={() =>
              approve.mutate(undefined, {
                onSuccess: () => setMsg('Submission approved.'),
                onError: (e) => setMsg(e instanceof Error ? e.message : 'Failed to approve.'),
              })
            }
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            Approve
          </Button>
        </div>
      </header>

      {msg && (
        <div
          role="status"
          className="rounded-md border border-border bg-surface px-4 py-2.5 text-sm text-fg"
        >
          {msg}
        </div>
      )}

      {evalFailed && sub.evaluation?.error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Evaluation failed</p>
            <p className="mt-0.5 text-fg">{sub.evaluation.error}</p>
          </div>
        </div>
      )}

      {sub.evaluation?.injection_warning && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-sm text-fg"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
          <div>
            <p className="font-semibold text-warning">Prompt-injection warning</p>
            <p className="mt-0.5">{sub.evaluation.injection_warning}</p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <section className="rounded-lg border border-border bg-surface p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-base font-semibold text-secondary">
              Submitted document
            </h2>
            {isPdf && fileUrl && (
              <div className="inline-flex rounded-md border border-border bg-bg p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setViewMode('document')}
                  className={`rounded-sm px-2.5 py-1 font-medium transition-colors ${
                    viewMode === 'document'
                      ? 'bg-primary text-primary-fg'
                      : 'text-muted-fg hover:text-fg'
                  }`}
                >
                  PDF preview
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('text')}
                  className={`rounded-sm px-2.5 py-1 font-medium transition-colors ${
                    viewMode === 'text'
                      ? 'bg-primary text-primary-fg'
                      : 'text-muted-fg hover:text-fg'
                  }`}
                >
                  Extracted text
                </button>
              </div>
            )}
          </div>

          {isPdf && fileUrl && viewMode === 'document' ? (
            <iframe
              src={fileUrl}
              title="Student submitted PDF"
              className="h-[560px] w-full rounded-md border border-border bg-bg"
            />
          ) : (
            <pre className="whitespace-pre-wrap rounded-md border border-border bg-bg p-4 font-body text-sm text-fg leading-relaxed max-h-[560px] overflow-y-auto">
              {sub.extracted_text ||
                (fileUrl
                  ? 'Extracted text appears after evaluation runs. Open or download the file above to inspect it.'
                  : 'No submission file available.')}
            </pre>
          )}
        </section>

        <section aria-labelledby="scores-heading" className="rounded-lg border border-border bg-surface overflow-hidden">
          <div className="border-b border-border bg-bg px-5 py-3">
            <h2 id="scores-heading" className="font-heading text-sm font-semibold text-secondary">
              Criterion scores
            </h2>
          </div>

          {scores.length === 0 ? (
            <div className="p-5 text-sm text-muted-fg">
              {evalFailed
                ? (sub.evaluation?.error || 'Evaluation failed. Use Retry evaluation above to try again.')
                : <>No scores yet. Return to Submissions and click <strong className="text-fg">Run evaluation</strong>.</>}
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {scores.map((s) => (
                <li
                  key={s.id}
                  className={`p-5 space-y-2.5 ${
                    s.flagged ? 'border-l-4 border-l-warning bg-warning/5' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <h3 className="font-medium text-sm text-fg">{s.criterion_name}</h3>
                      {s.flagged ? (
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-warning">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            Flagged for review
                          </span>
                          {s.flag_reason ? (
                            <p className="text-xs text-muted-fg">{s.flag_reason}</p>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                    <span className="text-xs text-muted-fg tabular-nums">
                      Max {s.max_marks}
                    </span>
                  </div>

                  <p className="text-sm text-muted-fg leading-relaxed">{s.reason}</p>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border text-xs">
                    <span className="text-muted-fg">
                      AI draft: <strong className="text-fg tabular-nums">{s.ai_marks}</strong>
                    </span>
                    <div className="flex items-center gap-2">
                      <label htmlFor={`score-${s.id}`} className="font-medium text-fg">
                        Final mark
                      </label>
                      <input
                        id={`score-${s.id}`}
                        type="number"
                        min={0}
                        max={Number(s.max_marks)}
                        defaultValue={Number(s.final_marks)}
                        onBlur={(e) =>
                          patchScore.mutate({ scoreId: s.id, final_marks: Number(e.target.value) })
                        }
                        className="w-20 rounded-md border border-border bg-bg px-2.5 py-1 text-sm text-fg tabular-nums"
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {markRow && (
        <div className="sticky bottom-0 z-20 rounded-lg border border-border bg-surface px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm">
            <span className="text-muted-fg">
              Raw total:{' '}
              <strong className="text-fg tabular-nums">{markRow.raw_total}</strong>
            </span>
            <span className="font-heading font-semibold text-secondary">
              Final total:{' '}
              <span className="text-lg text-primary tabular-nums">{markRow.final_total}</span>
            </span>
          </div>
          <Button
            size="sm"
            disabled={approve.isPending}
            onClick={() =>
              approve.mutate(undefined, {
                onSuccess: () => setMsg('Submission approved.'),
                onError: (e) => setMsg(e instanceof Error ? e.message : 'Failed to approve.'),
              })
            }
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            Approve submission
          </Button>
        </div>
      )}
    </div>
  );
}
