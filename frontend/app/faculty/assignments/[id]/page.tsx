'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { Edit, Play, Send, UploadCloud } from 'lucide-react';
import { ErrorState } from '@/components/common/ErrorState';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { Button } from '@/components/ui/Button';
import { DeadlineChip } from '@/components/ui/DeadlineChip';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDateTime, formatMarks, humanizeAssignmentType } from '@/format';
import { useFacultyAssignment, usePublishAssignment } from '@/lib/queries/faculty';

export default function AssignmentOverviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: assignment, isLoading, isError, error, refetch } = useFacultyAssignment(id);
  const publishMutation = usePublishAssignment(id);
  const [publishError, setPublishError] = useState<string | null>(null);

  if (isLoading) return <CardSkeletonList count={2} />;
  if (isError || !assignment) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : 'Unable to load assignment.'}
        onRetry={() => refetch()}
      />
    );
  }

  async function handlePublish() {
    setPublishError(null);
    try {
      await publishMutation.mutateAsync(undefined);
    } catch (err) {
      setPublishError(err instanceof Error ? err.message : 'Unable to publish assignment.');
    }
  }

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-xs text-muted-fg">
        <Link href="/faculty" className="hover:text-fg">
          Assignments
        </Link>
        <span className="mx-2">/</span>
        <span className="text-fg">{assignment.title}</span>
      </nav>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-fg">{assignment.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <StatusBadge status={assignment.status} />
            {assignment.deadline &&
              assignment.status !== 'EVALUATING' &&
              assignment.status !== 'MARKS_RELEASED' && (
                <DeadlineChip iso={assignment.deadline} />
              )}
            <span className="text-sm text-muted-fg">
              Max {formatMarks(assignment.max_marks)} marks
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {assignment.status === 'SAVED' && (
            <Button
              type="button"
              disabled={publishMutation.isPending}
              onClick={handlePublish}
            >
              <UploadCloud className="h-4 w-4" aria-hidden="true" />
              {publishMutation.isPending ? 'Publishing...' : 'Publish'}
            </Button>
          )}
          <Link href={`/faculty/assignments/${assignment.id}/edit`}>
            <Button variant="outline">
              <Edit className="h-4 w-4" aria-hidden="true" />
              Edit
            </Button>
          </Link>
          <Link href={`/faculty/assignments/${assignment.id}/evaluation`}>
            <Button variant={assignment.status === 'SAVED' ? 'outline' : 'primary'}>
              <Play className="h-4 w-4" aria-hidden="true" />
              Evaluation
            </Button>
          </Link>
          <Link href={`/faculty/assignments/${assignment.id}/release`}>
            <Button variant="outline">
              <Send className="h-4 w-4" aria-hidden="true" />
              Release marks
            </Button>
          </Link>
        </div>
      </div>

      {publishError && (
        <div
          role="alert"
          className="rounded-md border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {publishError}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-border bg-surface p-5 space-y-3">
          <h2 className="font-heading text-base font-semibold text-fg">Details</h2>
          <p className="text-sm text-muted-fg">{assignment.core_idea || assignment.instructions || 'No description.'}</p>
          <dl className="grid grid-cols-2 gap-3 pt-2 text-sm">
            <div>
              <dt className="text-xs text-muted-fg">Type</dt>
              <dd className="font-medium text-fg">{humanizeAssignmentType(assignment.type)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-fg">Deadline</dt>
              <dd className="font-medium text-fg">{formatDateTime(assignment.deadline)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-fg">Late penalty</dt>
              <dd className="font-medium text-fg">
                {Number(assignment.late_penalty_per_day) === 0
                  ? 'No late penalty'
                  : `${formatMarks(assignment.late_penalty_per_day)} marks/day`}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-fg">Mode</dt>
              <dd className="font-medium text-fg">
                {assignment.is_group ? `Group (max ${assignment.max_group_size})` : 'Individual'}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-lg border border-border bg-surface p-5 space-y-3">
          <h2 className="font-heading text-base font-semibold text-fg">Rubric</h2>
          {assignment.criteria.length === 0 ? (
            <p className="text-xs text-muted-fg">No rubric criteria configured yet.</p>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {assignment.criteria.map((c) => (
                <li key={c.id} className="flex items-center justify-between py-2">
                  <span className="text-fg">{c.name}</span>
                  <span className="font-medium text-muted-fg">{c.max_marks} marks</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
