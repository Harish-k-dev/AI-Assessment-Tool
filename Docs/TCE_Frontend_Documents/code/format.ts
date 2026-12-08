// Shared formatting helpers. Dates are stored in UTC and shown in Asia/Kolkata.
const TZ = 'Asia/Kolkata';

export const formatDateTime = (iso: string) =>
  new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: TZ }).format(new Date(iso));

export const formatMarks = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export function timeLeft(deadlineIso: string, now = new Date()) {
  const ms = new Date(deadlineIso).getTime() - now.getTime();
  const late = ms < 0;
  const abs = Math.abs(ms);
  const d = Math.floor(abs / 86_400_000), h = Math.floor((abs % 86_400_000) / 3_600_000), m = Math.floor((abs % 3_600_000) / 60_000);
  const text = d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${m}m`;
  return { late, text, urgent: !late && ms < 24 * 3_600_000 };
}
