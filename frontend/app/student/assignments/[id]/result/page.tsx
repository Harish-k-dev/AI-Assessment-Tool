'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { ErrorState } from '@/components/common/ErrorState';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { NotReleased } from '@/components/student/NotReleased';
import { ResultTable } from '@/components/student/ResultTable';
import { ApiError } from '@/api';
import { useMySubjects, useStudentAssignmentView, useStudentResult } from '@/lib/queries/student';

export default function StudentResultPage() {
  const params = useParams<{ id: string }>();
  const assignmentId = params?.id ?? '';

  const { data: subjects = [] } = useMySubjects();
  const { data: viewData } = useStudentAssignmentView(assignmentId);
  const { data: result, isLoading, isError, error, refetch } = useStudentResult(assignmentId);

  const subject = viewData
    ? subjects.find((s) => s.id === viewData.assignment.subject_id)
    : undefined;

  const isNotReleased =
    isError && error instanceof ApiError && error.status === 403 && error.code === 'MARKS_NOT_RELEASED';

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-muted-fg">
        <Link href="/student" className="font-medium text-primary hover:underline">
          Dashboard
        </Link>
        {viewData ? (
          <>
            <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            <Link
              href={`/student/subjects/${viewData.assignment.subject_id}`}
              className="font-medium text-primary hover:underline"
            >
              {subject ? subject.code : 'Subject'}
            </Link>
          </>
        ) : null}
        <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        <Link
          href={`/student/assignments/${assignmentId}`}
          className="font-medium text-primary hover:underline truncate max-w-[220px]"
        >
          {viewData ? viewData.assignment.title : 'Assignment'}
        </Link>
        <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="font-medium text-fg">Result</span>
      </nav>

      <div className="rounded-3xl border border-border bg-surface p-7 sm:p-9 shadow-sm">
        <h1 className="font-heading text-[clamp(1.75rem,2.6vw,2.375rem)] font-semibold leading-tight text-secondary break-words">
          {viewData ? `${viewData.assignment.title} — Result` : 'Assignment result'}
        </h1>
        <p className="mt-2 text-base sm:text-[17px] text-muted-fg">
          Criterion-wise marks, late penalty details, and faculty feedback.
        </p>
      </div>

      {isLoading ? (
        <CardSkeletonList count={3} />
      ) : isNotReleased ? (
        <NotReleased assignmentId={assignmentId} />
      ) : isError ? (
        <ErrorState
          message={error instanceof Error ? error.message : 'Unable to load assignment result.'}
          onRetry={() => refetch()}
        />
      ) : result ? (
        <ResultTable result={result} />
      ) : null}
    </div>
  );
}
