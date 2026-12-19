'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { ErrorState } from '@/components/common/ErrorState';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { ProfileForm } from '@/components/common/ProfileForm';
import { useMe } from '@/lib/queries/auth';

export default function FacultyProfilePage() {
  const { data: user, isLoading, isError, error, refetch } = useMe();

  if (isLoading) return <CardSkeletonList count={2} />;
  if (isError || !user) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : 'Unable to load profile.'}
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-muted-fg">
        <Link href="/faculty" className="font-medium text-primary hover:underline">
          Assignments
        </Link>
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
        <span className="text-fg">Profile</span>
      </nav>
      <div>
        <h1 className="font-heading text-2xl font-semibold text-fg">My profile</h1>
        <p className="mt-1 text-sm text-muted-fg">
          Keep your faculty academic and contact details up to date.
        </p>
      </div>
      <ProfileForm user={user} portalRole="FACULTY" />
    </div>
  );
}
