import {
  daysInWeek,
  localDateIso,
  shiftWeekIso,
  startOfWeekIso,
} from '@/lib/dates';
import type { ExerciseLog, FeedingLog } from '@/types';

export type DayBucket = {
  dateIso: string;
  total: number;
  segments: { key: string; label: string; value: number; color: string }[];
};

export type WeekSeries = {
  weekStart: string;
  days: DayBucket[];
  /** Sum across all days in the week (including future zeros). */
  weekTotal: number;
  /** Days from week start through today (or all 7 for past weeks). */
  daysElapsed: number;
  /** weekTotal / daysElapsed */
  dailyAverage: number;
};

const FEEDING_SEGMENT_COLORS: Record<string, string> = {
  standard: '#5E5CE6',
  treat: '#64D2FF',
  custom: '#30D158',
};

const EXERCISE_SEGMENT_COLORS: Record<string, string> = {
  walk: '#5E5CE6',
  run: '#FF375F',
  play: '#30D158',
  hike: '#FF9F0A',
  swim: '#64D2FF',
  training: '#BF5AF2',
  other: '#8E8E93',
};

function daysElapsedInWeek(weekStart: string, today = localDateIso()): number {
  const days = daysInWeek(weekStart);
  if (today < days[0]!) return 0;
  if (today > days[6]!) return 7;
  return days.filter((d) => d <= today).length;
}

export function buildFeedingWeekSeries(
  feedings: FeedingLog[],
  petId: string,
  weekStartIso: string
): WeekSeries {
  const weekStart = startOfWeekIso(weekStartIso);
  const days = daysInWeek(weekStart);
  const today = localDateIso();

  const dayBuckets: DayBucket[] = days.map((dateIso) => {
    const logs = feedings.filter(
      (f) => f.petId === petId && localDateIso(new Date(f.fedAt)) === dateIso
    );
    const byType: Record<string, number> = {};
    for (const log of logs) {
      const key = log.mealType;
      byType[key] = (byType[key] ?? 0) + (log.calories ?? 0);
    }
    const segments = (['standard', 'treat', 'custom'] as const)
      .filter((key) => (byType[key] ?? 0) > 0)
      .map((key) => ({
        key,
        label: key === 'standard' ? 'Standard' : key === 'treat' ? 'Treat' : 'Custom',
        value: byType[key] ?? 0,
        color: FEEDING_SEGMENT_COLORS[key]!,
      }));
    const total = segments.reduce((sum, s) => sum + s.value, 0);
    return { dateIso, total, segments };
  });

  const weekTotal = dayBuckets.reduce((sum, d) => sum + d.total, 0);
  const elapsed = Math.max(1, daysElapsedInWeek(weekStart, today));
  const countedTotal = dayBuckets
    .filter((d) => d.dateIso <= today)
    .reduce((sum, d) => sum + d.total, 0);

  return {
    weekStart,
    days: dayBuckets,
    weekTotal,
    daysElapsed: elapsed,
    dailyAverage: countedTotal / elapsed,
  };
}

export function buildExerciseWeekSeries(
  exercises: ExerciseLog[],
  petId: string,
  weekStartIso: string
): WeekSeries {
  const weekStart = startOfWeekIso(weekStartIso);
  const days = daysInWeek(weekStart);
  const today = localDateIso();

  const dayBuckets: DayBucket[] = days.map((dateIso) => {
    const logs = exercises.filter(
      (e) => e.petId === petId && localDateIso(new Date(e.exercisedAt)) === dateIso
    );
    const byType: Record<string, number> = {};
    for (const log of logs) {
      const key = log.exerciseType;
      byType[key] = (byType[key] ?? 0) + (log.durationMinutes ?? 0);
    }
    const segments = Object.entries(byType)
      .filter(([, value]) => value > 0)
      .map(([key, value]) => ({
        key,
        label: key.charAt(0).toUpperCase() + key.slice(1),
        value,
        color: EXERCISE_SEGMENT_COLORS[key] ?? EXERCISE_SEGMENT_COLORS.other!,
      }));
    const total = segments.reduce((sum, s) => sum + s.value, 0);
    return { dateIso, total, segments };
  });

  const weekTotal = dayBuckets.reduce((sum, d) => sum + d.total, 0);
  const elapsed = Math.max(1, daysElapsedInWeek(weekStart, today));
  const countedTotal = dayBuckets
    .filter((d) => d.dateIso <= today)
    .reduce((sum, d) => sum + d.total, 0);

  return {
    weekStart,
    days: dayBuckets,
    weekTotal,
    daysElapsed: elapsed,
    dailyAverage: countedTotal / elapsed,
  };
}

export function weekOverWeekChange(currentAvg: number, previousAvg: number): number | null {
  if (previousAvg <= 0) return currentAvg > 0 ? 100 : null;
  return ((currentAvg - previousAvg) / previousAvg) * 100;
}

export function previousWeekStart(weekStartIso: string): string {
  return shiftWeekIso(weekStartIso, -1);
}
