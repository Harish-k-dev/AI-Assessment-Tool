'use client';

import { Suspense, useEffect, useState, type FormEvent } from 'react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, Mail } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useLogin, useMe } from '@/lib/queries/auth';
import type { UserRole } from '@/lib/types';

function roleHome(role: UserRole): string {
  if (role === 'ADMIN') return '/admin';
  if (role === 'FACULTY') return '/faculty';
  return '/student';
}

function getSafeRedirectTarget(role: UserRole, nextParam: string | null): string {
  const home = roleHome(role);
  if (!nextParam || !nextParam.startsWith('/') || nextParam.startsWith('//')) {
    return home;
  }
  if (nextParam === '/login' || nextParam.startsWith('/login?')) {
    return home;
  }
  if (nextParam === home || nextParam.startsWith(`${home}/`) || nextParam.startsWith(`${home}?`)) {
    return nextParam;
  }
  return home;
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextParam = searchParams.get('next');
  const { data: currentUser, isLoading: meLoading, isError: meError } = useMe();
  const login = useLogin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [capsLock, setCapsLock] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (meLoading || meError || !currentUser) return;
    router.replace(getSafeRedirectTarget(currentUser.role, nextParam));
  }, [meLoading, meError, currentUser, nextParam, router]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail.endsWith('@tce.edu') && !normalizedEmail.endsWith('@student.tce.edu')) {
      setError('Use your @tce.edu (faculty) or @student.tce.edu (student) email.');
      return;
    }

    try {
      const user = await login.mutateAsync({ email: normalizedEmail, password });
      router.replace(getSafeRedirectTarget(user.role, nextParam));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid email or password.');
    }
  };

  return (
    <main className="grid min-h-screen grid-cols-1 overflow-hidden bg-bg text-fg md:grid-cols-[3fr_2fr]">
      <section className="order-1 relative flex min-h-64 items-start justify-start overflow-hidden bg-primary px-8 pt-12 sm:px-12 sm:pt-16 md:order-2 md:min-h-screen md:pt-16">
        <Image
          src="/images/tce-banner.png"
          alt=""
          fill
          priority
          sizes="(max-width: 768px) 100vw, 40vw"
          className="object-cover object-[center_68%]"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-primary/10" />
        <h1 className="relative z-10 max-w-xl text-left text-primary-fg">
          <span className="block text-lg font-medium text-primary-fg md:text-xl">Welcome to</span>
          <span className="mt-1 block text-3xl font-bold leading-tight md:text-[2rem]">
            Thiagarajar College of Engineering
          </span>
        </h1>
      </section>

      <section className="order-2 flex items-center justify-center bg-bg px-5 py-8 sm:px-8 md:order-1 md:px-10 md:py-6">
        <div className="animate-fade-up w-full max-w-md">
          <div className="mb-6 flex items-center justify-center">
            <Image
              src="/images/tce-logo1.png"
              alt="Thiagarajar College of Engineering"
              width={938}
              height={241}
              priority
              className="h-20 w-auto max-w-full object-contain"
            />
          </div>

          <div className="rounded-2xl border border-primary/10 bg-surface p-6 shadow-md sm:p-7">
            <header className="space-y-4">
              <div className="flex justify-center">
                <div className="h-14 w-14 overflow-hidden rounded-full">
                  <Image
                    src="/images/tce-logo.png"
                    alt="Thiagarajar College of Engineering emblem"
                    width={938}
                    height={241}
                    className="h-full w-full object-cover object-left"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <h2 className="text-center font-heading text-xl font-semibold text-primary">
                  Welcome to TCE
                </h2>
                <p className="text-center text-xs text-primary">Sign in to continue</p>
              </div>
            </header>

            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              <div className="space-y-1">
                <label htmlFor="email" className="block text-base font-medium text-primary">
                  Email
                </label>
                <div className="flex items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2">
                  <Mail className="h-5 w-5 shrink-0 text-muted-fg" aria-hidden="true" />
                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-md border-0 bg-transparent px-3 py-2 text-base text-fg placeholder:text-muted-fg focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="password" className="block text-base font-medium text-primary">
                  Password
                </label>
                <div className="flex items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2">
                  <Lock className="h-5 w-5 shrink-0 text-muted-fg" aria-hidden="true" />
                  <input
                    id="password"
                    type="password"
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyUp={(e) => setCapsLock(e.getModifierState('CapsLock'))}
                    className="w-full rounded-md border-0 bg-transparent px-3 py-2 text-base text-fg placeholder:text-muted-fg focus:outline-none"
                  />
                </div>
                {capsLock && <p className="text-xs text-warning">Caps Lock is on.</p>}
              </div>

              <div aria-live="polite" aria-atomic="true">
                {error && (
                  <p role="alert" className="text-center text-sm text-danger">
                    {error}
                  </p>
                )}
              </div>

              <div className="rounded-lg border border-border bg-bg p-3 text-[10px] leading-snug text-muted-fg">
                <p className="font-semibold text-fg">Account access</p>
                <p>Only active TCE accounts added by an administrator can sign in.</p>
              </div>

              <Button type="submit" disabled={login.isPending} size="lg" className="w-full text-base shadow-md">
                {login.isPending ? 'Signing in...' : 'Sign in'}
              </Button>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-bg" />}>
      <LoginContent />
    </Suspense>
  );
}
