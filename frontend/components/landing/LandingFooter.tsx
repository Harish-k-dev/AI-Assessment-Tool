import Image from 'next/image';
import Link from 'next/link';

const FOOTER_LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#comparison', label: 'Compare' },
  { href: '#support', label: 'Support' },
] as const;

export function LandingFooter() {
  return (
    <footer className="border-t-2 border-accent bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-3">
            <Link href="/home" className="inline-block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Image
                src="/images/tce-logo.png"
                alt="Thiagarajar College of Engineering"
                width={938}
                height={241}
                className="h-8 w-auto object-contain rounded-sm bg-surface"
              />
            </Link>
            <p className="text-sm text-muted-fg">
              Rubric-based assignment evaluation for TCE.
            </p>
          </div>

          <nav aria-label="Footer navigation" className="space-y-3">
            <h2 className="font-heading text-sm font-semibold text-fg">Links</h2>
            <ul className="space-y-2">
              {FOOTER_LINKS.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="text-sm text-muted-fg transition-colors hover:text-fg"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="space-y-3">
            <h2 className="font-heading text-sm font-semibold text-fg">Contact</h2>
            <ul className="space-y-2">
              <li>
                <a
                  href="mailto:admin@tce.edu"
                  className="text-sm text-muted-fg transition-colors hover:text-fg"
                >
                  admin@tce.edu
                </a>
              </li>
              <li>
                <Link
                  href="/login"
                  className="text-sm text-muted-fg transition-colors hover:text-fg"
                >
                  Sign in
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-border pt-6 text-xs text-muted-fg sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 Thiagarajar College of Engineering</span>
          <span>Access limited to @tce.edu and @student.tce.edu accounts.</span>
        </div>
      </div>
    </footer>
  );
}
