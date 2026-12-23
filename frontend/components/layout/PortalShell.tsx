'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Menu } from 'lucide-react';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { Sidebar } from '@/components/layout/Sidebar';
import { roleHomeHref } from '@/components/layout/sidebarNav';
import type { UserOut } from '@/lib/types';

const STORAGE_KEY = 'tce.sidebar.collapsed';

export function PortalShellSkeleton() {
  return (
    <div className="flex min-h-screen bg-bg text-fg">
      <div className="hidden md:block w-64 shrink-0 border-r border-border bg-surface" />
      <div className="flex-1 min-w-0">
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <CardSkeletonList count={3} />
        </div>
      </div>
    </div>
  );
}

interface PortalShellProps {
  user: UserOut;
  children: React.ReactNode;
}

export function PortalShell({ user, children }: PortalShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'true' || saved === 'false') {
        setCollapsed(saved === 'true');
      } else if (window.innerWidth < 1024) {
        setCollapsed(true);
      }
    } catch {
      // Ignore storage access errors.
    }
  }, []);

  function handleToggleCollapse() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // Ignore storage access errors.
      }
      return next;
    });
  }

  return (
    <div className="flex min-h-screen bg-bg text-fg">
      <Sidebar
        user={user}
        collapsed={collapsed}
        onToggleCollapse={handleToggleCollapse}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-surface px-4 md:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-fg transition-colors hover:bg-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <Link
            href={roleHomeHref(user.role)}
            className="flex min-w-0 items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Image
              src="/favicon.png"
              alt="TCE"
              width={24}
              height={24}
              className="h-6 w-6 shrink-0 rounded-sm object-contain"
            />
            <span className="truncate font-heading text-sm font-semibold text-secondary">
              AI Assessment
            </span>
          </Link>
        </div>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
