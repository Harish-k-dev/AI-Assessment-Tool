import Link from 'next/link';
import { GraduationCap, ShieldAlert } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

export default function AccessDeniedPage() {
  return (
    <div className="min-h-screen bg-bg text-fg flex flex-col">
      <header className="flex h-14 items-center justify-between border-b border-border bg-primary px-6 text-primary-fg">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-surface/15">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="font-heading text-sm font-semibold">TCE Assignments</span>
        </Link>
        <ThemeToggle className="text-primary-fg hover:bg-surface/15" />
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-lg border border-border bg-surface p-6 sm:p-8 text-center">
          <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-danger/10 text-danger">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-heading text-2xl font-semibold text-secondary">Access denied</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-fg">
            Your account can&apos;t use this platform. Only @tce.edu accounts added by the
            administrator can sign in.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link
              href="/login"
              className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-fg hover:bg-primary-hover transition-colors"
            >
              Sign in with a different account
            </Link>
            <Link
              href="/"
              className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-bg px-4 text-sm font-medium text-fg hover:bg-surface transition-colors"
            >
              Return home
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
