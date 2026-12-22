'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Download, Edit, Eye, Play, Send, Trash2, UploadCloud } from 'lucide-react';
import { exportSubmissionsToExcelCsv } from '@/lib/export-csv';
import { ErrorState } from '@/components/common/ErrorState';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DeadlineChip } from '@/components/ui/DeadlineChip';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDateTime, formatMarks, humanizeAssignmentType } from '@/format';
import {
  useAssignmentSubmissions,
  useDeleteAssignment,
  useFacultyAssignment,
  usePublishAssignment,
} from '@/lib/queries/faculty';
import type { SubmissionStatus } from '@/status';

export default function AssignmentOverviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { data: assignment, isLoading, isError, error, refetch } = useFacultyAssignment(id);
  const { data: submissions = [], isLoading: subsLoading } = useAssignmentSubmissions(id);
  const publishMutation = usePublishAssignment(id);
  const deleteMutation = useDeleteAssignment();
  const [publishError, setPublishError] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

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
              <Eye className="h-4 w-4" aria-hidden="true" />
              View submissions ({submissions.length})
            </Button>
          </Link>
          <Link href={`/faculty/assignments/${assignment.id}/evaluation`}>
            <Button variant="outline">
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
          <Button
            type="button"
            variant="outline"
            disabled={subsLoading || submissions.length === 0}
            onClick={() =>
              exportSubmissionsToExcelCsv(assignment.title, assignment.max_marks, submissions)
            }
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export Excel
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setDeleteError(null);
              setConfirmDeleteOpen(true);
            }}
            className="border-danger/30 text-danger hover:bg-danger/10"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Delete
          </Button>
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

      <section className="rounded-lg border border-border bg-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-base font-semibold text-fg">Student submissions</h2>
            <p className="text-xs text-muted-fg tabular-nums">
              {subsLoading ? 'Loading submissions...' : `${submissions.length} submitted`}
            </p>
          </div>
          <Link href={`/faculty/assignments/${assignment.id}/evaluation`}>
            <Button variant="outline" size="sm">
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Open evaluation view
            </Button>
          </Link>
        </div>

        {!subsLoading && submissions.length === 0 ? (
          <p className="text-sm text-muted-fg">No student submissions received yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs text-muted-fg">
                <tr>
                  <th className="py-2 pr-4 font-medium">Student</th>
                  <th className="py-2 pr-4 font-medium">Submitted</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 pr-4 font-medium">Final marks</th>
                  <th className="py-2 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {submissions.map((sub) => (
                  <tr key={sub.id}>
                    <td className="py-2.5 pr-4">
                      <span className="font-medium text-fg">
                        {sub.student_name ?? (sub.student_id ? sub.student_id.slice(0, 8) : 'Group submission')}
                      </span>
                      {sub.register_no && (
                        <span className="ml-2 text-xs text-muted-fg">{sub.register_no}</span>
                      )}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-muted-fg tabular-nums">
                      {formatDateTime(sub.submitted_at)}
                    </td>
                    <td className="py-2.5 pr-4">
                      <StatusBadge kind="submission" status={sub.status as SubmissionStatus} />
                    </td>
                    <td className="py-2.5 pr-4 font-medium text-fg tabular-nums">
                      {formatMarks(sub.final_total)}
                    </td>
                    <td className="py-2.5 text-right">
                      <Link href={`/faculty/assignments/${assignment.id}/submissions/${sub.id}`}>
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
      </section>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title={`Delete "${assignment.title}"?`}
        description="This permanently removes the assignment, its rubric criteria, and any student submissions or marks."
        confirmLabel="Delete assignment"
        pending={deleteMutation.isPending}
        error={deleteError}
        onCancel={() => {
          if (!deleteMutation.isPending) {
            setConfirmDeleteOpen(false);
            setDeleteError(null);
          }
        }}
        onConfirm={async () => {
          setDeleteError(null);
          try {
            await deleteMutation.mutateAsync(assignment.id);
            router.push('/faculty');
          } catch (err) {
            setDeleteError(
              err instanceof Error ? err.message : 'Unable to delete assignment.'
            );
          }
        }}
      />
    </div>
  );
}
