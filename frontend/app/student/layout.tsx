'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { PortalShell, PortalShellSkeleton } from '@/components/layout/PortalShell';
import { useMe } from '@/lib/queries/auth';
import type { UserRole } from '@/lib/types';

function roleHome(role: UserRole): string {
  if (role === 'ADMIN') return '/admin';
  if (role === 'FACULTY') return '/faculty';
  return '/student';
}

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: user, isLoading, isError } = useMe();

  useEffect(() => {
    if (isLoading) return;
    if (isError || !user) {
      const next = pathname ? `?next=${encodeURIComponent(pathname)}` : '';
      router.replace(`/login${next}`);
      return;
    }
    if (user.role !== 'STUDENT') {
      router.replace(roleHome(user.role));
    }
  }, [isLoading, isError, user, pathname, router]);

  if (isLoading || !user || user.role !== 'STUDENT') {
    return <PortalShellSkeleton />;
  }

  return <PortalShell user={user}>{children}</PortalShell>;
}
