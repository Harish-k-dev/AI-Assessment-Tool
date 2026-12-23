'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronsUpDown, LogOut, User } from 'lucide-react';
import { roleLabel, roleProfileHref } from '@/components/layout/sidebarNav';
import { useLogout } from '@/lib/queries/auth';
import type { UserOut } from '@/lib/types';
import { cn } from '@/lib/utils';

interface SidebarAccountMenuProps {
  user: UserOut;
  collapsed: boolean;
  onNavigate?: () => void;
}

function getInitials(name: string, email: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  if (parts.length === 1 && parts[0].length > 0) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (email.trim()[0] ?? 'U').toUpperCase();
}

export function SidebarAccountMenu({ user, collapsed, onNavigate }: SidebarAccountMenuProps) {
  const router = useRouter();
  const logout = useLogout();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const profileHref = roleProfileHref(user.role);
  const initials = getInitials(user.name, user.email);
  const role = roleLabel(user.role);

  useEffect(() => {
    setOpen(false);
  }, [collapsed]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  async function handleSignOut() {
    setOpen(false);
    onNavigate?.();
    await logout.mutateAsync().catch(() => {});
    router.replace('/login');
  }

  return (
    <div ref={containerRef} className="relative shrink-0 border-t border-border p-2">
      {open && (
        <div
          role="menu"
          aria-label="Account menu"
          className={cn(
            'absolute z-50 rounded-lg border border-border bg-surface p-1.5 shadow-lg animate-scale-in',
            collapsed ? 'bottom-2 left-full ml-2 w-60' : 'bottom-full left-2 right-2 mb-2'
          )}
        >
          <div className="mb-1 border-b border-border px-2.5 py-2">
            <p className="truncate text-xs font-semibold text-fg">{user.name}</p>
            <p className="truncate text-[11px] text-muted-fg">{user.email}</p>
            <span className="mt-1 inline-block rounded bg-bg px-1.5 py-0.5 text-[11px] font-medium text-muted-fg">
              {role}
            </span>
          </div>

          {profileHref && (
            <Link
              href={profileHref}
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onNavigate?.();
              }}
              className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-fg transition-colors hover:bg-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <User className="h-4 w-4 text-muted-fg" aria-hidden="true" />
              <span>My profile</span>
            </Link>
          )}

          <button
            type="button"
            role="menuitem"
            onClick={handleSignOut}
            disabled={logout.isPending}
            className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm text-danger transition-colors hover:bg-danger/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>{logout.isPending ? 'Signing out...' : 'Sign out'}</span>
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={collapsed ? `${user.name} (${role}) account menu` : 'Open account menu'}
        title={collapsed ? `${user.name} · ${user.email}` : undefined}
        className={cn(
          'flex w-full items-center rounded-lg p-2 text-left transition-colors hover:bg-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          open && 'bg-bg',
          collapsed ? 'justify-center' : 'gap-2.5'
        )}
      >
        <span
          aria-hidden="true"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary"
        >
          {initials}
        </span>

        {!collapsed && (
          <>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-sm font-medium text-fg">{user.name}</span>
              <span className="block truncate text-[11px] text-muted-fg">
                {user.email}
              </span>
              <span className="block text-[11px] text-muted-fg">{role}</span>
            </span>
            <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-fg" aria-hidden="true" />
          </>
        )}
      </button>
    </div>
  );
}
