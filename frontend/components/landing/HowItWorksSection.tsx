'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';

type RoleTab = 'faculty' | 'student' | 'admin';

const ROLE_STEPS: Record<RoleTab, { title: string; detail: string }[]> = {
  faculty: [
    {
      title: 'Create assignment',
      detail: 'Pick a course, type, instructions, and core idea.',
    },
    {
      title: 'Set rubric and rules',
      detail: 'Add criterion marks, late penalty, and cutoff days.',
    },
    {
      title: 'Publish to students',
      detail: 'Verify details, then save or publish.',
    },
    {
      title: 'Review and release',
      detail: 'Run AI drafts, adjust final marks, and release.',
    },
  ],
  student: [
    {
      title: 'Sign in',
      detail: 'View active assignments and upcoming deadlines.',
    },
    {
      title: 'Form a team',
      detail: 'For group work, invite classmates before the deadline.',
    },
    {
      title: 'Submit your work',
      detail: 'Upload PDF or DOCX, or complete the form.',
    },
    {
      title: 'View released marks',
      detail: 'See criterion scores, reasons, and late penalties.',
    },
  ],
  admin: [
    {
      title: 'Add users',
      detail: 'Create accounts individually or import via CSV.',
    },
    {
      title: 'Map courses',
      detail: 'Assign faculty and enroll students per subject.',
    },
    {
      title: 'Manage access',
      detail: 'Activate or deactivate accounts without losing records.',
    },
    {
      title: 'Check audit log',
      detail: 'Filter edits by actor, entity, and date.',
    },
  ],
};

const LIFECYCLE_STAGES = [
  'Draft',
  'Saved',
  'Published',
  'Evaluating',
  'Review',
  'Released',
] as const;

export function HowItWorksSection() {
  const [role, setRole] = useState<RoleTab>('faculty');
  const steps = ROLE_STEPS[role];

  return (
    <section id="how-it-works" className="scroll-mt-20 border-b border-border bg-bg py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-heading text-2xl font-semibold text-fg sm:text-3xl">
            How it works
          </h2>

          <div
            role="tablist"
            aria-label="Workflow by role"
            className="inline-flex rounded-lg border border-border bg-surface p-1"
          >
            {(
              [
                { id: 'faculty', label: 'Faculty' },
                { id: 'student', label: 'Students' },
                { id: 'admin', label: 'Admins' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={role === item.id}
                onClick={() => setRole(item.id)}
                className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors ${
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

        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, idx) => (
            <li
              key={step.title}
              className="rounded-xl border border-border bg-surface p-6 space-y-2.5"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-fg tabular-nums">
                {idx + 1}
              </span>
              <h3 className="font-heading text-base font-semibold text-fg">{step.title}</h3>
              <p className="text-sm text-muted-fg">{step.detail}</p>
            </li>
          ))}
        </ol>

        <div className="rounded-xl border border-border bg-surface p-6">
          <ol
            aria-label="Assignment lifecycle"
            className="flex flex-wrap items-start justify-between gap-4 md:flex-nowrap"
          >
            {LIFECYCLE_STAGES.map((stage, idx) => {
              const isLast = idx === LIFECYCLE_STAGES.length - 1;
              return (
                <li
                  key={stage}
                  className="flex flex-1 min-w-[90px] flex-col items-center text-center gap-2"
                >
                  <div className="flex w-full items-center">
                    <div
                      aria-hidden="true"
                      className={`hidden md:block h-px flex-1 ${idx === 0 ? 'bg-transparent' : 'bg-border'}`}
                    />
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                        isLast
                          ? 'bg-primary text-primary-fg'
                          : 'border border-border bg-bg text-fg'
                      }`}
                    >
                      {isLast ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : idx + 1}
                    </span>
                    <div
                      aria-hidden="true"
                      className={`hidden md:block h-px flex-1 ${isLast ? 'bg-transparent' : 'bg-border'}`}
                    />
                  </div>
                  <span className="text-sm font-medium text-fg">{stage}</span>
                  {isLast && (
                    <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                      Students see marks
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
