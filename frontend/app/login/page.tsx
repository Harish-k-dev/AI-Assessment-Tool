'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useLogin } from '@/lib/queries/auth';

export default function LoginPage() {
  const router = useRouter();
  const login = useLogin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail.endsWith('@tce.edu') && !normalizedEmail.endsWith('@student.tce.edu')) {
      setError('Use your @tce.edu (faculty) or @student.tce.edu (student) email.');
      return;
    }

    try {
      const user = await login.mutateAsync({
        email: normalizedEmail,
        password,
      });
      const target = user.role ? user.role.toLowerCase() : 'student';
      router.push(`/${target}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid email or password.');
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-bg text-fg px-4 py-12">
      <Image
        src="/images/tce-bg.webp"
        alt=""
        fill
        priority
        sizes="100vw"
        aria-hidden="true"
        className="object-cover object-center scale-105 blur-md"
      />
      <div aria-hidden="true" className="absolute inset-0 bg-primary/35 backdrop-blur-[2px]" />

      <main className="relative z-10 w-full max-w-md">
        <div className="rounded-2xl border border-border border-t-4 border-t-primary bg-surface/95 backdrop-blur-md p-7 sm:p-9 shadow-lg space-y-6">
          <div className="flex items-center justify-between gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-fg hover:text-primary transition-colors"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to home
            </Link>
            <Link
              href="/"
              className="rounded-md border border-border bg-surface px-2.5 py-1 shadow-sm"
            >
              <Image
                src="/images/tce-logo.png"
                alt="Thiagarajar College of Engineering"
                width={938}
                height={241}
                priority
                className="h-8 w-auto object-contain"
              />
            </Link>
          </div>

          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-fg">Sign in</h1>
            <p className="mt-1.5 text-sm text-muted-fg">
              Use your Thiagarajar College of Engineering account to continue.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-md border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-fg mb-1.5">
                TCE Email
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-fg"
                  aria-hidden="true"
                />
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="College mail ID"
                  className="w-full rounded-md border border-border bg-bg pl-10 pr-3 py-2.5 text-sm text-fg placeholder:text-muted-fg focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-fg mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-fg"
                  aria-hidden="true"
                />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyUp={(e) => setCapsLock(e.getModifierState('CapsLock'))}
                  placeholder="Password"
                  className="w-full rounded-md border border-border bg-bg pl-10 pr-10 py-2.5 text-sm text-fg placeholder:text-muted-fg focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-2.5 text-muted-fg hover:text-fg"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {capsLock && <p className="mt-1.5 text-xs text-warning">Caps Lock is on.</p>}
            </div>

            <Button type="submit" disabled={login.isPending} className="w-full py-2.5 text-sm">
              {login.isPending ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-fg">
            Forgot password? Contact{' '}
            <a href="mailto:admin@tce.edu" className="font-medium text-primary hover:underline">
              admin@tce.edu
            </a>
          </p>
        </div>
      </main>
    </div>
  );
}
