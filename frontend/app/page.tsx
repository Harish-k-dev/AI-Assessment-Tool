import Link from 'next/link';
import { BookOpen, GraduationCap, Shield, Users } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

const ROLES = [
  {
    title: 'Faculty Portal',
    description: 'Create assignments, configure rubrics, review AI-assisted evaluations, and release marks.',
    href: '/faculty',
    icon: BookOpen,
  },
  {
    title: 'Student Portal',
    description: 'View published assignments, submit reports, manage groups, and check released results.',
    href: '/student',
    icon: Users,
  },
  {
    title: 'Admin Portal',
    description: 'Manage @tce.edu users, import CSV rosters, map subjects, and inspect audit logs.',
    href: '/admin',
    icon: Shield,
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-bg text-fg flex flex-col">
      <header className="flex h-14 items-center justify-between border-b border-border bg-surface px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-fg">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="font-heading text-sm font-semibold">TCE AI Assessment Tool</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-fg hover:bg-primary-hover transition-colors"
          >
            Sign in
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <div className="max-w-3xl w-full text-center mb-10">
          <span className="inline-flex items-center rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted-fg mb-4">
            Thiagarajar College of Engineering • Demo Prototype
          </span>
          <h1 className="font-heading text-3xl sm:text-4xl font-semibold tracking-tight text-fg">
            AI-Assisted Assignment Evaluation
          </h1>
          <p className="mt-3 text-sm sm:text-base text-muted-fg">
            Select a role below to explore the frontend interface in mock mode.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-3 max-w-4xl w-full">
          {ROLES.map((role) => {
            const Icon = role.icon;
            return (
              <Link
                key={role.href}
                href={role.href}
                className="group rounded-lg border border-border bg-surface p-6 transition-all hover:border-primary/50 hover:shadow-md flex flex-col justify-between"
              >
                <div>
                  <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h2 className="font-heading text-lg font-semibold text-fg group-hover:text-primary transition-colors">
                    {role.title}
                  </h2>
                  <p className="mt-2 text-sm text-muted-fg">{role.description}</p>
                </div>
                <span className="mt-5 text-xs font-medium text-primary">
                  Open {role.title} →
                </span>
              </Link>
            );
          })}
        </div>
      </main>
    </div>
  );
}
