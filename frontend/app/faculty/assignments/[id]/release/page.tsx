'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, Download, Send } from 'lucide-react';
import { ErrorState } from '@/components/common/ErrorState';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { Button } from '@/components/ui/Button';
import { exportSubmissionsToExcelCsv } from '@/lib/export-csv';
import {
  useAssignmentSubmissions,
  useFacultyAssignment,
  useReleaseMarks,
  useReleaseSummary,
} from '@/lib/queries/faculty';

export default function ReleaseMarksPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: assignment } = useFacultyAssignment(id);
  const { data: submissions = [] } = useAssignmentSubmissions(id);
  const { data: summary, isLoading, isError, error, refetch } = useReleaseSummary(id);
  const release = useReleaseMarks(id);
  const [released, setReleased] = useState(false);

  if (isLoading) return <CardSkeletonList count={2} />;
  if (isError || !summary) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : 'Unable to load release summary.'}
        onRetry={() => refetch()}
      />
    );
  }

  const total = summary.total_submissions ?? 0;
  const approved = summary.approved_count ?? 0;
  const unreviewed = summary.unreviewed_count ?? 0;

  return (
    <div className="space-y-6 max-w-3xl">
      <nav aria-label="Breadcrumb" className="text-xs text-muted-fg">
        <Link href="/faculty" className="hover:text-fg">
          Assignments
        </Link>
        <span className="mx-2">/</span>
        <Link href={`/faculty/assignments/${id}`} className="hover:text-fg">
          Assignment
        </Link>
        <span className="mx-2">/</span>
        <span className="text-fg">Release marks</span>
      </nav>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-2xl font-semibold text-fg">Release marks</h1>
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

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-lg border border-border bg-surface p-5">
          <span className="text-xs text-muted-fg block">Total submissions</span>
          <span className="mt-1 block font-heading text-2xl font-semibold text-fg">{total}</span>
        </div>
        <div className="rounded-lg border border-border bg-surface p-5">
          <span className="text-xs text-muted-fg block">Approved</span>
          <span className="mt-1 block font-heading text-2xl font-semibold text-success">{approved}</span>
        </div>
        <div className="rounded-lg border border-border bg-surface p-5">
          <span className="text-xs text-muted-fg block">Unreviewed</span>
          <span className="mt-1 block font-heading text-2xl font-semibold text-warning">{unreviewed}</span>
        </div>
      </div>

      {unreviewed > 0 && !released && (
        <div className="flex items-start gap-3 rounded-lg border border-border bg-surface p-4 text-sm text-fg">
          <AlertTriangle className="h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
          <p>{unreviewed} submissions are not yet approved. Approve all submissions before releasing marks.</p>
        </div>
      )}

      {released ? (
        <div className="rounded-lg border border-border bg-surface p-5 space-y-3">
          <p className="text-sm font-medium text-fg">Marks released to students.</p>
          <Link href={`/faculty/assignments/${id}`}>
            <Button variant="outline">Back to assignment</Button>
          </Link>
        </div>
      ) : (
        <Button
          disabled={release.isPending || unreviewed > 0}
          onClick={() => release.mutate(undefined, { onSuccess: () => setReleased(true) })}
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          Release marks to students
        </Button>
      )}
    </div>
  );
}
