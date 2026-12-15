'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { GraduationCap, Lock, Mail } from 'lucide-react';
import { ApiError } from '@/api';
import { Button } from '@/components/ui/Button';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useLogin, useMe } from '@/lib/queries/auth';
import type { UserRole } from '@/lib/types';

function roleHome(role: UserRole): string {
  if (role === 'ADMIN') return '/admin';
  if (role === 'FACULTY') return '/faculty';
  return '/student';
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next');
  const { data: me } = useMe();
  const loginMutation = useLogin();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (me) {
      const target = nextPath && nextPath.startsWith('/') ? nextPath : roleHome(me.role);
      router.replace(target);
    }
  }, [me, nextPath, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail.endsWith('@tce.edu')) {
      setError('Only @tce.edu accounts are permitted.');
      return;
    }

    try {
      const user = await loginMutation.mutateAsync({ email: normalizedEmail, password });
      const target = nextPath && nextPath.startsWith('/') ? nextPath : roleHome(user.role);
      router.replace(target);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 403) {
          router.push('/denied');
          return;
        }
        setError(err.message || 'Sign in failed.');
      } else {
        setError('Unable to reach the server. Check that the backend is running.');
      }
    }
  };

  return (
    <div className="w-full max-w-md rounded-lg border border-border bg-surface p-6 sm:p-8">
      <div className="mb-6 text-center">
        <h1 className="font-heading text-2xl font-semibold text-secondary">Sign in</h1>
        <p className="mt-1 text-sm text-muted-fg">
          Use your @tce.edu account to continue
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="block text-xs font-medium text-fg mb-1.5">
            TCE email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-fg" aria-hidden="true" />
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student1@tce.edu"
              className="w-full rounded-md border border-border bg-bg pl-9 pr-3 py-2 text-sm text-fg placeholder:text-muted-fg focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>

        <div>
          <label htmlFor="password" className="block text-xs font-medium text-fg mb-1.5">
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-fg" aria-hidden="true" />
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-md border border-border bg-bg pl-9 pr-3 py-2 text-sm text-fg placeholder:text-muted-fg focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>

        {error ? (
          <div
            role="alert"
            className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger"
          >
            {error}
          </div>
        ) : null}

        <Button type="submit" className="w-full" disabled={loginMutation.isPending}>
          {loginMutation.isPending ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>

      <p className="mt-5 text-center text-xs text-muted-fg">
        Access is restricted to active @tce.edu users provisioned by the administrator.
      </p>
    </div>
  );
}

export default function LoginPage() {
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
        <Suspense
          fallback={
            <div className="w-full max-w-md rounded-lg border border-border bg-surface p-8 text-center text-sm text-muted-fg">
              Loading sign-in form...
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </main>
    </div>
  );
}
