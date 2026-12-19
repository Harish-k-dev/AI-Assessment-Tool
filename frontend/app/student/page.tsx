'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQueries } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
} from 'lucide-react';
import { api } from '@/api';
import { ScrollReveal } from '@/components/animations/ScrollReveal';
import { TextType } from '@/components/animations/TextType';
import { ErrorState } from '@/components/common/ErrorState';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { AssignmentCard } from '@/components/student/AssignmentCard';
import { SpotlightCard } from '@/components/student/SpotlightCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { useMe } from '@/lib/queries/auth';
import { useMySubjects } from '@/lib/queries/student';
import type { StudentAssignmentOut, SubjectOut } from '@/lib/types';

interface TaggedAssignment {
  assignment: StudentAssignmentOut;
  subject: SubjectOut;
}

function StudentDashboardContent() {
  const { data: me } = useMe();
  const searchParams = useSearchParams();
  const viewParam = searchParams.get('view');
  const view: 'all' | 'active' | 'completed' =
    viewParam === 'active' || viewParam === 'completed' ? viewParam : 'all';

  const {
    data: subjects = [],
    isLoading: subjectsLoading,
    isError: subjectsError,
    error: subjectsErrObj,
    refetch: refetchSubjects,
  } = useMySubjects();

  const assignmentQueries = useQueries({
    queries: subjects.map((subject) => ({
      queryKey: ['assignments', subject.id],
      queryFn: () => api.get<StudentAssignmentOut[]>(`/subjects/${subject.id}/assignments`),
      enabled: Boolean(subject.id),
    })),
  });

  const isLoading = subjectsLoading || assignmentQueries.some((q) => q.isLoading);
  const failedQuery = assignmentQueries.find((q) => q.isError);

  if (subjectsError) {
    return (
      <ErrorState
        message={subjectsErrObj instanceof Error ? subjectsErrObj.message : 'Unable to load subjects.'}
        onRetry={() => refetchSubjects()}
      />
    );
  }

  if (failedQuery) {
    return (
      <ErrorState
        message={failedQuery.error instanceof Error ? failedQuery.error.message : 'Unable to load assignments.'}
        onRetry={() => assignmentQueries.forEach((q) => q.refetch())}
      />
    );
  }

  const allItems: TaggedAssignment[] = subjects.flatMap((subject, idx) => {
    const list = assignmentQueries[idx]?.data ?? [];
    return list.map((assignment) => ({ assignment, subject }));
  });

  const nowMs = Date.now();
  const sevenDaysMs = 7 * 24 * 3_600_000;

  const dueSoon = allItems
    .filter(({ assignment }) => {
      if (assignment.status !== 'PUBLISHED' || !assignment.deadline) return false;
      const diff = new Date(assignment.deadline).getTime() - nowMs;
      return diff >= -24 * 3_600_000 && diff <= sevenDaysMs;
    })
    .sort(
      (a, b) =>
        new Date(a.assignment.deadline ?? 0).getTime() -
        new Date(b.assignment.deadline ?? 0).getTime()
    );

  const activeAssignments = allItems
    .filter(({ assignment }) => assignment.status !== 'MARKS_RELEASED')
    .sort((a, b) => {
      if (!a.assignment.deadline && !b.assignment.deadline) return 0;
      if (!a.assignment.deadline) return 1;
      if (!b.assignment.deadline) return -1;
      return new Date(a.assignment.deadline).getTime() - new Date(b.assignment.deadline).getTime();
    });

  const completedAssignments = allItems.filter(
    ({ assignment }) => assignment.status === 'MARKS_RELEASED'
  );

  return (
    <div className="space-y-12">
      <section
        aria-labelledby="welcome-heading"
        className="relative overflow-hidden rounded-3xl border border-border bg-surface p-7 sm:p-10 shadow-sm"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-primary/[0.06] blur-3xl dark:bg-primary/[0.12]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-16 h-64 w-64 rounded-full bg-accent/[0.12] blur-3xl dark:bg-accent/[0.08]"
        />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3.5 max-w-3xl">
            <h1
              id="welcome-heading"
              className="font-heading text-[clamp(2rem,3.5vw,3rem)] font-semibold leading-[1.12] tracking-tight text-secondary"
            >
              {me?.name ? `Welcome back, ${me.name}` : 'My dashboard'}
            </h1>

            <div className="flex flex-wrap items-center gap-2.5 min-h-[32px]">
              <div className="text-lg sm:text-xl font-medium text-primary">
                <TextType
                  as="span"
                  text={[
                    'Stay ahead of your deadlines.',
                    'Organize your assignments.',
                    'Your academic journey starts here.',
                    'Learn. Submit. Improve.',
                  ]}
                  typingSpeed={50}
                  pauseDuration={2200}
                  deletingSpeed={30}
                  deleteMode="backspace"
                  typeEffect="fade"
                  mistakes={0}
                  cursorStyle="bar"
                  cursorGlide={true}
                  showCursor={true}
                  startOnVisible={true}
                  loop={true}
                />
              </div>
            </div>

            <p className="text-base sm:text-[17px] leading-relaxed text-muted-fg max-w-2xl">
              View upcoming coursework deadlines, submit reports with confidence, and review your
              officially released marks and criterion feedback.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <a
              href={view === 'completed' ? '#completed-assignments' : '#active-assignments'}
              className="group inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl bg-primary px-6 text-base font-semibold text-primary-fg shadow-sm hover:bg-primary-hover active:scale-[0.985] transition-all w-full sm:w-auto"
            >
              <span>{view === 'completed' ? 'View completed' : 'View assignments'}</span>
              <ArrowDown
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-y-0.5"
                aria-hidden="true"
              />
            </a>
          </div>
        </div>
      </section>

      {isLoading ? (
        <CardSkeletonList count={4} />
      ) : (
        <>
          {view === 'all' && (
            <ScrollReveal>
              <section id="upcoming-deadlines" aria-labelledby="due-soon-heading" className="space-y-5 scroll-mt-24">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-warning/15 text-warning">
                      <CalendarClock className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h2
                      id="due-soon-heading"
                      className="font-heading text-2xl sm:text-[26px] font-semibold text-secondary"
                    >
                      Upcoming deadlines
                    </h2>
                  </div>
                  {dueSoon.length > 0 ? (
                    <span className="rounded-full border border-border bg-surface px-3.5 py-1 text-[13px] font-semibold text-fg tabular-nums">
                      {dueSoon.length} due within 7 days
                    </span>
                  ) : null}
                </div>

                {dueSoon.length === 0 ? (
                  <EmptyState
                    title="No upcoming deadlines"
                    description="Assignments due within the next 7 days will appear here automatically."
                  />
                ) : (
                  <div className="space-y-4">
                    {dueSoon.map(({ assignment, subject }, idx) => (
                      <AssignmentCard
                        key={assignment.id}
                        assignment={assignment}
                        subjectLabel={`${subject.code} • ${subject.name}`}
                        index={idx}
                      />
                    ))}
                  </div>
                )}
              </section>
            </ScrollReveal>
          )}

          {(view === 'all' || view === 'active') && (
            <ScrollReveal delayMs={25}>
              <section id="active-assignments" aria-labelledby="active-assignments-heading" className="space-y-5 scroll-mt-24">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <ClipboardList className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h2
                      id="active-assignments-heading"
                      className="font-heading text-2xl sm:text-[26px] font-semibold text-secondary"
                    >
                      Active assignments
                    </h2>
                  </div>
                  {activeAssignments.length > 0 ? (
                    <span className="rounded-full border border-border bg-surface px-3.5 py-1 text-[13px] font-semibold text-fg tabular-nums">
                      {activeAssignments.length} active
                    </span>
                  ) : null}
                </div>

                {activeAssignments.length === 0 ? (
                  <EmptyState
                    title="No active assignments"
                    description="Published assignments across your enrolled courses will appear here."
                  />
                ) : (
                  <div className="space-y-4">
                    {activeAssignments.map(({ assignment, subject }, idx) => (
                      <AssignmentCard
                        key={assignment.id}
                        assignment={assignment}
                        subjectLabel={`${subject.code} • ${subject.name}`}
                        index={idx}
                      />
                    ))}
                  </div>
                )}
              </section>
            </ScrollReveal>
          )}

          {view === 'all' && (
            <ScrollReveal delayMs={40}>
              <section aria-labelledby="subjects-heading" className="space-y-5">
                <div className="flex items-center gap-3">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <BookOpen className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h2
                    id="subjects-heading"
                    className="font-heading text-2xl sm:text-[26px] font-semibold text-secondary"
                  >
                    My subjects
                  </h2>
                </div>

                {subjects.length === 0 ? (
                  <EmptyState
                    title="No subjects enrolled"
                    description="Contact the administrator if your subject enrollments are missing."
                  />
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {subjects.map((subject, idx) => {
                      const list = assignmentQueries[idx]?.data ?? [];
                      const openCount = list.filter((a) => a.status === 'PUBLISHED').length;
                      const totalCount = list.length;

                      return (
                        <Link
                          key={subject.id}
                          href={`/student/subjects/${subject.id}`}
                          className="group block rounded-2xl focus-visible:outline-none"
                        >
                          <SpotlightCard
                            style={{ animationDelay: `${Math.min(idx, 6) * 50}ms` }}
                            className="animate-fade-up h-full p-6 sm:p-7 flex flex-col justify-between gap-6"
                          >
                            <div className="space-y-3">
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center rounded-lg bg-primary/10 px-3 py-1 text-[13px] font-semibold text-primary">
                                  {subject.code}
                                </span>
                                {subject.department ? (
                                  <span className="text-[13px] font-medium text-muted-fg">
                                    {subject.department}
                                  </span>
                                ) : null}
                              </div>

                              <h3 className="font-heading text-xl sm:text-[21px] font-semibold leading-snug text-secondary group-hover:text-primary transition-colors break-words">
                                {subject.name}
                              </h3>

                              <p className="text-[15px] text-muted-fg tabular-nums">
                                {openCount} open • {totalCount} total{' '}
                                {totalCount === 1 ? 'assignment' : 'assignments'}
                              </p>
                            </div>

                            <div className="flex items-center justify-between border-t border-border pt-4 text-base font-semibold text-primary">
                              <span>View subject</span>
                              <ArrowRight
                                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1.5"
                                aria-hidden="true"
                              />
                            </div>
                          </SpotlightCard>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </section>
            </ScrollReveal>
          )}

          {(view === 'all' || view === 'completed') && (
            <ScrollReveal delayMs={60}>
              <section id="completed-assignments" aria-labelledby="released-heading" className="space-y-5 scroll-mt-24">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-success/15 text-success">
                      <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h2
                      id="released-heading"
                      className="font-heading text-2xl sm:text-[26px] font-semibold text-secondary"
                    >
                      Completed assignments
                    </h2>
                  </div>
                  {completedAssignments.length > 0 ? (
                    <span className="rounded-full border border-border bg-surface px-3.5 py-1 text-[13px] font-semibold text-fg tabular-nums">
                      {completedAssignments.length} completed
                    </span>
                  ) : null}
                </div>

                {completedAssignments.length === 0 ? (
                  <EmptyState
                    title="No completed assignments yet"
                    description="Assignments with officially released marks and feedback will appear here."
                  />
                ) : (
                  <div className="space-y-4">
                    {completedAssignments.map(({ assignment, subject }, idx) => (
                      <AssignmentCard
                        key={assignment.id}
                        assignment={assignment}
                        subjectLabel={`${subject.code} • ${subject.name}`}
                        index={idx}
                      />
                    ))}
                  </div>
                )}
              </section>
            </ScrollReveal>
          )}
        </>
      )}
    </div>
  );
}

export default function StudentDashboardPage() {
  return (
    <Suspense fallback={<CardSkeletonList count={4} />}>
      <StudentDashboardContent />
    </Suspense>
  );
}
