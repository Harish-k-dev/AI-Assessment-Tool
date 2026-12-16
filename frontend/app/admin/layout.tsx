'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { GraduationCap, LogOut } from 'lucide-react';
import { api } from '@/api';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useMe } from '@/lib/queries/auth';
import type { UserRole } from '@/lib/types';

function roleHome(role: UserRole): string {
  if (role === 'ADMIN') return '/admin';
  if (role === 'FACULTY') return '/faculty';
  return '/student';
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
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
    if (user.role !== 'ADMIN') {
      router.replace(roleHome(user.role));
    }
  }, [isLoading, isError, user, pathname, router]);

  if (isLoading || !user || user.role !== 'ADMIN') {
    return (
      <div className="min-h-screen bg-bg text-fg">
        <div className="h-16 bg-primary" />
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <CardSkeletonList count={3} />
        </div>
      </div>
    );
  }

  async function handleLogout() {
    await api.post('/auth/logout').catch(() => {});
    router.replace('/login');
  }

  return (
    <div className="min-h-screen bg-bg text-fg flex flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link href="/admin" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-fg">
                <GraduationCap className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="font-heading text-sm font-semibold text-fg">
                TCE Admin
              </span>
            </Link>
            <nav aria-label="Admin navigation" className="hidden sm:flex items-center gap-4 text-sm">
              <Link
                href="/admin"
                className={pathname === '/admin' ? 'font-medium text-primary' : 'text-muted-fg hover:text-fg'}
              >
                Users
              </Link>
              <Link
                href="/admin/subjects"
                className={
                  pathname === '/admin/subjects' ? 'font-medium text-primary' : 'text-muted-fg hover:text-fg'
                }
              >
                Subjects
              </Link>
              <Link
                href="/admin/audit-log"
                className={
                  pathname === '/admin/audit-log' ? 'font-medium text-primary' : 'text-muted-fg hover:text-fg'
                }
              >
                Audit log
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <div className="hidden sm:block text-right leading-tight">
              <span className="block text-xs font-medium text-fg">{user.name}</span>
              <span className="block text-[11px] text-muted-fg">{user.email}</span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              className="rounded-md p-2 text-muted-fg hover:bg-bg hover:text-fg"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 animate-fade-up">
        {children}
      </main>
    </div>
  );
}
