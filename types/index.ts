/**
 * Pet Care App - Type Definitions
 * Replace mock data with real data from your friend's research
 */

export const PET_TYPES = ['dog', 'cat', 'bird', 'fish', 'rabbit', 'hamster', 'other'] as const;
export type PetType = (typeof PET_TYPES)[number];

export type PetSize = 'small' | 'medium' | 'large' | 'giant';

export type WeightUnit = 'lbs' | 'kg';

export type PetSex = 'male' | 'female' | 'unknown';

export type ActivityLevel = 'low' | 'moderate' | 'high' | 'very_high';

export const MEAL_TYPES = ['standard', 'treat', 'custom'] as const;
export type MealType = (typeof MEAL_TYPES)[number];

export interface SavedTreat {
  id: string;
  name: string;
  /** Calories per treat / serving of this treat */
  calories?: number;
}

export interface Pet {
  id: string;
  name: string;
  species: PetType;
  breed: string;
  weight?: number;
  weightUnit: WeightUnit;
  /** Approximate age in years */
  ageYears?: number;
  sex: PetSex;
  /** Spayed / neutered */
  isNeutered?: boolean;
  size?: PetSize;
  activityLevel: ActivityLevel;
  /** Known food or environmental allergies */
  allergies?: string;
  /** Chronic conditions (e.g. diabetes, arthritis) */
  medicalConditions?: string;
  /** Current medications / supplements */
  medications?: string;
  microchipId?: string;
  vetName?: string;
  vetPhone?: string;
  /** Last vet visit (ISO date YYYY-MM-DD) */
  lastVetVisit?: string;
  /** Free-form health notes */
  notes?: string;
  /** Daily recommended calories (kcal) */
  dailyCalorieTarget: number;
  bowlSizeCups?: number;
  /** Usual meal size for one-tap “standard meal” logging */
  defaultServingCups?: number;
  /** Optional calorie override for the standard meal */
  defaultServingCalories?: number;
  /** Saved treat sizes available in the feedings dropdown */
  savedTreats: SavedTreat[];
  createdAt: string;
}

export type BrandRating = 'recommended' | 'good' | 'caution' | 'avoid';

export interface PetFoodBrand {
  id: string;
  name: string;
  type: 'dry' | 'wet' | 'raw' | 'treat';
  caloriesPerCup?: number;
  caloriesPerCan?: number;
  caloriesPerTreat?: number;
  rating: BrandRating;
  ratingNote?: string;
  pricePerUnit?: number;
  unitSize?: string;
}

export interface FeedingLog {
  id: string;
  petId: string;
  /** When the pet was fed (ISO datetime) */
  fedAt: string;
  mealType: MealType;
  amountCups?: number;
  calories?: number;
  /** Specific food given (brand/recipe/etc.) */
  foodNote?: string;
  /** Saved treat name when logging a treat */
  treatName?: string;
  notes?: string;
  createdAt: string;
}

export const EXERCISE_TYPES = [
  'walk',
  'run',
  'play',
  'hike',
  'swim',
  'training',
  'other',
] as const;
export type ExerciseType = (typeof EXERCISE_TYPES)[number];

export const EXERCISE_INTENSITIES = ['low', 'moderate', 'high'] as const;
export type ExerciseIntensity = (typeof EXERCISE_INTENSITIES)[number];

export interface ExerciseLog {
  id: string;
  petId: string;
  /** When the exercise happened (ISO datetime) */
  exercisedAt: string;
  exerciseType: ExerciseType;
  /** Label when exerciseType is "other" */
  customType?: string;
  /** Duration in minutes */
  durationMinutes: number;
  intensity: ExerciseIntensity;
  notes?: string;
  createdAt: string;
}

export interface VetVisit {
  id: string;
  petId: string;
  /** Visit date YYYY-MM-DD */
  visitDate: string;
  reason?: string;
  diagnosis?: string;
  treatments?: string;
  nextVisitDate?: string;
  cost?: number;
  notes?: string;
  createdAt: string;
}

export type ReminderType = 'feeding' | 'brushing' | 'bathing' | 'vet' | 'medication' | 'other';

export interface CareReminder {
  id: string;
  petId: string;
  type: ReminderType;
  title: string;
  frequency: 'daily' | 'weekly' | 'biweekly' | 'monthly';
  dayOfWeek?: number;
  lastCompleted?: string;
  nextDue?: string;
  enabled: boolean;
}

export interface WeeklyBudget {
  petId: string;
  foodCost: number;
  treatCost: number;
  careCost: number;
  total: number;
}

/** Large one-off costs (vet surgery, crate…) vs small recurring (food top-ups, treats…) */
export type ExpenseCategory = 'large' | 'daily';

export interface Expense {
  id: string;
  petId: string;
  category: ExpenseCategory;
  title: string;
  amount: number;
  /** Local calendar day YYYY-MM-DD */
  expenseDate: string;
  notes?: string;
  /** When set, this expense was created from a vet visit cost */
  vetVisitId?: string;
  createdAt: string;
}

/** A reusable care activity the user named themselves (bath, grooming, tank clean…). */
export interface CareTask {
  id: string;
  petId: string;
  name: string;
  createdAt: string;
}

/** One time a care activity was done. Title is kept even if the saved activity is renamed or removed. */
export interface CareLog {
  id: string;
  petId: string;
  /** Saved activity this entry was logged under, when it still exists */
  taskId?: string;
  title: string;
  /** When it happened (ISO datetime) */
  doneAt: string;
  notes?: string;
  createdAt: string;
}
