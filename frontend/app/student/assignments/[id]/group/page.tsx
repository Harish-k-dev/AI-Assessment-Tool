'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { ErrorState } from '@/components/common/ErrorState';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { GroupManager } from '@/components/student/GroupManager';
import { EmptyState } from '@/components/ui/EmptyState';
import { useMySubjects, useStudentAssignmentView } from '@/lib/queries/student';

export default function StudentGroupPage() {
  const params = useParams<{ id: string }>();
  const assignmentId = params?.id ?? '';
  const { data: subjects = [] } = useMySubjects();
  const { data, isLoading, isError, error, refetch } = useStudentAssignmentView(assignmentId);

  if (isLoading) {
    return <CardSkeletonList count={2} />;
  }

  if (isError) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : 'Unable to load group details.'}
        onRetry={() => refetch()}
      />
    );
  }

  if (!data) return null;

  const { assignment, attempts, penalty_preview } = data;
  const subject = subjects.find((s) => s.id === assignment.subject_id);
  const knownGroupId = attempts.find((a) => a.group_id)?.group_id ?? null;
  const locked = penalty_preview.is_late || !penalty_preview.accepts_submission;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-muted-fg">
        <Link href="/student" className="font-medium text-primary hover:underline">
          Dashboard
        </Link>
        <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        <Link
          href={`/student/subjects/${assignment.subject_id}`}
          className="font-medium text-primary hover:underline"
        >
          {subject ? subject.code : 'Subject'}
        </Link>
        <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        <Link
          href={`/student/assignments/${assignment.id}`}
          className="font-medium text-primary hover:underline truncate max-w-[200px]"
        >
          {assignment.title}
        </Link>
        <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="font-medium text-fg">Group</span>
      </nav>

      <div className="rounded-3xl border border-border bg-surface p-7 sm:p-9 shadow-sm">
        <h1 className="font-heading text-[clamp(1.75rem,2.6vw,2.375rem)] font-semibold leading-tight text-secondary break-words">
          Group workspace
        </h1>
        <p className="mt-2 text-base sm:text-[17px] text-muted-fg">
          Manage your team for <span className="font-semibold text-fg">{assignment.title}</span>.
        </p>
      </div>

      {!assignment.is_group ? (
        <EmptyState
          title="Individual assignment"
          description="Groups are not enabled for this assignment."
        />
      ) : (
        <GroupManager
          assignmentId={assignment.id}
          maxGroupSize={assignment.max_group_size}
          locked={locked}
          knownGroupId={knownGroupId}
          attemptsCount={attempts.length}
        />
      )}
    </div>
  );
}
