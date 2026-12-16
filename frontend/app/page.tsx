'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Menu,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';

const FEATURES = [
  {
    icon: FileText,
    title: 'Structured rubric grading',
    description:
      'Faculty define weighted criteria and expected core ideas so every submission is graded consistently.',
  },
  {
    icon: Sparkles,
    title: 'AI-assisted evaluation',
    description:
      'Automated scoring provides criterion-level marks, quoted evidence, and confidence flags for review.',
  },
  {
    icon: ShieldCheck,
    title: 'Controlled mark release',
    description:
      'Students never see marks or feedback until faculty review, approve, and explicitly release results.',
  },
];

const STUDENT_STEPS = [
  { title: 'Sign in with TCE email', desc: 'Access your enrolled subjects and published assignments.' },
  { title: 'Upload your submission', desc: 'Submit PDF/DOCX reports or complete linked Google Forms before the deadline.' },
  { title: 'View released feedback', desc: 'Once faculty release marks, view your criterion breakdown and remarks.' },
];

const FACULTY_STEPS = [
  { title: 'Create & publish rubric', desc: 'Set instructions, core ideas, late penalties, and weighted criteria.' },
  { title: 'Run AI evaluation', desc: 'Queue submissions for automated scoring and inspect flagged answers.' },
  { title: 'Approve & release marks', desc: 'Override any criterion score, approve submissions, and release results.' },
];

export default function LandingPage() {
  const [tab, setTab] = useState<'student' | 'faculty'>('student');
  const [menuOpen, setMenuOpen] = useState(false);
  const steps = tab === 'student' ? STUDENT_STEPS : FACULTY_STEPS;

  return (
    <div className="min-h-screen bg-bg text-fg flex flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-primary text-primary-fg">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary-fg/15">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="font-heading text-base font-semibold">TCE Assignments</span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-8 text-sm font-medium">
            <a href="#features" className="hover:opacity-80">
              Features
            </a>
            <a href="#how-it-works" className="hover:opacity-80">
              How it works
            </a>
            <a href="#footer" className="hover:opacity-80">
              Support
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link href="/login" className="hidden sm:inline-block">
              <Button variant="secondary" size="sm">
                Sign in
              </Button>
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              className="rounded-md p-2 md:hidden hover:bg-primary-fg/10"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-primary-fg/15 px-4 py-3 md:hidden space-y-2 text-sm">
            <a href="#features" onClick={() => setMenuOpen(false)} className="block py-1.5">
              Features
            </a>
            <a href="#how-it-works" onClick={() => setMenuOpen(false)} className="block py-1.5">
              How it works
            </a>
            <Link href="/login" className="block py-1.5 font-semibold">
              Sign in
            </Link>
          </div>
        )}
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 grid gap-12 lg:grid-cols-2 lg:items-center">
          <div className="space-y-6">
            <h1 className="font-heading text-4xl font-semibold tracking-tight text-fg sm:text-5xl">
              Fair, transparent assignment evaluation for TCE
            </h1>
            <p className="text-base text-muted-fg leading-relaxed">
              Submit coursework, run rubric-aligned AI evaluation, and review criterion-level
              feedback in one unified academic workspace.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link href="/login">
                <Button>
                  Sign in
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
              <a
                href="#how-it-works"
                className="text-sm font-medium text-primary hover:underline"
              >
                See how it works
              </a>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-surface p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <p className="text-xs font-medium text-muted-fg">22CS410 • Evaluation Preview</p>
                <p className="font-heading text-base font-semibold text-fg">
                  Importance of Artificial Intelligence
                </p>
              </div>
              <span className="rounded-full bg-success/15 px-3 py-1 text-xs font-medium text-success">
                23 / 25 marks
              </span>
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-md bg-bg p-3">
                <span className="text-fg">AI applications in industry & healthcare</span>
                <span className="font-medium text-fg">9 / 10</span>
              </div>
              <div className="flex items-center justify-between rounded-md bg-bg p-3">
                <span className="text-fg">Societal impact and ethics</span>
                <span className="font-medium text-fg">9 / 10</span>
              </div>
              <div className="flex items-center justify-between rounded-md bg-bg p-3">
                <span className="text-fg">Clarity and structure</span>
                <span className="font-medium text-fg">5 / 5</span>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-fg pt-1">
              <CheckCircle2 className="h-4 w-4 text-success" aria-hidden="true" />
              Reviewed and approved by faculty before release
            </div>
          </div>
        </section>

        <section id="features" className="border-t border-border bg-surface py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
            <h2 className="font-heading text-2xl font-semibold text-fg">
              Built for academic integrity
            </h2>
            <div className="grid gap-6 md:grid-cols-3">
              {FEATURES.map((f) => {
                const Icon = f.icon;
                return (
                  <div
                    key={f.title}
                    className="rounded-lg border border-border bg-bg p-6 space-y-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
                      <h3 className="font-heading text-base font-semibold text-fg">
                        {f.title}
                      </h3>
                    </div>
                    <p className="text-sm text-fg/80 leading-relaxed">{f.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-heading text-2xl font-semibold text-fg">How it works</h2>
            <div className="inline-flex rounded-lg border border-border bg-surface p-1">
              <button
                type="button"
                onClick={() => setTab('student')}
                className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
                  tab === 'student' ? 'bg-primary text-primary-fg' : 'text-muted-fg hover:text-fg'
                }`}
              >
                For students
              </button>
              <button
                type="button"
                onClick={() => setTab('faculty')}
                className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
                  tab === 'faculty' ? 'bg-primary text-primary-fg' : 'text-muted-fg hover:text-fg'
                }`}
              >
                For faculty
              </button>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {steps.map((s, idx) => (
              <div
                key={s.title}
                className="rounded-lg border border-border bg-surface p-6 space-y-3"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-fg">
                    {idx + 1}
                  </span>
                  <h3 className="font-heading text-base font-semibold text-fg">{s.title}</h3>
                </div>
                <p className="text-sm text-fg/80 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer id="footer" className="border-t border-border bg-surface py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4 text-sm text-muted-fg">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Thiagarajar College of Engineering • AI Assessment Platform</span>
          </div>
          <div className="flex flex-wrap gap-6">
            <a href="mailto:admin@tce.edu" className="hover:text-fg">
              Admin: admin@tce.edu
            </a>
            <a href="#how-it-works" className="hover:text-fg">
              User guide
            </a>
            <span>Privacy: @tce.edu accounts only</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
