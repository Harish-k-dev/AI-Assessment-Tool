'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { PortalNavbar, type PortalNavItem } from '@/components/layout/PortalNavbar';
import { useMe } from '@/lib/queries/auth';
import type { UserRole } from '@/lib/types';

function roleHome(role: UserRole): string {
  if (role === 'ADMIN') return '/admin';
  if (role === 'FACULTY') return '/faculty';
  return '/student';
}

export default function FacultyLayout({ children }: { children: React.ReactNode }) {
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
    if (user.role !== 'FACULTY') {
      router.replace(roleHome(user.role));
    }
  }, [isLoading, isError, user, pathname, router]);

  if (isLoading || !user || user.role !== 'FACULTY') {
    return (
      <div className="min-h-screen bg-bg text-fg">
        <div className="h-16 bg-primary" />
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <CardSkeletonList count={3} />
        </div>
      </div>
    );
  }

  const navItems: PortalNavItem[] = [
    {
      label: 'Assignments',
      href: '/faculty',
      active:
        pathname === '/faculty' ||
        (pathname.startsWith('/faculty/assignments/') &&
          pathname !== '/faculty/assignments/new'),
    },
    {
      label: 'Create assignment',
      href: '/faculty/assignments/new',
      active: pathname === '/faculty/assignments/new',
    },
    {
      label: 'Profile',
      href: '/faculty/profile',
      active: pathname === '/faculty/profile',
    },
  ];

  return (
    <div className="min-h-screen bg-bg text-fg flex flex-col">
      <PortalNavbar
        portalLabel="Faculty Portal"
        homeHref="/faculty"
        profileHref="/faculty/profile"
        navItems={navItems}
        navAriaLabel="Faculty navigation"
        user={user}
      />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 animate-fade-up">
        {children}
      </main>
    </div>
  );
}
