'use client';

import { Suspense } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { PortalNavbar, type PortalNavItem } from '@/components/layout/PortalNavbar';
import type { SubjectOut, UserOut } from '@/lib/types';

interface StudentTopBarProps {
  user: UserOut;
  subjects: SubjectOut[];
}

function StudentTopBarContent({ user }: { user: UserOut }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const view = searchParams.get('view');
  const onDashboard = pathname === '/student';

  const navItems: PortalNavItem[] = [
    {
      label: 'All assignments',
      href: '/student?view=all',
      active: onDashboard && (!view || view === 'all'),
    },
    {
      label: 'Active assignments',
      href: '/student?view=active',
      active: onDashboard && view === 'active',
    },
    {
      label: 'Completed assignments',
      href: '/student?view=completed',
      active: onDashboard && view === 'completed',
    },
  ];

  return (
    <PortalNavbar
      portalLabel="Student Portal"
      homeHref="/student"
      profileHref="/student/profile"
      navItems={navItems}
      navAriaLabel="Assignment navigation"
      user={user}
    />
  );
}

export function StudentTopBar({ user }: StudentTopBarProps) {
  const fallbackItems: PortalNavItem[] = [
    { label: 'All assignments', href: '/student?view=all', active: true },
    { label: 'Active assignments', href: '/student?view=active' },
    { label: 'Completed assignments', href: '/student?view=completed' },
  ];

  return (
    <Suspense
      fallback={
        <PortalNavbar
          portalLabel="Student Portal"
          homeHref="/student"
          profileHref="/student/profile"
          navItems={fallbackItems}
          navAriaLabel="Assignment navigation"
          user={user}
        />
      }
    >
      <StudentTopBarContent user={user} />
    </Suspense>
  );
}
