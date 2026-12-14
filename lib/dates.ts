/** Local-calendar helpers (avoid UTC day-shift from toISOString). */

export function localDateIso(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDate(dateIso: string): Date {
  const [y, m, d] = dateIso.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function shiftDateIso(dateIso: string, days: number): string {
  const d = parseLocalDate(dateIso);
  d.setDate(d.getDate() + days);
  return localDateIso(d);
}

export function formatDayLabel(dateIso: string): string {
  const today = localDateIso();
  if (dateIso === today) return 'Today';
  if (dateIso === shiftDateIso(today, -1)) return 'Yesterday';
  return parseLocalDate(dateIso).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatMonthLabel(dateIso: string): string {
  return parseLocalDate(dateIso).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });
}

/** Timestamp to store for a feeding on a given local calendar day. */
export function fedAtForDate(dateIso: string): string {
  const today = localDateIso();
  if (dateIso === today) return new Date().toISOString();
  const d = parseLocalDate(dateIso);
  d.setHours(12, 0, 0, 0);
  return d.toISOString();
}

export function dateIsoFromFedAt(fedAt: string): string {
  const d = new Date(fedAt);
  if (Number.isNaN(d.getTime())) return fedAt.slice(0, 10);
  return localDateIso(d);
}

export function startOfMonthIso(dateIso: string): string {
  const d = parseLocalDate(dateIso);
  d.setDate(1);
  return localDateIso(d);
}

export function endOfMonthIso(dateIso: string): string {
  const d = parseLocalDate(dateIso);
  d.setMonth(d.getMonth() + 1, 0);
  return localDateIso(d);
}

export function shiftMonthIso(dateIso: string, months: number): string {
  const d = parseLocalDate(dateIso);
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  return localDateIso(d);
}

export function daysInMonth(dateIso: string): string[] {
  const start = startOfMonthIso(dateIso);
  const end = endOfMonthIso(dateIso);
  const out: string[] = [];
  let cur = start;
  while (cur <= end) {
    out.push(cur);
    cur = shiftDateIso(cur, 1);
  }
  return out;
}

/** Sunday-start week containing `dateIso` (Screen Time–style). */
export function startOfWeekIso(dateIso: string): string {
  const d = parseLocalDate(dateIso);
  d.setDate(d.getDate() - d.getDay());
  return localDateIso(d);
}

export function endOfWeekIso(dateIso: string): string {
  return shiftDateIso(startOfWeekIso(dateIso), 6);
}

export function shiftWeekIso(weekStartIso: string, weeks: number): string {
  return shiftDateIso(startOfWeekIso(weekStartIso), weeks * 7);
}

export function daysInWeek(weekStartIso: string): string[] {
  const start = startOfWeekIso(weekStartIso);
  return Array.from({ length: 7 }, (_, i) => shiftDateIso(start, i));
}

export function formatWeekRangeLabel(weekStartIso: string): string {
  const start = parseLocalDate(startOfWeekIso(weekStartIso));
  const end = parseLocalDate(endOfWeekIso(weekStartIso));
  const sameMonth = start.getMonth() === end.getMonth();
  const startLabel = start.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
  const endLabel = end.toLocaleDateString(undefined, {
    month: sameMonth ? undefined : 'short',
    day: 'numeric',
  });
  return `${startLabel} – ${endLabel}`;
}
