/** Local-calendar helpers (avoid UTC day-shift from toISOString). */

export function localDateIso(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Display / entry format: MM-DD-YYYY */
export function isoToUsDate(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const [y, m, d] = iso.split('-');
  return `${m}-${d}-${y}`;
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** Max day for a month; if year omitted, Feb allows 29. */
export function daysInCalendarMonth(month: number, year?: number): number {
  if (month < 1 || month > 12) return 0;
  if (month === 2) {
    if (year == null) return 29;
    return isLeapYear(year) ? 29 : 28;
  }
  if (month === 4 || month === 6 || month === 9 || month === 11) return 30;
  return 31;
}

/** Parse MM-DD-YYYY → YYYY-MM-DD, or null if invalid. */
export function usDateToIso(us: string): string | null {
  const result = validateUsDateInput(us);
  return result.ok ? result.iso : null;
}

export function isValidUsDate(us: string): boolean {
  return usDateToIso(us) != null;
}

export type UsDateValidation =
  | { ok: true; iso: string }
  | { ok: false; error: string | null };

/**
 * Validate a typed MM-DD-YYYY string.
 * `error` is null while the user is still mid-entry (unless requireComplete).
 */
export function validateUsDateInput(
  us: string,
  opts?: {
    allowEmpty?: boolean;
    disableFuture?: boolean;
    requireComplete?: boolean;
    today?: string;
  }
): UsDateValidation {
  const trimmed = us.trim();
  const allowEmpty = opts?.allowEmpty ?? false;
  const today = opts?.today ?? localDateIso();

  if (!trimmed) {
    if (allowEmpty) return { ok: true, iso: '' };
    return {
      ok: false,
      error: opts?.requireComplete ? 'Enter a date as MM-DD-YYYY.' : null,
    };
  }

  const digits = trimmed.replace(/\D/g, '');

  if (digits.length >= 2) {
    const month = Number(digits.slice(0, 2));
    if (month < 1 || month > 12) {
      return { ok: false, error: 'Month must be between 01 and 12.' };
    }
  }

  if (digits.length >= 4) {
    const month = Number(digits.slice(0, 2));
    const day = Number(digits.slice(2, 4));
    const yearHint = digits.length === 8 ? Number(digits.slice(4)) : undefined;
    const maxDay = daysInCalendarMonth(month, yearHint);
    if (day < 1 || day > maxDay) {
      const monthName = new Date(2000, month - 1, 1).toLocaleString(undefined, {
        month: 'long',
      });
      return {
        ok: false,
        error:
          month === 2 && yearHint != null && !isLeapYear(yearHint) && day === 29
            ? `${yearHint} is not a leap year — February has 28 days.`
            : `${monthName} only has ${maxDay} days.`,
      };
    }
  }

  if (digits.length < 8) {
    return {
      ok: false,
      error: opts?.requireComplete ? 'Enter a complete date as MM-DD-YYYY.' : null,
    };
  }

  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(trimmed);
  if (!match) {
    return { ok: false, error: 'Use MM-DD-YYYY.' };
  }

  const month = Number(match[1]);
  const day = Number(match[2]);
  const year = Number(match[3]);

  if (year < 1900 || year > 2100) {
    return { ok: false, error: 'Year must be between 1900 and 2100.' };
  }

  const maxDay = daysInCalendarMonth(month, year);
  if (day < 1 || day > maxDay) {
    const monthName = new Date(year, month - 1, 1).toLocaleString(undefined, {
      month: 'long',
    });
    return {
      ok: false,
      error:
        month === 2 && day === 29 && !isLeapYear(year)
          ? `${year} is not a leap year — February has 28 days.`
          : `${monthName} ${year} only has ${maxDay} days.`,
    };
  }

  const probe = new Date(year, month - 1, day);
  if (
    probe.getFullYear() !== year ||
    probe.getMonth() !== month - 1 ||
    probe.getDate() !== day
  ) {
    return { ok: false, error: 'That date isn’t possible. Check the month and day.' };
  }

  const iso = localDateIso(probe);
  if (opts?.disableFuture && iso > today) {
    return { ok: false, error: 'Date can’t be in the future.' };
  }

  return { ok: true, iso };
}

/**
 * Format digit string as MM-DD-YYYY.
 * Trailing dash appears only after a segment is complete: `mm-`, `mm-dd-`.
 */
export function formatUsDateInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length === 0) return '';
  if (digits.length < 2) return digits;
  if (digits.length === 2) return `${digits}-`;
  if (digits.length < 4) return `${digits.slice(0, 2)}-${digits.slice(2)}`;
  if (digits.length === 4) return `${digits.slice(0, 2)}-${digits.slice(2)}-`;
  return `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`;
}

