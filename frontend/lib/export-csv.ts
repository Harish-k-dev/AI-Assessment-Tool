import { formatDateTime, formatMarks } from '@/format';
import type { FacultySubmissionListItem } from '@/lib/queries/faculty';

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function sanitizeFilename(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'assignment';
}

export function exportSubmissionsToExcelCsv(
  assignmentTitle: string,
  maxMarks: string | number,
  submissions: FacultySubmissionListItem[]
): void {
  const headers = [
    'Register No',
    'Student / Group Name',
    'Attempt No',
    'Status',
    'Submitted At (IST)',
    'Late',
    'Hours Late',
    'AI Marks',
    'Final Marks',
    'Max Marks',
    'Flagged Count',
  ];

  const rows = submissions.map((s) => [
    s.register_no ?? '-',
    s.student_name ?? (s.student_id ? `Student ${s.student_id.slice(0, 8)}` : 'Group submission'),
    s.attempt_no,
    s.status,
    formatDateTime(s.submitted_at),
    s.is_late ? 'Yes' : 'No',
    s.is_late ? s.hours_late : '0',
    s.ai_total !== null && s.ai_total !== undefined ? formatMarks(s.ai_total) : '-',
    s.final_total !== null && s.final_total !== undefined ? formatMarks(s.final_total) : '-',
    formatMarks(maxMarks),
    s.flagged_count ?? 0,
  ]);

  const csvLines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(','));
  const csvContent = `\uFEFF${csvLines.join('\r\n')}`;

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${sanitizeFilename(assignmentTitle)}-results.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
