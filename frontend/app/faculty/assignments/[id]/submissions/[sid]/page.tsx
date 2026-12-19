'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { Check, Download, ExternalLink, FileText } from 'lucide-react';
import { ErrorState } from '@/components/common/ErrorState';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDateTime } from '@/format';
import {
  submissionFileUrl,
  useApproveSubmission,
  usePatchCriterionScore,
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

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-xs text-muted-fg">
        <Link href="/faculty" className="hover:text-fg">
          Assignments
        </Link>
        <span className="mx-2">/</span>
        <Link href={`/faculty/assignments/${id}/evaluation`} className="hover:text-fg">
          Submissions & evaluation
        </Link>
        <span className="mx-2">/</span>
        <span className="text-fg">Submission</span>
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-fg">Submission review</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-muted-fg">
            <StatusBadge kind="submission" status={sub.status as SubmissionStatus} />
            <span>Attempt #{sub.attempt_no}</span>
            <span>Submitted {formatDateTime(sub.submitted_at)}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {fileUrl && (
            <a href={fileUrl} target="_blank" rel="noopener noreferrer">
              <Button variant="outline">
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
      </div>

      {msg && (
        <div className="rounded-md border border-border bg-surface px-4 py-2 text-sm text-fg">
          {msg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-border bg-surface p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading text-base font-semibold text-fg flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
              Submitted document
            </h2>
            {isPdf && fileUrl && (
              <div className="inline-flex rounded-md border border-border bg-bg p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setViewMode('document')}
                  className={`rounded px-2.5 py-1 font-medium transition-colors ${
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
                  className={`rounded px-2.5 py-1 font-medium transition-colors ${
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
              className="h-[540px] w-full rounded-md border border-border bg-bg"
            />
          ) : (
            <pre className="whitespace-pre-wrap rounded-md border border-border bg-bg p-4 font-sans text-sm text-fg leading-relaxed max-h-[540px] overflow-y-auto">
              {sub.extracted_text ||
                (fileUrl
                  ? 'Extracted text will appear after evaluation runs. Use the Open PDF / Download file button above to inspect the submitted document.'
                  : 'No submission file available.')}
            </pre>
          )}
        </section>

        <section className="space-y-4">
          {scores.length === 0 && (
            <div className="rounded-lg border border-border bg-surface p-5 text-sm text-muted-fg">
              No evaluation scores yet. Return to the Submissions & evaluation view and click{' '}
              <strong className="text-fg">Run evaluation</strong> to score this submission.
            </div>
          )}

          {scores.map((s) => (
            <div
              key={s.id}
              className="rounded-lg border border-border bg-surface p-4 space-y-2"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-medium text-sm text-fg">{s.criterion_name}</h3>
                <span className="text-xs text-muted-fg tabular-nums">Max {s.max_marks}</span>
              </div>
              <p className="text-xs text-muted-fg">{s.reason}</p>
              <div className="flex items-center justify-between pt-2 border-t border-border text-xs">
                <span className="text-muted-fg">
                  AI marks: <strong className="text-fg tabular-nums">{s.ai_marks}</strong>
                </span>
                <div className="flex items-center gap-2">
                  <label htmlFor={`score-${s.id}`} className="font-medium text-fg">
                    Final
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
            </div>
          ))}

          {markRow && (
            <div className="rounded-lg border border-border bg-surface p-4 text-sm space-y-1">
              <div className="flex justify-between text-muted-fg">
                <span>Raw total</span>
                <span className="tabular-nums">{markRow.raw_total}</span>
              </div>
              <div className="flex justify-between font-heading font-semibold text-fg pt-1 border-t border-border">
                <span>Final total</span>
                <span className="tabular-nums">{markRow.final_total}</span>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
