'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Eye, EyeOff, GraduationCap, Lock, Mail } from 'lucide-react';
import { api } from '@/api';
import { Button } from '@/components/ui/Button';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail.endsWith('@tce.edu') && !normalizedEmail.endsWith('@student.tce.edu')) {
      setError('Only @tce.edu accounts are permitted to sign in.');
      return;
    }

    setLoading(true);
    try {
      const user = await api.post<{ role: string }>('/auth/login', {
        email: normalizedEmail,
        password,
      });
      const target = user.role ? user.role.toLowerCase() : 'student';
      router.push(`/${target}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg text-fg flex flex-col">
      <header className="flex h-16 items-center justify-between border-b border-border bg-primary px-6 text-primary-fg">
        <Link href="/" className="flex items-center gap-2.5 hover:opacity-90">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary-fg/15">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="font-heading text-sm font-semibold">TCE AI Assessment Tool</span>
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-lg rounded-xl border border-border bg-surface p-8 sm:p-10 shadow-sm space-y-6">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm text-muted-fg hover:text-fg"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to home
            </Link>
            <h1 className="mt-4 font-heading text-3xl font-semibold text-fg">Sign in</h1>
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
                <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-fg" />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@tce.edu"
                  className="w-full rounded-md border border-muted-fg/40 bg-bg pl-10 pr-3 py-2.5 text-sm text-fg placeholder:text-muted-fg focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-fg mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-fg" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyUp={(e) => setCapsLock(e.getModifierState('CapsLock'))}
                  placeholder="Enter your password"
                  className="w-full rounded-md border border-muted-fg/40 bg-bg pl-10 pr-10 py-2.5 text-sm text-fg placeholder:text-muted-fg focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-2.5 text-muted-fg hover:text-fg"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {capsLock && (
                <p className="mt-1.5 text-xs text-warning">Caps Lock is on.</p>
              )}
            </div>

            <Button type="submit" disabled={loading} className="w-full py-2.5 text-sm">
              {loading ? 'Signing in...' : 'Sign in'}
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
