'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CalendarClock,
  ChevronRight,
  ExternalLink,
  FileText,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { ApiError } from '@/api';
import { ScrollReveal } from '@/components/animations/ScrollReveal';
import { ErrorState } from '@/components/common/ErrorState';
import { CardSkeletonList } from '@/components/common/LoadingSkeleton';
import { AttemptHistory } from '@/components/student/AttemptHistory';
import { SpotlightCard } from '@/components/student/SpotlightCard';
import { SubmitPanel } from '@/components/student/SubmitPanel';
import { DeadlineChip } from '@/components/ui/DeadlineChip';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDateTime, formatMarks } from '@/format';
import { useMySubjects, useStudentAssignmentView } from '@/lib/queries/student';
import type { AssignmentType } from '@/lib/types';

const TYPE_LABEL: Record<AssignmentType, string> = {
  WRITTEN: 'Written assignment',
  REPORT: 'Report',
  GFORM: 'Google Form',
};

export default function StudentAssignmentDetailPage() {
  const params = useParams<{ id: string }>();
  const assignmentId = params?.id ?? '';
  const { data: subjects = [] } = useMySubjects();
  const { data, isLoading, isError, error, refetch } = useStudentAssignmentView(assignmentId);

  if (isLoading) {
    return <CardSkeletonList count={3} />;
  }

  if (isError) {
    if (error instanceof ApiError && error.status === 404) {
      return (
        <EmptyState
          title="Assignment not found"
          description="This assignment is not available or has not been published yet."
          action={
            <Link
              href="/student"
              className="inline-flex min-h-[48px] items-center rounded-xl bg-primary px-6 text-base font-semibold text-primary-fg hover:bg-primary-hover"
            >
              Return to dashboard
            </Link>
          }
        />
      );
    }

    return (
      <ErrorState
        message={error instanceof Error ? error.message : 'Unable to load assignment details.'}
        onRetry={() => refetch()}
      />
    );
  }

  if (!data) return null;

  const { assignment, attempts, penalty_preview } = data;
  const subject = subjects.find((s) => s.id === assignment.subject_id);
  const maxMarks = formatMarks(Number(assignment.max_marks));
  const penaltyPerDay = formatMarks(Number(assignment.late_penalty_per_day));
  const penaltyCap = formatMarks(Number(assignment.late_penalty_cap));

  return (
    <div className="space-y-7">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[15px] text-muted-fg">
        <Link href="/student" className="font-medium text-primary hover:underline">
          Dashboard
        </Link>
        <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        <Link
          href={`/student/subjects/${assignment.subject_id}`}
          className="font-medium text-primary hover:underline"
        >
          {subject ? subject.code : 'Subject'}
        </Link>
        <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="font-medium text-fg truncate max-w-[260px] sm:max-w-md">
          {assignment.title}
        </span>
      </nav>

      {/* Responsive Two-Column Layout */}
      <div className="grid gap-7 lg:grid-cols-12 lg:items-start">
        {/* Main Column */}
        <div className="space-y-6 lg:col-span-8">
          <SpotlightCard interactive={false} className="rounded-3xl p-7 sm:p-9 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-3 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <StatusBadge kind="assignment" status={assignment.status} />
                  <DeadlineChip iso={assignment.deadline} />
                </div>
                <h1 className="font-heading text-[clamp(1.625rem,2.4vw,2.125rem)] font-semibold leading-tight text-secondary break-words">
                  {assignment.title}
                </h1>
              </div>

              {assignment.status === 'MARKS_RELEASED' ? (
                <Link
                  href={`/student/assignments/${assignment.id}/result`}
                  className="group inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-secondary px-6 text-base font-semibold text-secondary-fg hover:opacity-90 active:scale-[0.985] transition-all"
                >
                  View result
                  <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              ) : null}
            </div>

            {assignment.instructions ? (
              <div className="border-t border-border pt-6">
                <h2 className="font-heading text-xl font-semibold text-secondary">
                  Instructions
                </h2>
                <p className="mt-2.5 whitespace-pre-line text-base sm:text-[17px] leading-relaxed text-fg max-w-prose">
                  {assignment.instructions}
                </p>
              </div>
            ) : null}
          </SpotlightCard>

          {/* Late Warning */}
          {penalty_preview.is_late && penalty_preview.accepts_submission ? (
            <div
              role="status"
              className="flex items-start gap-3.5 rounded-2xl border border-warning/40 bg-warning/10 p-5 text-fg"
            >
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-base font-semibold">This submission will be marked late.</p>
                <p className="text-sm sm:text-[15px] text-muted-fg">
                  A late penalty of {penaltyPerDay}% per day applies, up to {penaltyCap}%.
                </p>
              </div>
            </div>
          ) : null}

          {/* Group Assignment Banner */}
          {assignment.is_group ? (
            <SpotlightCard className="p-6 sm:p-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3.5">
                <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Users className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-heading text-xl font-semibold text-secondary">
                    Group assignment
                  </h2>
                  <p className="mt-1 text-sm sm:text-[15px] text-muted-fg">
                    You must belong to a group before submitting.
                    {assignment.max_group_size
                      ? ` Maximum ${assignment.max_group_size} members per group.`
                      : ''}
                  </p>
                </div>
              </div>
              <Link
                href={`/student/assignments/${assignment.id}/group`}
                className="group inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl border border-border bg-bg px-5 text-base font-semibold text-fg hover:bg-surface active:scale-[0.985] transition-all"
              >
                Manage group
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </SpotlightCard>
          ) : null}

          {/* Submission Panel */}
          <ScrollReveal>
            {assignment.type === 'GFORM' ? (
              <SpotlightCard interactive={false} className="p-7 space-y-3">
                <h2 className="font-heading text-2xl font-semibold text-secondary flex items-center gap-2.5">
                  <ExternalLink className="h-5 w-5 text-primary" aria-hidden="true" />
                  Google Form assessment
                </h2>
                <p className="text-base sm:text-[17px] text-muted-fg leading-relaxed">
                  Complete this assessment in Google Forms using your @student.tce.edu account. File
                  upload is not required here.
                </p>
              </SpotlightCard>
            ) : (
              <SubmitPanel
                assignmentId={assignment.id}
                acceptsSubmission={penalty_preview.accepts_submission}
                latestAttempt={attempts[0] ?? null}
                closureReason={penalty_preview.closure_reason}
              />
            )}
          </ScrollReveal>

          <ScrollReveal delayMs={40}>
            <AttemptHistory attempts={attempts} />
          </ScrollReveal>
        </div>

        {/* Supporting Details Column */}
        <aside aria-label="Assignment summary" className="space-y-5 lg:col-span-4 lg:sticky lg:top-24">
          <SpotlightCard interactive={false} className="p-6 sm:p-7 space-y-5">
            <h2 className="font-heading text-xl font-semibold text-secondary">
              Assignment details
            </h2>

            <dl className="space-y-4 text-[15px]">
              <div className="flex items-start justify-between gap-3 border-b border-border pb-3.5">
                <dt className="flex items-center gap-2 text-muted-fg">
                  <CalendarClock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Deadline</span>
                </dt>
                <dd className="text-right font-semibold text-fg tabular-nums">
                  {assignment.deadline ? formatDateTime(assignment.deadline) : 'No deadline'}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3 border-b border-border pb-3.5">
                <dt className="flex items-center gap-2 text-muted-fg">
                  <Award className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Maximum marks</span>
                </dt>
                <dd className="font-semibold text-secondary tabular-nums">{maxMarks}</dd>
              </div>

              <div className="flex items-center justify-between gap-3 border-b border-border pb-3.5">
                <dt className="flex items-center gap-2 text-muted-fg">
                  <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Type</span>
                </dt>
                <dd className="font-semibold text-fg">{TYPE_LABEL[assignment.type]}</dd>
              </div>

              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-fg">Attempts</dt>
                <dd className="font-semibold text-fg tabular-nums">{attempts.length}</dd>
              </div>
            </dl>
          </SpotlightCard>

          <SpotlightCard interactive={false} className="p-6 sm:p-7 space-y-2.5">
            <h3 className="font-heading text-lg font-semibold text-secondary flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-primary" aria-hidden="true" />
              Late penalty policy
            </h3>
            <p className="text-[15px] leading-relaxed text-muted-fg">
              {penaltyPerDay}% per day late, capped at {penaltyCap}%.
              {assignment.hard_cutoff_days !== null
                ? ` Submissions close ${assignment.hard_cutoff_days} days after the deadline.`
                : ''}
            </p>
          </SpotlightCard>
        </aside>
      </div>
    </div>
  );
}
