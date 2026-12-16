'use client';

import { use } from 'react';
import Link from 'next/link';
import { ErrorState } from '@/components/common/ErrorState';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { AssignmentWizard } from '@/components/faculty/AssignmentWizard';
import { useFacultyAssignment } from '@/lib/queries/faculty';

export default function EditAssignmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: assignment, isLoading, isError, error, refetch } = useFacultyAssignment(id);

  if (isLoading) return <CardSkeletonList count={2} />;
  if (isError || !assignment) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : 'Unable to load assignment.'}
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
        <Link href={`/faculty/assignments/${assignment.id}`} className="hover:text-fg">
          {assignment.title}
        </Link>
        <span className="mx-2">/</span>
        <span className="text-fg">Edit</span>
      </nav>
      <h1 className="font-heading text-2xl font-semibold text-fg">Edit: {assignment.title}</h1>
      <AssignmentWizard initial={assignment} mode="edit" />
    </div>
  );
}
