'use client';

import { Suspense, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { SidebarAccountMenu } from '@/components/layout/SidebarAccountMenu';
import {
  getSidebarNavItems,
  roleHomeHref,
  type SidebarNavItem,
} from '@/components/layout/sidebarNav';
import type { UserOut } from '@/lib/types';
import { cn } from '@/lib/utils';

interface SidebarProps {
  user: UserOut;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface TooltipState {
  label: string;
  top: number;
  left: number;
}

function SidebarNavLinks({
  items,
  collapsed,
  onNavigate,
  onTooltip,
}: {
  items: SidebarNavItem[];
  collapsed: boolean;
  onNavigate?: () => void;
  onTooltip?: (state: TooltipState | null) => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function showTooltip(el: HTMLElement, label: string) {
    if (!collapsed || !onTooltip) return;
    const rect = el.getBoundingClientRect();
    onTooltip({ label, top: rect.top + rect.height / 2, left: rect.right + 10 });
  }

  return (
    <nav
      aria-label="Sidebar navigation"
      className="flex-1 overflow-y-auto px-2 py-3 space-y-1"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = item.isActive(pathname, searchParams);
        return (
          <Link
            key={item.id}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            aria-label={collapsed ? item.label : undefined}
            onClick={() => {
              onTooltip?.(null);
              onNavigate?.();
            }}
            onMouseEnter={(e) => showTooltip(e.currentTarget, item.label)}
            onMouseLeave={() => onTooltip?.(null)}
            onFocus={(e) => showTooltip(e.currentTarget, item.label)}
            onBlur={() => onTooltip?.(null)}
            className={cn(
              'flex h-10 items-center rounded-lg text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              collapsed ? 'justify-center px-0' : 'gap-3 px-3',
              active
                ? 'bg-primary/10 font-medium text-primary'
                : 'text-muted-fg hover:bg-bg hover:text-fg'
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed && <span className="truncate whitespace-nowrap">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export function Sidebar({
  user,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const items = getSidebarNavItems(user.role);
  const homeHref = roleHomeHref(user.role);

  useEffect(() => {
    setTooltip(null);
  }, [collapsed]);

  useEffect(() => {
    if (!mobileOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onCloseMobile();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const navFallback = (
    <div className="flex-1 px-2 py-3 space-y-1">
      {items.map((item) => (
        <div key={item.id} className="h-10 rounded-lg bg-bg/60" />
      ))}
    </div>
  );

  return (
    <>
      <aside
        aria-label="Portal navigation"
        className={cn(
          'hidden md:flex sticky top-0 z-30 h-screen shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-200 ease-out',
          collapsed ? 'w-16' : 'w-64'
        )}
      >
        <div
          className={cn(
            'flex h-16 shrink-0 items-center border-b border-border',
            collapsed ? 'justify-center px-2' : 'justify-between gap-2 px-3'
          )}
        >
          {!collapsed && (
            <Link
              href={homeHref}
              className="flex min-w-0 items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Image
                src="/favicon.png"
                alt="TCE"
                width={28}
                height={28}
                priority
                className="h-7 w-7 shrink-0 rounded-sm object-contain"
              />
              <span className="truncate font-heading text-sm font-semibold text-secondary">
                AI Assessment
              </span>
            </Link>
          )}
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            onMouseEnter={(e) => {
              if (!collapsed) return;
              const r = e.currentTarget.getBoundingClientRect();
              setTooltip({ label: 'Expand sidebar', top: r.top + r.height / 2, left: r.right + 10 });
            }}
            onMouseLeave={() => setTooltip(null)}
            onFocus={(e) => {
              if (!collapsed) return;
              const r = e.currentTarget.getBoundingClientRect();
              setTooltip({ label: 'Expand sidebar', top: r.top + r.height / 2, left: r.right + 10 });
            }}
            onBlur={() => setTooltip(null)}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted-fg transition-colors hover:bg-bg hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <Suspense fallback={navFallback}>
          <SidebarNavLinks items={items} collapsed={collapsed} onTooltip={setTooltip} />
        </Suspense>

        <SidebarAccountMenu user={user} collapsed={collapsed} />
      </aside>

      {tooltip && collapsed && (
        <div
          role="tooltip"
          style={{ top: tooltip.top, left: tooltip.left }}
          className="pointer-events-none fixed z-50 hidden -translate-y-1/2 whitespace-nowrap rounded-md bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-fg shadow-md md:block"
        >
          {tooltip.label}
        </div>
      )}

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            aria-hidden="true"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/40"
          />
          <aside
            aria-label="Mobile navigation"
            className="relative z-50 flex h-full w-72 max-w-[85vw] flex-col border-r border-border bg-surface shadow-lg"
          >
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-border px-3">
              <Link
                href={homeHref}
                onClick={onCloseMobile}
                className="flex min-w-0 items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Image
                  src="/favicon.png"
                  alt="TCE"
                  width={28}
                  height={28}
                  className="h-7 w-7 shrink-0 rounded-sm object-contain"
                />
                <span className="truncate font-heading text-sm font-semibold text-secondary">
                  AI Assessment
                </span>
              </Link>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-fg transition-colors hover:bg-bg hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <Suspense fallback={navFallback}>
              <SidebarNavLinks items={items} collapsed={false} onNavigate={onCloseMobile} />
            </Suspense>

            <SidebarAccountMenu user={user} collapsed={false} onNavigate={onCloseMobile} />
          </aside>
        </div>
      )}
    </>
  );
}
