'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  CheckSquare,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Menu,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { cn } from '@/lib/utils';

export type DemoRole = 'faculty' | 'student' | 'admin';

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_BY_ROLE: Record<DemoRole, NavItem[]> = {
  faculty: [
    { label: 'Dashboard', href: '/faculty', icon: LayoutDashboard },
    { label: 'New Assignment', href: '/faculty/assignments/new', icon: FileText },
    { label: 'Review Queue', href: '/faculty/review', icon: CheckSquare },
  ],
  student: [
    { label: 'My Courses', href: '/student', icon: BookOpen },
    { label: 'Submissions', href: '/student/submissions', icon: FileText },
    { label: 'Groups', href: '/student/groups', icon: Users },
  ],
  admin: [
    { label: 'Users & CSV', href: '/admin', icon: Users },
    { label: 'Subjects', href: '/admin/subjects', icon: BookOpen },
    { label: 'Audit Log', href: '/admin/audit', icon: Shield },
  ],
};

interface AppShellProps {
  role: DemoRole;
  userName?: string;
  userEmail?: string;
  children: React.ReactNode;
}

export function AppShell({
  role,
  userName = role === 'faculty'
    ? 'Dr. Kavitha R.'
    : role === 'student'
      ? 'Arjun S. (22CS042)'
      : 'Admin Office',
  userEmail = role === 'faculty'
    ? 'kavitha@tce.edu'
    : role === 'student'
      ? 'arjun22cs@tce.edu'
      : 'admin@tce.edu',
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navItems = NAV_BY_ROLE[role];

  return (
    <div className="min-h-screen bg-bg text-fg flex flex-col">
      {/* TopBar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-surface px-4 lg:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="inline-flex items-center justify-center rounded-md p-2 text-fg hover:bg-bg lg:hidden"
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-fg">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="leading-tight">
              <span className="font-heading text-sm font-semibold text-fg block">
                TCE Assessment
              </span>
              <span className="text-[11px] text-muted-fg block capitalize">
                {role} Portal (Demo)
              </span>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-1 rounded-md border border-border bg-bg p-0.5 text-xs">
            <Link
              href="/faculty"
              className={cn(
                'rounded px-2 py-1 font-medium transition-colors',
                role === 'faculty' ? 'bg-surface text-fg shadow-sm' : 'text-muted-fg hover:text-fg'
              )}
            >
              Faculty
            </Link>
            <Link
              href="/student"
              className={cn(
                'rounded px-2 py-1 font-medium transition-colors',
                role === 'student' ? 'bg-surface text-fg shadow-sm' : 'text-muted-fg hover:text-fg'
              )}
            >
              Student
            </Link>
            <Link
              href="/admin"
              className={cn(
                'rounded px-2 py-1 font-medium transition-colors',
                role === 'admin' ? 'bg-surface text-fg shadow-sm' : 'text-muted-fg hover:text-fg'
              )}
            >
              Admin
            </Link>
          </div>
          <ThemeToggle />
          <div className="hidden md:flex flex-col text-right leading-tight">
            <span className="text-xs font-medium text-fg">{userName}</span>
            <span className="text-[11px] text-muted-fg">{userEmail}</span>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Sidebar (desktop) */}
        <aside className="hidden w-60 shrink-0 border-r border-border bg-surface p-4 lg:block">
          <nav className="space-y-1" aria-label="Sidebar navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                    active
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-fg hover:bg-bg hover:text-fg'
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen ? (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/40"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-50 w-64 bg-surface p-4 shadow-lg">
              <nav className="space-y-1" aria-label="Mobile navigation">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium',
                        active
                          ? 'bg-primary/10 text-primary'
                          : 'text-muted-fg hover:bg-bg hover:text-fg'
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </aside>
          </div>
        ) : null}

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

interface PageHeaderProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function PageHeader({ title, description, action }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-fg">{title}</h1>
        {description ? <p className="mt-1 text-sm text-muted-fg">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
