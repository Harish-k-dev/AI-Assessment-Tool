'use client';

import { type KeyboardEvent, useEffect, useRef, useState } from 'react';

type RoleTab = 'faculty' | 'student' | 'admin';

const TABS: readonly { id: RoleTab; label: string }[] = [
  { id: 'faculty', label: 'Faculty' },
  { id: 'student', label: 'Students' },
  { id: 'admin', label: 'Admins' },
];

const ROLE_STEPS: Record<RoleTab, readonly { title: string; detail: string }[]> = {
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

const ROLE_LIFECYCLES: Record<
  RoleTab,
  {
    heading: string;
    stages: readonly { label: string; stepIndex: number; badge?: string }[];
  }
> = {
  faculty: {
    heading: 'Assignment lifecycle',
    stages: [
      { label: 'Draft', stepIndex: 0 },
      { label: 'Saved', stepIndex: 1 },
      { label: 'Published', stepIndex: 2 },
      { label: 'Evaluating', stepIndex: 3 },
      { label: 'Review', stepIndex: 3 },
      { label: 'Released', stepIndex: 3, badge: 'Students see marks' },
    ],
  },
  student: {
    heading: 'Submission lifecycle',
    stages: [
      { label: 'Assigned', stepIndex: 0 },
      { label: 'Team formed', stepIndex: 1 },
      { label: 'Submitted', stepIndex: 2 },
      { label: 'Marks hidden', stepIndex: 2 },
      { label: 'Released', stepIndex: 3, badge: 'Students see marks' },
    ],
  },
  admin: {
    heading: 'Admin workflow',
    stages: [
      { label: 'Users added', stepIndex: 0 },
      { label: 'Courses mapped', stepIndex: 1 },
      { label: 'Access managed', stepIndex: 2 },
      { label: 'Audit logged', stepIndex: 3 },
    ],
  },
};

export function HowItWorksSection() {
  const [role, setRole] = useState<RoleTab>('faculty');
  const [activeStep, setActiveStep] = useState(0);
  const [panelVisible, setPanelVisible] = useState(true);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const steps = ROLE_STEPS[role];
  const lifecycle = ROLE_LIFECYCLES[role];

  useEffect(() => {
    setPanelVisible(false);
    const frame = requestAnimationFrame(() => setPanelVisible(true));
    return () => cancelAnimationFrame(frame);
  }, [role]);

  function selectTab(nextRole: RoleTab, focusIndex?: number) {
    setRole(nextRole);
    setActiveStep(0);
    if (focusIndex !== undefined) {
      tabRefs.current[focusIndex]?.focus();
    }
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex = index;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % TABS.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + TABS.length) % TABS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = TABS.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    selectTab(TABS[nextIndex].id, nextIndex);
  }

  return (
    <section
      id="how-it-works"
      className="flex min-h-[calc(100svh-4rem)] scroll-mt-16 flex-col justify-center border-b border-border bg-bg py-16"
    >
      <div className="mx-auto w-full max-w-6xl space-y-12 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border">
          <h2 className="pb-4 font-heading text-2xl font-semibold text-secondary sm:text-3xl lg:text-4xl">
            How it works
          </h2>

          <div
            role="tablist"
            aria-label="Workflow by role"
            className="flex items-center gap-6"
          >
            {TABS.map((item, idx) => {
              const isSelected = role === item.id;
              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  id={`tab-${item.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`panel-${item.id}`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => selectTab(item.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`-mb-px border-b-2 pb-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg ${
                    isSelected
                      ? 'border-primary text-fg'
                      : 'border-transparent text-muted-fg hover:text-fg'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          id={`panel-${role}`}
          role="tabpanel"
          aria-labelledby={`tab-${role}`}
          tabIndex={0}
          className={`transition-opacity duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-bg motion-reduce:transition-none ${
            panelVisible ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-14">
            <ol className="lg:col-span-7">
              {steps.map((step, idx) => {
                const isLast = idx === steps.length - 1;
                const isActive = activeStep === idx;
                return (
                  <li
                    key={step.title}
                    className="grid grid-cols-[2.5rem_1fr] gap-4"
                  >
                    <div className="flex flex-col items-center">
                      <span
                        className={`pt-0.5 text-base font-bold tabular-nums ${
                          isLast ? 'text-primary' : 'text-secondary'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      {!isLast && (
                        <span
                          aria-hidden="true"
                          className="my-2 w-px flex-1 bg-border"
                        />
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveStep(idx)}
                      aria-pressed={isActive}
                      className={`w-full pb-8 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:pb-10 ${
                        isLast ? 'pb-0 lg:pb-0' : ''
                      }`}
                    >
                      <h3
                        className={`font-heading text-base font-semibold lg:text-lg ${
                          isLast ? 'text-primary' : 'text-fg'
                        }`}
                      >
                        {step.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-muted-fg lg:text-base">
                        {step.detail}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ol>

            <aside className="rounded-lg border border-border bg-surface p-6 lg:col-span-5 lg:p-7">
              <h3 className="font-heading text-base font-semibold text-secondary">
                {lifecycle.heading}
              </h3>
              <ol
                aria-label={lifecycle.heading}
                className="mt-5 space-y-0"
              >
                {lifecycle.stages.map((stage, idx) => {
                  const isLast = idx === lifecycle.stages.length - 1;
                  const isCurrent = stage.stepIndex === activeStep;
                  return (
                    <li
                      key={stage.label}
                      aria-current={isCurrent ? 'step' : undefined}
                      className="flex items-stretch gap-3"
                    >
                      <div className="flex w-3 shrink-0 flex-col items-center">
                        <span
                          aria-hidden="true"
                          className={`mt-2 h-2 w-2 rounded-full ${
                            isLast
                              ? 'bg-primary'
                              : isCurrent
                                ? 'bg-secondary'
                                : 'border border-border bg-bg'
                          }`}
                        />
                        {!isLast && (
                          <span
                            aria-hidden="true"
                            className="my-1 w-px flex-1 bg-border"
                          />
                        )}
                      </div>
                      <div
                        className={`flex flex-1 flex-wrap items-center justify-between gap-2 pb-4 text-sm lg:pb-5 lg:text-base ${
                          isLast ? 'pb-0 lg:pb-0' : ''
                        }`}
                      >
                        <span
                          className={
                            isLast
                              ? 'font-semibold text-primary'
                              : isCurrent
                                ? 'font-semibold text-fg'
                                : 'text-muted-fg'
                          }
                        >
                          {stage.label}
                        </span>
                        {stage.badge && (
                          <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                            {stage.badge}
                          </span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
}
