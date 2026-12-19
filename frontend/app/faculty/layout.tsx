'use client';

import { Suspense, useEffect } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { PortalNavbar, type PortalNavItem } from '@/components/layout/PortalNavbar';
import { useMe } from '@/lib/queries/auth';
import type { UserOut, UserRole } from '@/lib/types';

function roleHome(role: UserRole): string {
  if (role === 'ADMIN') return '/admin';
  if (role === 'FACULTY') return '/faculty';
  return '/student';
}

function FacultyNav({ user }: { user: UserOut }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const statusParam = searchParams.get('status');
  const onList = pathname === '/faculty';

  const navItems: PortalNavItem[] = [
    {
      label: 'All assignments',
      href: '/faculty?status=ALL',
      active:
        (onList && (!statusParam || statusParam === 'ALL')) ||
        (pathname.startsWith('/faculty/assignments/') &&
          pathname !== '/faculty/assignments/new'),
    },
    {
      label: 'Saved assignments',
      href: '/faculty?status=SAVED',
      active: onList && statusParam === 'SAVED',
    },
    {
      label: 'Published assignments',
      href: '/faculty?status=PUBLISHED',
      active: onList && statusParam === 'PUBLISHED',
    },
    {
      label: 'Create assignment',
      href: '/faculty/assignments/new',
      active: pathname === '/faculty/assignments/new',
    },
  ];

  return (
    <PortalNavbar
      portalLabel="Faculty Portal"
      homeHref="/faculty"
      profileHref="/faculty/profile"
      navItems={navItems}
      navAriaLabel="Faculty navigation"
      user={user}
    />
  );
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

  const fallbackNav: PortalNavItem[] = [
    { label: 'All assignments', href: '/faculty?status=ALL' },
    { label: 'Saved assignments', href: '/faculty?status=SAVED' },
    { label: 'Published assignments', href: '/faculty?status=PUBLISHED' },
    { label: 'Create assignment', href: '/faculty/assignments/new' },
  ];

  return (
    <div className="min-h-screen bg-bg text-fg flex flex-col">
      <Suspense
        fallback={
          <PortalNavbar
            portalLabel="Faculty Portal"
            homeHref="/faculty"
            profileHref="/faculty/profile"
            navItems={fallbackNav}
            navAriaLabel="Faculty navigation"
            user={user}
          />
        }
      >
        <FacultyNav user={user} />
      </Suspense>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 animate-fade-up">
        {children}
      </main>
    </div>
  );
}
