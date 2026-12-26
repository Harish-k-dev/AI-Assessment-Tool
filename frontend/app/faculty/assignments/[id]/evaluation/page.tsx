'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { CheckCheck, Download, Play } from 'lucide-react';
import { exportSubmissionsToExcelCsv } from '@/lib/export-csv';
import { ErrorState } from '@/components/common/ErrorState';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatMarks } from '@/format';
import {
  useAssignmentSubmissions,
  useBulkApprove,
  useFacultyAssignment,
  useStartEvaluation,
} from '@/lib/queries/faculty';
import type { SubmissionStatus } from '@/status';

export default function EvaluationDashboardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: assignment } = useFacultyAssignment(id);
  const { data: submissions = [], isLoading, isError, error, refetch } = useAssignmentSubmissions(id);
  const startEval = useStartEvaluation(id);
  const bulkApprove = useBulkApprove(id);
  const [banner, setBanner] = useState<string | null>(null);

  if (isLoading) return <CardSkeletonList count={3} />;
  if (isError) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : 'Unable to load submissions.'}
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-xs text-muted-fg">
        <Link href="/faculty" className="hover:text-fg">
          Assignments
        </Link>
        <span className="mx-2">/</span>
        <Link href={`/faculty/assignments/${id}`} className="hover:text-fg">
          {assignment?.title ?? 'Assignment'}
        </Link>
        <span className="mx-2">/</span>
        <span className="text-fg">Evaluation</span>
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-fg">Evaluation dashboard</h1>
          <p className="mt-1 text-sm text-muted-fg">{submissions.length} submissions</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={startEval.isPending}
            onClick={() =>
              startEval.mutate(undefined, {
                onSuccess: (res) => {
                  if (res.queued === 0 && res.marks.length === 0) {
                    setBanner('No submissions to evaluate.');
                  } else if (res.queued === 0) {
                    setBanner(
                      `All submissions are already evaluated (${res.marks.length} mark record(s)).`
                    );
                  } else {
                    const failNote = res.failed > 0 ? `, ${res.failed} failed` : '';
                    const firstErr = res.errors?.[0]?.message ? ` (${res.errors[0].message})` : '';
                    setBanner(
                      `Evaluation finished: ${res.completed} evaluated${failNote}${firstErr}. ${res.marks.length} mark record(s) ready.`
                    );
                  }
                },
                onError: (e) => setBanner(e instanceof Error ? e.message : 'Failed to start.'),
              })
            }
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            {startEval.isPending ? 'Running evaluation...' : 'Run evaluation'}
          </Button>
          <Button
            disabled={bulkApprove.isPending}
            onClick={() =>
              bulkApprove.mutate(undefined, {
                onSuccess: () => setBanner('Approved unflagged submissions.'),
                onError: (e) => setBanner(e instanceof Error ? e.message : 'Failed to approve.'),
              })
            }
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            Bulk approve
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={submissions.length === 0}
            onClick={() =>
              exportSubmissionsToExcelCsv(
                assignment?.title ?? 'assignment',
                assignment?.max_marks ?? 0,
                submissions
              )
            }
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export Excel
          </Button>
        </div>
      </div>

      {banner && (
        <div className="rounded-md border border-border bg-surface px-4 py-2.5 text-sm text-fg">
          {banner}
        </div>
      )}

      {submissions.length === 0 ? (
        <EmptyState
          title="No submissions yet"
          description="Students have not submitted work for this assignment yet."
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-bg text-xs text-muted-fg">
              <tr>
                <th className="px-4 py-3 font-medium">Student</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">AI total</th>
                <th className="px-4 py-3 font-medium">Final total</th>
                <th className="px-4 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {submissions.map((sub) => (
                <tr key={sub.id} className="hover:bg-bg/50">
                  <td className="px-4 py-3">
                    <div className="font-medium text-fg">
                      {sub.student_name ?? (sub.student_id ? sub.student_id.slice(0, 8) : 'Group submission')}
                    </div>
                    {sub.register_no && (
                      <span className="text-xs text-muted-fg">{sub.register_no}</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge kind="submission" status={sub.status as SubmissionStatus} />
                  </td>
                  <td className="px-4 py-3 text-fg tabular-nums">{formatMarks(sub.ai_total)}</td>
                  <td className="px-4 py-3 font-medium text-fg tabular-nums">
                    {formatMarks(sub.final_total)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/faculty/assignments/${id}/submissions/${sub.id}`}>
                      <Button variant="outline" size="sm">
                        View submission
                      </Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
