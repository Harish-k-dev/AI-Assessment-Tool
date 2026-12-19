'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useLogout } from '@/lib/queries/auth';
import type { UserOut } from '@/lib/types';
import { cn } from '@/lib/utils';

export interface PortalNavItem {
  label: string;
  mobileLabel?: string;
  href: string;
  title?: string;
  active?: boolean;
}

interface PortalNavbarProps {
  portalLabel: string;
  homeHref: string;
  profileHref?: string;
  navItems: PortalNavItem[];
  navAriaLabel: string;
  user: UserOut;
}

export function PortalNavbar({
  portalLabel,
  homeHref,
  profileHref,
  navItems,
  navAriaLabel,
  user,
}: PortalNavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const logout = useLogout();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await logout.mutateAsync().catch(() => {});
    router.replace('/login');
  }

  return (
    <header className="sticky top-0 z-30 border-b border-accent/40 bg-primary text-primary-fg">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="rounded-md p-2 md:hidden hover:bg-primary-fg/10"
          >
            {menuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          <Link
            href={homeHref}
            className="flex shrink-0 items-center gap-3 rounded-md focus-visible:ring-accent"
          >
            <div className="rounded-md bg-surface px-2.5 py-1 shadow-sm">
              <Image
                src="/images/tce-logo.png"
                alt="Thiagarajar College of Engineering"
                width={938}
                height={241}
                priority
                className="h-9 w-auto object-contain"
              />
            </div>
            <span className="hidden xl:inline-block border-l border-primary-fg/25 pl-3 font-heading text-xs font-semibold text-primary-fg/95">
              {portalLabel}
            </span>
          </Link>
        </div>

        <nav
          aria-label={navAriaLabel}
          className="hidden md:flex flex-1 items-center gap-2 overflow-x-auto px-2 py-1 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = item.active ?? pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.title}
                className={cn(
                  'shrink-0 rounded-md px-3 py-1.5 transition-colors focus-visible:ring-accent',
                  isActive
                    ? 'bg-accent text-accent-fg font-semibold'
                    : 'text-primary-fg/90 hover:bg-primary-fg/10 hover:text-accent'
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-3">
          {profileHref ? (
            <Link
              href={profileHref}
              className="hidden lg:block rounded-md px-2 py-1 text-right leading-tight hover:bg-primary-fg/10 transition-colors"
            >
              <span className="block text-xs font-semibold text-primary-fg">{user.name}</span>
              <span className="block text-[11px] text-primary-fg/80">{user.email}</span>
            </Link>
          ) : (
            <div className="hidden lg:block text-right leading-tight">
              <span className="block text-xs font-semibold text-primary-fg">{user.name}</span>
              <span className="block text-[11px] text-primary-fg/80">{user.email}</span>
            </div>
          )}

          <Button
            type="button"
            size="sm"
            onClick={handleLogout}
            disabled={logout.isPending}
            aria-label="Sign out"
            className="bg-accent text-accent-fg hover:bg-accent/90 focus-visible:ring-accent font-semibold"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Sign out</span>
          </Button>
        </div>
      </div>

      {menuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-primary-fg/15 bg-primary px-4 py-3 md:hidden space-y-1 text-sm"
        >
          {profileHref ? (
            <Link
              href={profileHref}
              onClick={() => setMenuOpen(false)}
              className="mb-2 block rounded-md bg-primary-fg/10 px-3 py-2 leading-tight hover:bg-primary-fg/15"
            >
              <p className="truncate text-xs font-semibold text-primary-fg">{user.name}</p>
              <p className="truncate text-[11px] text-primary-fg/80">{user.email}</p>
            </Link>
          ) : (
            <div className="mb-2 rounded-md bg-primary-fg/10 px-3 py-2 leading-tight">
              <p className="truncate text-xs font-semibold text-primary-fg">{user.name}</p>
              <p className="truncate text-[11px] text-primary-fg/80">{user.email}</p>
            </div>
          )}
          {navItems.map((item) => {
            const isActive = item.active ?? pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={cn(
                  'block rounded-md px-3 py-2 font-medium transition-colors',
                  isActive
                    ? 'bg-accent text-accent-fg font-semibold'
                    : 'text-primary-fg/90 hover:bg-primary-fg/10 hover:text-accent'
                )}
              >
                {item.mobileLabel ?? item.label}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}
