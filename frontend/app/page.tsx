import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  GraduationCap,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Upload,
  Users,
} from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

const FEATURES = [
  {
    title: 'Rubric-aligned evaluation',
    description:
      'Every assignment is scored against structured criteria and maximum marks defined by faculty, with clear written reasons for each criterion.',
    icon: ClipboardCheck,
  },
  {
    title: 'PDF, DOCX & Google Forms',
    description:
      'Submit written answers and project reports as PDF or DOCX files up to 20 MB, or complete linked Google Form assessments.',
    icon: FileText,
  },
  {
    title: 'Transparent late penalties',
    description:
      'Deadlines, per-day late deductions, penalty caps, and hard cutoffs are calculated consistently in code—never guessed.',
    icon: Clock,
  },
  {
    title: 'Group coursework support',
    description:
      'Form assignment groups with enrolled classmates, submit once for the team, and receive individual or shared marks.',
    icon: Users,
  },
  {
    title: 'Faculty-verified mark release',
    description:
      'Marks and criterion feedback remain hidden until faculty review flagged submissions and explicitly release results.',
    icon: ShieldCheck,
  },
  {
    title: 'Institution-only access',
    description:
      'Restricted to active @tce.edu accounts provisioned by the college administrator, with full audit logging on mark changes.',
    icon: Lock,
  },
];

const MECHANISM_STEPS = [
  {
    step: '1',
    title: 'Assignment & rubric setup',
    description:
      'Faculty create the assignment, set the deadline and late-penalty rules, define rubric criteria, and optionally upload reference samples before publishing.',
    icon: Layers,
  },
  {
    step: '2',
    title: 'Student submission',
    description:
      'Enrolled students view published coursework, form groups if required, and upload PDF or DOCX files. Multiple attempts are tracked with the latest marked as active.',
    icon: Upload,
  },
  {
    step: '3',
    title: 'Assisted criterion evaluation',
    description:
      'After the deadline, the evaluation worker extracts text, scores each rubric criterion with quoted evidence, and flags uncertain items for human review.',
    icon: Sparkles,
  },
  {
    step: '4',
    title: 'Faculty review & release',
    description:
      'Faculty inspect the document alongside scores, adjust marks or add remarks where needed, and release final marks to students.',
    icon: CheckCircle2,
  },
];

const STUDENT_GUIDE = [
  'Sign in with your @tce.edu account.',
  'Open a subject from the top bar or dashboard to see published assignments and deadlines.',
  'For group assignments, create or join a group with enrolled classmates before the deadline.',
  'Upload a PDF or DOCX file (max 20 MB). If you resubmit, your latest attempt counts for marks.',
  'Check the Result page once your faculty releases marks to view criterion-wise scores, reasons, and any late penalty.',
];

const FACULTY_GUIDE = [
  'Sign in with your @tce.edu faculty account and open your assigned subject.',
  'Use the assignment wizard to enter instructions, rubric criteria matching the total marks, and deadline rules.',
  'Save and publish the assignment so enrolled students can view and submit.',
  'Open the Evaluation dashboard to review flagged submissions, adjust criterion marks if needed, and add remarks.',
  'Confirm the release summary to publish final marks and feedback to students.',
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-bg text-fg flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-border bg-primary text-primary-fg">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-surface/15">
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="leading-tight">
              <span className="font-heading text-sm font-semibold block">TCE Assignments</span>
              <span className="text-[11px] opacity-85 block">Thiagarajar College of Engineering</span>
            </div>
          </Link>

          <nav aria-label="Primary navigation" className="flex items-center gap-2 sm:gap-4">
            <a
              href="#features"
              className="hidden sm:inline-block text-xs font-medium opacity-90 hover:opacity-100"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="hidden sm:inline-block text-xs font-medium opacity-90 hover:opacity-100"
            >
              How it works
            </a>
            <a
              href="#guide"
              className="hidden sm:inline-block text-xs font-medium opacity-90 hover:opacity-100"
            >
              User guide
            </a>
            <ThemeToggle className="text-primary-fg hover:bg-surface/15" />
            <Link
              href="/login"
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-accent px-3.5 text-xs font-semibold text-accent-fg hover:opacity-90 transition-opacity"
            >
              Sign in
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-border bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
            <div className="max-w-3xl">
              <span className="inline-flex items-center rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-fg">
                Thiagarajar College of Engineering
              </span>
              <h1 className="mt-4 font-heading text-3xl font-semibold tracking-tight text-secondary sm:text-4xl">
                Structured assignment submission and rubric-based evaluation
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-fg">
                A dedicated platform for TCE students and faculty to submit coursework, evaluate
                responses against clear rubrics, verify marks with human oversight, and release
                transparent feedback.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/login"
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-fg hover:bg-primary-hover transition-colors"
                >
                  Sign in with @tce.edu
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex h-10 items-center rounded-md border border-border bg-bg px-4 text-sm font-medium text-fg hover:bg-surface transition-colors"
                >
                  See how it works
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="max-w-2xl">
            <h2 className="font-heading text-2xl font-semibold text-secondary">
              Platform features
            </h2>
            <p className="mt-2 text-sm text-muted-fg">
              Built for clarity, consistent grading, and clear accountability across every subject.
            </p>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="rounded-lg border border-border bg-surface p-5 flex flex-col gap-3"
                >
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-heading text-base font-semibold text-secondary">
                    {feature.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-fg">{feature.description}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Working Mechanism */}
        <section id="how-it-works" className="border-y border-border bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <div className="max-w-2xl">
              <h2 className="font-heading text-2xl font-semibold text-secondary">
                How it works
              </h2>
              <p className="mt-2 text-sm text-muted-fg">
                Every assignment follows a controlled four-stage lifecycle from publication to mark release.
              </p>
            </div>

            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {MECHANISM_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="rounded-lg border border-border bg-bg p-5 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-fg tabular-nums">
                        {item.step}
                      </span>
                      <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
                    </div>
                    <h3 className="font-heading text-base font-semibold text-secondary">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-fg">{item.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How to Use Guide */}
        <section id="guide" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="max-w-2xl">
            <h2 className="font-heading text-2xl font-semibold text-secondary">
              How to use the platform
            </h2>
            <p className="mt-2 text-sm text-muted-fg">
              Follow the steps for your role. Access requires an active @tce.edu account provisioned by the administrator.
            </p>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <div className="rounded-lg border border-border bg-surface p-6">
              <h3 className="font-heading text-lg font-semibold text-secondary">
                For students
              </h3>
              <ol className="mt-4 space-y-3 text-sm text-fg">
                {STUDENT_GUIDE.map((step, idx) => (
                  <li key={step} className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-fg tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed text-muted-fg">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-lg border border-border bg-surface p-6">
              <h3 className="font-heading text-lg font-semibold text-secondary">
                For faculty
              </h3>
              <ol className="mt-4 space-y-3 text-sm text-fg">
                {FACULTY_GUIDE.map((step, idx) => (
                  <li key={step} className="flex items-start gap-3">
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-secondary text-[11px] font-semibold text-secondary-fg tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed text-muted-fg">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 text-xs text-muted-fg sm:flex-row sm:items-center sm:px-6">
          <span>TCE Assignment Evaluation Platform • Thiagarajar College of Engineering</span>
          <Link href="/login" className="font-medium text-primary hover:underline">
            Sign in with @tce.edu
          </Link>
        </div>
      </footer>
    </div>
  );
}