/** Count digit characters in `value` before index `pos`. */
export function countDigitsBefore(value: string, pos: number): number {
  let count = 0;
  const end = Math.max(0, Math.min(pos, value.length));
  for (let i = 0; i < end; i++) {
    if (/\d/.test(value[i]!)) count++;
  }
  return count;
}

/** Cursor index in formatted string after `digitCount` digits. */
export function cursorAfterDigits(formatted: string, digitCount: number): number {
  if (digitCount <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < formatted.length; i++) {
    if (/\d/.test(formatted[i]!)) {
      seen++;
      if (seen >= digitCount) return i + 1;
    }
  }
  return formatted.length;
}

/**
 * Apply MM-DD-YYYY mask while preserving edit intent.
 * Backspacing a trailing auto-dash also removes the previous digit.
 */
export function applyUsDateMask(previous: string, next: string): string {
  const prevDigits = previous.replace(/\D/g, '');
  const nextDigits = next.replace(/\D/g, '').slice(0, 8);

  // Backspace landed on auto-inserted trailing dash — delete last digit instead.
  if (
    previous.endsWith('-') &&
    next === previous.slice(0, -1) &&
    nextDigits.length === prevDigits.length &&
    prevDigits.length > 0
  ) {
    return formatUsDateInput(prevDigits.slice(0, -1));
  }

  return formatUsDateInput(nextDigits);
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

/** Local wall-clock time as HH:MM. */
export function localTimeHm(date = new Date()): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

/** HH:MM from an ISO datetime. */
export function timeHmFromIso(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return localTimeHm();
  return localTimeHm(d);
}

export type DayPeriod = 'AM' | 'PM';

export type Time12h = {
  hour: number; // 1–12
  minute: number; // 0–59
  period: DayPeriod;
};

/** Split 24h HH:MM into 12-hour parts for the scroll wheel. */
export function hmTo12h(hm: string): Time12h {
  if (!isValidTimeHm(hm)) {
    return hmTo12h(localTimeHm());
  }
  const [h24, minute] = hm.split(':').map(Number) as [number, number];
  const period: DayPeriod = h24 >= 12 ? 'PM' : 'AM';
  let hour = h24 % 12;
  if (hour === 0) hour = 12;
  return { hour, minute, period };
}

/** Build 24h HH:MM from 12-hour scroll-wheel values. */
export function from12h(hour: number, minute: number, period: DayPeriod): string {
  let h = hour % 12;
  if (period === 'PM') h += 12;
  return `${String(h).padStart(2, '0')}:${String(Math.max(0, Math.min(59, minute))).padStart(2, '0')}`;
}

/** Force typed time into HH:MM. */
export function formatTimeInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length === 0) return '';
  if (digits.length < 2) return digits;
  if (digits.length === 2) return `${digits}:`;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

export function isValidTimeHm(value: string): boolean {
  const match = /^(\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) return false;
  const h = Number(match[1]);
  const m = Number(match[2]);
  return h >= 0 && h <= 23 && m >= 0 && m <= 59;
}

/**
 * Timestamp for a feeding on a local calendar day.
 * Optional `timeHm` (HH:MM) overrides the clock; defaults to now on today, noon otherwise.
 */
export function fedAtForDate(dateIso: string, timeHm?: string): string {
  const d = parseLocalDate(dateIso);
  if (timeHm && isValidTimeHm(timeHm)) {
    const [h, m] = timeHm.split(':').map(Number);
    d.setHours(h!, m!, 0, 0);
    return d.toISOString();
  }
  const today = localDateIso();
  if (dateIso === today) return new Date().toISOString();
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
