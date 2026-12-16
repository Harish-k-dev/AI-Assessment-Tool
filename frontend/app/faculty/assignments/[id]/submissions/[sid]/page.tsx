'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { ErrorState } from '@/components/common/ErrorState';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { Button } from '@/components/ui/Button';
import {
  useApproveSubmission,
  usePatchCriterionScore,
  useSubmissionDetail,
} from '@/lib/queries/faculty';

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

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-xs text-muted-fg">
        <Link href="/faculty" className="hover:text-fg">
          Assignments
        </Link>
        <span className="mx-2">/</span>
        <Link href={`/faculty/assignments/${id}/evaluation`} className="hover:text-fg">
          Evaluation
        </Link>
        <span className="mx-2">/</span>
        <span className="text-fg">Submission</span>
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-fg">Submission review</h1>
          <p className="mt-1 text-xs text-muted-fg">
            Status: {sub.status} • Attempt {sub.attempt_no}
          </p>
        </div>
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

      {msg && (
        <div className="rounded-md border border-border bg-surface px-4 py-2 text-sm text-fg">
          {msg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-border bg-surface p-5">
          <h2 className="font-heading text-base font-semibold text-fg mb-3">
            Extracted submission text
          </h2>
          <pre className="whitespace-pre-wrap rounded-md border border-border bg-bg p-4 font-sans text-sm text-fg leading-relaxed max-h-[520px] overflow-y-auto">
            {sub.extracted_text || 'No extracted text available.'}
          </pre>
        </section>

        <section className="space-y-4">
          {scores.map((s) => (
            <div
              key={s.id}
              className="rounded-lg border border-border bg-surface p-4 space-y-2"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-medium text-sm text-fg">{s.criterion_name}</h3>
                <span className="text-xs text-muted-fg">Max {s.max_marks}</span>
              </div>
              <p className="text-xs text-muted-fg">{s.reason}</p>
              <div className="flex items-center justify-between pt-2 border-t border-border text-xs">
                <span className="text-muted-fg">
                  AI marks: <strong className="text-fg">{s.ai_marks}</strong>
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
                    className="w-20 rounded-md border border-border bg-bg px-2.5 py-1 text-sm text-fg"
                  />
                </div>
              </div>
            </div>
          ))}

          {markRow && (
            <div className="rounded-lg border border-border bg-surface p-4 text-sm space-y-1">
              <div className="flex justify-between text-muted-fg">
                <span>Raw total</span>
                <span>{markRow.raw_total}</span>
              </div>
              <div className="flex justify-between font-heading font-semibold text-fg pt-1 border-t border-border">
                <span>Final total</span>
                <span>{markRow.final_total}</span>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
