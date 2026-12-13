/**
 * Day rating from logged kcal vs daily calorie target.
 * Red = underfed → yellow = okay → green = good → purple = overfed (darker = more).
 */

export type FeedingRating =
  | 'none'
  | 'under_severe'
  | 'under'
  | 'okay'
  | 'good'
  | 'over_mild'
  | 'over'
  | 'over_severe';

export const FEEDING_RATING_COLORS: Record<FeedingRating, string> = {
  none: 'transparent',
  under_severe: '#b71c1c',
  under: '#e53935',
  okay: '#f9a825',
  good: '#43a047',
  over_mild: '#ce93d8',
  over: '#8e24aa',
  over_severe: '#4a148c',
};

export const FEEDING_RATING_LABELS: Record<FeedingRating, string> = {
  none: 'No log',
  under_severe: 'Very underfed',
  under: 'Underfed',
  okay: 'Okay',
  good: 'Good',
  over_mild: 'A bit over',
  over: 'Overfed',
  over_severe: 'Very overfed',
};

/** Whether day number text should be light for contrast. */
export function feedingRatingUsesLightText(rating: FeedingRating): boolean {
  return (
    rating === 'under_severe' ||
    rating === 'under' ||
    rating === 'good' ||
    rating === 'over' ||
    rating === 'over_severe'
  );
}

/**
 * @param calories - total kcal logged that day
 * @param target - pet daily calorie target
 * @param hasLogs - whether any feeding entries exist (even 0 kcal)
 */
export function feedingRatingForDay(
  calories: number,
  target: number,
  hasLogs: boolean
): FeedingRating {
  if (!hasLogs) return 'none';
  if (!target || target <= 0) {
    // No target: treat any log as "okay" so the calendar still shows activity
    return calories > 0 ? 'okay' : 'under';
  }

  const ratio = calories / target;
  if (ratio < 0.55) return 'under_severe';
  if (ratio < 0.75) return 'under';
  if (ratio < 0.9) return 'okay';
  if (ratio <= 1.1) return 'good';
  if (ratio <= 1.25) return 'over_mild';
  if (ratio <= 1.5) return 'over';
  return 'over_severe';
}

export function feedingRatingColor(
  calories: number,
  target: number,
  hasLogs: boolean
): string | null {
  const rating = feedingRatingForDay(calories, target, hasLogs);
  if (rating === 'none') return null;
  return FEEDING_RATING_COLORS[rating];
}
