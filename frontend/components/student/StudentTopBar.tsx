'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { GraduationCap, LogOut, Menu, X } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useLogout } from '@/lib/queries/auth';
import type { SubjectOut, UserOut } from '@/lib/types';
import { cn } from '@/lib/utils';

interface StudentTopBarProps {
  user: UserOut;
  subjects: SubjectOut[];
}

export function StudentTopBar({ user, subjects }: StudentTopBarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const logout = useLogout();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout.mutateAsync();
    router.replace('/login');
  };

  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <header className="sticky top-0 z-30 border-b border-border/40 bg-primary text-primary-fg shadow-sm">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-primary-fg hover:bg-surface/15 active:scale-95 transition-all md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>

          <Link href="/student" className="flex shrink-0 items-center gap-3 group">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface/15 transition-transform duration-200 group-hover:scale-105">
              <GraduationCap className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="leading-tight">
              <span className="font-heading text-base sm:text-lg font-semibold tracking-tight block">
                TCE Assignments
              </span>
              <span className="hidden sm:block text-xs opacity-85">Student Portal</span>
            </div>
          </Link>
        </div>

        {/* Desktop & Tablet Subject Tabs */}
        <nav
          aria-label="Subject navigation"
          className="hidden md:flex flex-1 items-center gap-1.5 overflow-x-auto px-2 py-1"
        >
          <Link
            href="/student"
            className={cn(
              'shrink-0 rounded-xl px-4 py-2 text-base font-medium transition-all duration-150',
              pathname === '/student'
                ? 'bg-accent text-accent-fg font-semibold shadow-sm'
                : 'text-primary-fg/90 hover:bg-surface/15 hover:text-primary-fg'
            )}
          >
            Dashboard
          </Link>
          {subjects.map((subj) => {
            const href = `/student/subjects/${subj.id}`;
            const active = pathname === href;
            return (
              <Link
                key={subj.id}
                href={href}
                title={subj.name}
                className={cn(
                  'shrink-0 rounded-xl px-4 py-2 text-base font-medium transition-all duration-150',
                  active
                    ? 'bg-accent text-accent-fg font-semibold shadow-sm'
                    : 'text-primary-fg/90 hover:bg-surface/15 hover:text-primary-fg'
                )}
              >
                {subj.code}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div className="hidden lg:flex items-center gap-2.5 rounded-xl bg-surface/10 px-3.5 py-1.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-fg">
              {initials || 'ST'}
            </span>
            <div className="flex flex-col text-left leading-tight">
              <span className="text-sm font-semibold">{user.name}</span>
              <span className="text-xs opacity-85">{user.email}</span>
            </div>
          </div>

          <ThemeToggle className="h-11 w-11 rounded-xl text-primary-fg hover:bg-surface/15" />

          <button
            type="button"
            onClick={handleLogout}
            disabled={logout.isPending}
            aria-label="Sign out"
            title="Sign out"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-surface/10 px-4 text-[15px] font-medium text-primary-fg hover:bg-surface/20 active:scale-[0.98] transition-all disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen ? (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-surface/15 bg-primary px-4 py-4 space-y-1.5 md:hidden animate-fade-up"
        >
          <div className="mb-3 flex items-center gap-3 rounded-xl bg-surface/10 px-3.5 py-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-fg">
              {initials || 'ST'}
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs opacity-85">{user.email}</p>
            </div>
          </div>
          <Link
            href="/student"
            onClick={() => setMobileOpen(false)}
            className={cn(
              'block rounded-xl px-4 py-3 text-base font-medium transition-colors',
              pathname === '/student'
                ? 'bg-accent text-accent-fg font-semibold'
                : 'text-primary-fg/90 hover:bg-surface/15'
            )}
          >
            Dashboard
          </Link>
          {subjects.map((subj) => {
            const href = `/student/subjects/${subj.id}`;
            const active = pathname === href;
            return (
              <Link
                key={subj.id}
                href={href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'block rounded-xl px-4 py-3 text-base font-medium transition-colors',
                  active
                    ? 'bg-accent text-accent-fg font-semibold'
                    : 'text-primary-fg/90 hover:bg-surface/15'
                )}
              >
                {subj.code} — {subj.name}
              </Link>
            );
          })}
        </nav>
      ) : null}
    </header>
  );
}
