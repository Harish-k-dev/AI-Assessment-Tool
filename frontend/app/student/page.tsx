import { AppShell, PageHeader } from '@/components/layout/AppShell';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DeadlineChip } from '@/components/ui/DeadlineChip';
import { Button } from '@/components/ui/Button';
import { DEMO_ASSIGNMENTS } from '@/lib/mock-data';

export default function StudentDashboardPage() {
  const published = DEMO_ASSIGNMENTS.filter((a) => a.status !== 'DRAFT');

  return (
    <AppShell role="student">
      <PageHeader
        title="My Assignments"
        description="View active coursework, submit reports, and check released marks."
      />

      <div className="space-y-3">
        {published.map((asg) => (
          <div
            key={asg.id}
            className="rounded-lg border border-border bg-surface p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
          >
            <div>
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-medium text-muted-fg">
                  {asg.subjectCode} • {asg.subjectName}
                </span>
                <StatusBadge
                  kind="submission"
                  status={asg.status === 'MARKS_RELEASED' ? 'RELEASED' : 'SUBMITTED'}
                />
              </div>
              <h2 className="mt-1 font-heading text-base font-semibold text-fg">{asg.title}</h2>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-fg">
                <DeadlineChip iso={asg.dueAt} />
                <span>Max {asg.maxMarks} marks</span>
              </div>
            </div>

            <div className="shrink-0">
              <Button variant={asg.status === 'MARKS_RELEASED' ? 'secondary' : 'primary'} size="sm">
                {asg.status === 'MARKS_RELEASED' ? 'View Result' : 'Open Submission'}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
