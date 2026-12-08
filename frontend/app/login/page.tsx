'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { GraduationCap, Lock, Mail } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

type Role = 'faculty' | 'student' | 'admin';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('test@tce.edu');
  const [password, setPassword] = useState('testuser');
  const [role, setRole] = useState<Role>('faculty');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail.endsWith('@tce.edu')) {
      setError('Only @tce.edu accounts are permitted.');
      return;
    }

    if (normalizedEmail !== 'test@tce.edu' || password !== 'testuser') {
      setError('Invalid credentials. Use test@tce.edu / testuser for the demo.');
      return;
    }

    router.push(`/${role}`);
  };

  return (
    <div className="min-h-screen bg-bg text-fg flex flex-col">
      <header className="flex h-14 items-center justify-between border-b border-border bg-surface px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-fg">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="font-heading text-sm font-semibold">TCE AI Assessment Tool</span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-lg border border-border bg-surface p-6 sm:p-8 shadow-sm">
          <div className="mb-6 text-center">
            <h1 className="font-heading text-2xl font-semibold text-fg">Sign in</h1>
            <p className="mt-1 text-sm text-muted-fg">
              Demo login for Thiagarajar College of Engineering
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-xs font-medium text-fg mb-1.5">
                TCE Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-fg" />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="test@tce.edu"
                  className="w-full rounded-md border border-border bg-bg pl-9 pr-3 py-2 text-sm text-fg placeholder:text-muted-fg focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-medium text-fg mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-fg" />
                <input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="testuser"
                  className="w-full rounded-md border border-border bg-bg pl-9 pr-3 py-2 text-sm text-fg placeholder:text-muted-fg focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-fg mb-1.5">Select Role</span>
              <div className="grid grid-cols-3 gap-2">
                {(['faculty', 'student', 'admin'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`rounded-md border px-3 py-2 text-xs font-medium capitalize transition-colors ${
                      role === r
                        ? 'border-primary bg-primary text-primary-fg'
                        : 'border-border bg-bg text-muted-fg hover:text-fg'
                    }`}
                  >
                    {r}
                  </button>
                ))}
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

            <Button type="submit" className="w-full">
              Sign in as {role.charAt(0).toUpperCase() + role.slice(1)}
            </Button>
          </form>

          <div className="mt-5 rounded-md border border-border bg-bg px-3 py-2.5 text-xs text-muted-fg">
            <span className="font-medium text-fg">Demo credentials:</span>{' '}
            <code>test@tce.edu</code> / <code>testuser</code>
          </div>
        </div>
      </main>
    </div>
  );
}
