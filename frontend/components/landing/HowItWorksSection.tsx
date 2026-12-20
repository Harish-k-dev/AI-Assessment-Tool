'use client';

import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

type RoleTab = 'faculty' | 'student' | 'admin';

const ROLE_STEPS: Record<RoleTab, { title: string; detail: string }[]> = {
  faculty: [
    {
      title: 'Select course & assignment type',
      detail:
        'Pick an assigned course, enter a title, choose Report, Written, or Google Form, and add student instructions alongside the evaluation core idea.',
    },
    {
      title: 'Configure deadlines & rubric',
      detail:
        'Set maximum marks, daily late penalty, hard cutoff days, individual or team mode, and weighted rubric criteria that sum to the assignment total.',
    },
    {
      title: 'Review & publish',
      detail:
        'Verify every entered detail on the summary tab, then save for later or save and publish directly to enrolled students.',
    },
    {
      title: 'Evaluate, refine & release',
      detail:
        'Trigger AI draft evaluation, inspect flagged criteria or edit final marks, bulk approve unflagged work, and release official results.',
    },
  ],
  student: [
    {
      title: 'Sign in with @student.tce.edu',
      detail:
        'Access your student workspace to view active assignments, upcoming deadlines, and enrolled courses in one place.',
    },
    {
      title: 'Form teams if required',
      detail:
        'For group assignments, create a team and add enrolled classmates by @student.tce.edu email before the deadline locks membership.',
    },
    {
      title: 'Submit & resubmit',
      detail:
        'Upload PDF or DOCX work (up to 20 MB) or complete linked forms. Resubmit anytime before the cutoff; the latest attempt counts.',
    },
    {
      title: 'Inspect released feedback',
      detail:
        'Once faculty release marks, view your criterion-by-criterion breakdown, deduction reasons, any late penalty, and faculty remarks.',
    },
  ],
  admin: [
    {
      title: 'Provision TCE users',
      detail:
        'Add students (@student.tce.edu), faculty (@tce.edu), and administrators individually or import cohorts via CSV.',
    },
    {
      title: 'Create courses & mappings',
      detail:
        'Register subject codes and assign teaching faculty and enrolled students to each course.',
    },
    {
      title: 'Manage account access',
      detail:
        'Activate or deactivate user accounts cleanly while preserving historical assignment and submission records.',
    },
    {
      title: 'Inspect the audit log',
      detail:
        'Filter institutional audit entries by actor, entity, and date range with before-and-after state inspection.',
    },
  ],
};

interface TimelineStage {
  step: number;
  label: string;
  actor: string;
  summary: string;
  studentAccess: string;
  phase: 'prep' | 'active' | 'final';
}

const TIMELINE_STAGES: TimelineStage[] = [
  {
    step: 1,
    label: 'Draft',
    actor: 'Faculty',
    summary: 'Initial setup of course, instructions, core idea, and rubric.',
    studentAccess: 'Hidden from students',
    phase: 'prep',
  },
  {
    step: 2,
    label: 'Saved',
    actor: 'Faculty',
    summary: 'Passed validation checks (future deadline & rubric sum match).',
    studentAccess: 'Hidden from students',
    phase: 'prep',
  },
  {
    step: 3,
    label: 'Published',
    actor: 'Faculty',
    summary: 'Open for student PDF, DOCX, or form submissions until cutoff.',
    studentAccess: 'Open to submit',
    phase: 'active',
  },
  {
    step: 4,
    label: 'Evaluating',
    actor: 'System + AI',
    summary: 'Scores each latest attempt per criterion inside untrusted tags.',
    studentAccess: 'Marks locked',
    phase: 'active',
  },
  {
    step: 5,
    label: 'Ready to review',
    actor: 'Faculty',
    summary: 'Inspects flagged answers, adjusts final marks, and approves.',
    studentAccess: 'Marks locked',
    phase: 'active',
  },
  {
    step: 6,
    label: 'Marks released',
    actor: 'Faculty',
    summary: 'Sets released_at so students view final marks and reasons.',
    studentAccess: 'Results visible',
    phase: 'final',
  },
];

