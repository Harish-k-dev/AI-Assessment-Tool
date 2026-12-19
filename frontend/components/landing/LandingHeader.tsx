'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';

const NAV_LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#comparison', label: 'Comparisons' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#support', label: 'Support' },
  { href: '#developed-by', label: 'Developed by' },
] as const;

export function LandingHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-accent/40 bg-primary text-primary-fg">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-md focus-visible:ring-accent"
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
            AI Assessment Tool
          </span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7 text-sm font-medium">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-primary-fg/90 transition-colors hover:text-accent focus-visible:ring-accent rounded-sm px-1 py-0.5"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link href="/login" className="hidden sm:inline-block">
            <Button
              size="sm"
              className="bg-accent text-accent-fg hover:bg-accent/90 focus-visible:ring-accent font-semibold"
            >
              Sign in
            </Button>
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="rounded-md p-2 lg:hidden hover:bg-primary-fg/10"
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-primary-fg/15 bg-primary px-4 py-3 lg:hidden space-y-1 text-sm"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className="block rounded-md px-3 py-2 text-primary-fg/90 hover:bg-primary-fg/10 hover:text-accent"
            >
              {item.label}
            </a>
          ))}
          <div className="pt-2">
            <Link href="/login" onClick={() => setMenuOpen(false)} className="block">
              <Button className="w-full bg-accent text-accent-fg hover:bg-accent/90 font-semibold">
                Sign in
              </Button>
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
