// Shared formatting helpers. Dates are stored in UTC and shown in Asia/Kolkata.
const TZ = 'Asia/Kolkata';

export const formatDateTime = (iso?: string | null) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: TZ,
  }).format(d);
};

export const formatMarks = (n: number | string | null | undefined) => {
  if (n === null || n === undefined || n === '') return '—';
  const num = Number(n);
  if (Number.isNaN(num)) return String(n);
  return Number.isInteger(num) ? String(num) : num.toFixed(1).replace(/\.0$/, '');
};

export function humanizeAssignmentType(type: string): string {
  if (type === 'WRITTEN') return 'Written assignment';
  if (type === 'REPORT') return 'Report (PDF/DOCX)';
  if (type === 'GFORM') return 'Google Form';
  if (type === 'CODING') return 'Coding assignment';
  return type;
}

export function timeLeft(deadlineIso: string, now = new Date()) {
  const ms = new Date(deadlineIso).getTime() - now.getTime();
  const late = ms < 0;
  const abs = Math.abs(ms);
  const d = Math.floor(abs / 86_400_000), h = Math.floor((abs % 86_400_000) / 3_600_000), m = Math.floor((abs % 3_600_000) / 60_000);
  const text = d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${m}m`;
  return { late, text, urgent: !late && ms < 24 * 3_600_000 };
}