export function HowItWorksSection() {
  const [role, setRole] = useState<RoleTab>('faculty');
  const steps = ROLE_STEPS[role];

  return (
    <section id="how-it-works" className="scroll-mt-20 border-b border-border bg-bg py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-3">
            <div className="h-1 w-14 rounded-full bg-accent" aria-hidden="true" />
            <h2 className="font-heading text-2xl font-semibold text-fg sm:text-3xl">
              How it works
            </h2>
            <p className="text-base leading-relaxed text-muted-fg">
              Every role has a dedicated workspace guarded by role-based access and course
              ownership checks.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Workflow by role"
            className="inline-flex rounded-lg border border-border bg-surface p-1"
          >
            {(
              [
                { id: 'faculty', label: 'For faculty' },
                { id: 'student', label: 'For students' },
                { id: 'admin', label: 'For administrators' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={role === item.id}
                onClick={() => setRole(item.id)}
                className={`rounded-md px-3.5 py-2 text-sm font-medium transition-colors ${
                  role === item.id
                    ? 'bg-primary text-primary-fg'
                    : 'text-muted-fg hover:text-fg'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <ol className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, idx) => (
            <li
              key={step.title}
              className="rounded-lg border border-border bg-surface p-6 space-y-3"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-fg tabular-nums">
                  {idx + 1}
                </span>
                <h3 className="font-heading text-base font-semibold text-fg">{step.title}</h3>
              </div>
              <p className="text-sm leading-relaxed text-muted-fg">{step.detail}</p>
            </li>
          ))}
        </ol>

        <div className="rounded-xl border border-border bg-surface p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
            <div className="space-y-1">
              <h3 className="font-heading text-lg font-semibold text-fg">
                Assignment lifecycle timeline
              </h3>
              <p className="text-sm text-muted-fg">
                Six enforced states track every assignment from draft setup through controlled mark
                release.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-accent bg-accent/20 px-3 py-1 text-fg">
                <EyeOff className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Stages 1–2: Faculty only
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-primary">
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Stages 3–6: Student visible (marks locked until 6)
              </span>
            </div>
          </div>

          <div className="relative">
            <div
              aria-hidden="true"
              className="hidden xl:block absolute left-8 right-8 top-4 h-0.5 bg-gradient-to-r from-accent via-primary to-primary"
            />

            <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {TIMELINE_STAGES.map((stage) => {
                const isPrep = stage.phase === 'prep';
                const isFinal = stage.phase === 'final';
                return (
                  <li key={stage.label} className="relative flex flex-col gap-3">
                    <div className="flex items-center gap-3 xl:flex-col xl:items-start xl:gap-2">
                      <span
                        className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold tabular-nums ${
                          isPrep
                            ? 'border-accent bg-accent text-accent-fg'
                            : isFinal
                              ? 'border-accent bg-primary text-primary-fg'
                              : 'border-primary bg-primary text-primary-fg'
                        }`}
                      >
                        {stage.step}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          isPrep
                            ? 'bg-accent/25 text-fg'
                            : 'bg-primary/10 text-primary'
                        }`}
                      >
                        {stage.actor}
                      </span>
                    </div>

                    <div
                      className={`flex flex-1 flex-col justify-between rounded-lg border p-4 space-y-3 ${
                        isFinal
                          ? 'border-primary/40 bg-accent/10'
                          : isPrep
                            ? 'border-accent/50 bg-bg'
                            : 'border-border bg-bg'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <h4 className="font-heading text-sm font-semibold text-fg">
                          {stage.label}
                        </h4>
                        <p className="text-xs leading-relaxed text-muted-fg">{stage.summary}</p>
                      </div>

                      <div className="border-t border-border pt-2.5 text-[11px] font-medium text-fg">
                        {stage.studentAccess}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
