import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { useAuth } from '@/context/AuthContext';
import { localDateIso } from '@/lib/dates';
import { storageGetItem, storageSetItem } from '@/lib/storage';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type {
  CareLog,
  CareTask,
  ExerciseIntensity,
  ExerciseLog,
  ExerciseType,
  Expense,
  ExpenseCategory,
  FeedingLog,
  MealType,
  VetVisit,
} from '@/types';

const FEEDINGS_KEY = '@pet-care-app:feeding-logs';
const EXERCISES_KEY = '@pet-care-app:exercise-logs';
const VETS_KEY = '@pet-care-app:vet-visits';
const EXPENSES_KEY = '@pet-care-app:expenses';
const CARE_TASKS_KEY = '@pet-care-app:care-tasks';
const CARE_LOGS_KEY = '@pet-care-app:care-logs';

function storageKey(base: string, userId: string | null) {
  return userId ? `${base}:${userId}` : base;
}

function emptyToNull(value?: string): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function emptyToUndefined(value?: string | null): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function localId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export type AddFeedingInput = {
  petId: string;
  fedAt?: string;
  mealType: MealType;
  amountCups?: number;
  calories?: number;
  foodNote?: string;
  treatName?: string;
  notes?: string;
};

export type AddExerciseInput = {
  petId: string;
  exercisedAt?: string;
  exerciseType: ExerciseType;
  customType?: string;
  durationMinutes: number;
  intensity: ExerciseIntensity;
  notes?: string;
};

export type AddVetVisitInput = {
  petId: string;
  visitDate: string;
  reason?: string;
  diagnosis?: string;
  treatments?: string;
  nextVisitDate?: string;
  cost?: number;
  notes?: string;
};

export type AddExpenseInput = {
  petId: string;
  category: ExpenseCategory;
  title: string;
  amount: number;
  expenseDate: string;
  notes?: string;
  vetVisitId?: string;
};

export type AddCareLogInput = {
  petId: string;
  title: string;
  taskId?: string;
  doneAt?: string;
  notes?: string;
};

function findCareTaskByName(tasks: CareTask[], petId: string, name: string) {
  const key = name.trim().toLowerCase();
  return tasks.find((t) => t.petId === petId && t.name.trim().toLowerCase() === key);
}

function normalizeMealType(value: unknown): MealType {
  if (value === 'standard' || value === 'treat' || value === 'custom') return value;
  return 'custom';
}

function normalizeExerciseType(value: unknown): ExerciseType {
  if (
    value === 'walk' ||
    value === 'run' ||
    value === 'play' ||
    value === 'hike' ||
    value === 'swim' ||
    value === 'training' ||
    value === 'other'
  ) {
    return value;
  }
  return 'other';
}

function normalizeIntensity(value: unknown): ExerciseIntensity {
  if (value === 'low' || value === 'moderate' || value === 'high') return value;
  return 'moderate';
}

function normalizeExpenseCategory(value: unknown): ExpenseCategory {
  return value === 'large' ? 'large' : 'daily';
}

function mapFeedingRow(row: Record<string, unknown>): FeedingLog {
  return {
    id: row.id as string,
    petId: row.pet_id as string,
    fedAt: row.fed_at as string,
    mealType: normalizeMealType(row.meal_type),
    amountCups: (row.amount_cups as number | null) ?? undefined,
    calories: (row.calories as number | null) ?? undefined,
    foodNote: emptyToUndefined(row.food_note as string | null),
    treatName: emptyToUndefined(row.treat_name as string | null),
    notes: emptyToUndefined(row.notes as string | null),
    createdAt: row.created_at as string,
  };
}

function mapExerciseRow(row: Record<string, unknown>): ExerciseLog {
  return {
    id: row.id as string,
    petId: row.pet_id as string,
    exercisedAt: row.exercised_at as string,
    exerciseType: normalizeExerciseType(row.exercise_type),
    customType: emptyToUndefined(row.custom_type as string | null),
    durationMinutes: Number(row.duration_minutes) || 0,
    intensity: normalizeIntensity(row.intensity),
    notes: emptyToUndefined(row.notes as string | null),
    createdAt: row.created_at as string,
  };
}

function mapVetRow(row: Record<string, unknown>): VetVisit {
  return {
    id: row.id as string,
    petId: row.pet_id as string,
    visitDate: row.visit_date as string,
    reason: emptyToUndefined(row.reason as string | null),
    diagnosis: emptyToUndefined(row.diagnosis as string | null),
    treatments: emptyToUndefined(row.treatments as string | null),
    nextVisitDate: emptyToUndefined(row.next_visit_date as string | null),
    cost: (row.cost as number | null) ?? undefined,
    notes: emptyToUndefined(row.notes as string | null),
    createdAt: row.created_at as string,
  };
}

function mapExpenseRow(row: Record<string, unknown>): Expense {
  return {
    id: row.id as string,
    petId: row.pet_id as string,
    category: normalizeExpenseCategory(row.category),
    title: row.title as string,
    amount: Number(row.amount) || 0,
    expenseDate: row.expense_date as string,
    notes: emptyToUndefined(row.notes as string | null),
    vetVisitId: emptyToUndefined(row.vet_visit_id as string | null),
    createdAt: row.created_at as string,
  };
}

function mapCareTaskRow(row: Record<string, unknown>): CareTask {
  return {
    id: row.id as string,
    petId: row.pet_id as string,
    name: (row.name as string) ?? '',
    createdAt: row.created_at as string,
  };
}

function mapCareLogRow(row: Record<string, unknown>): CareLog {
  return {
    id: row.id as string,
    petId: row.pet_id as string,
    taskId: emptyToUndefined(row.task_id as string | null),
    title: (row.title as string) ?? '',
    doneAt: row.done_at as string,
    notes: emptyToUndefined(row.notes as string | null),
    createdAt: row.created_at as string,
  };
}

interface CareLogsContextValue {
  feedings: FeedingLog[];
  exercises: ExerciseLog[];
  vetVisits: VetVisit[];
  expenses: Expense[];
  careTasks: CareTask[];
  careLogs: CareLog[];
  isLoading: boolean;
  addFeeding: (input: AddFeedingInput) => Promise<FeedingLog>;
  updateFeeding: (id: string, input: AddFeedingInput) => Promise<FeedingLog>;
  removeFeeding: (id: string) => Promise<void>;
  addExercise: (input: AddExerciseInput) => Promise<ExerciseLog>;
  removeExercise: (id: string) => Promise<void>;
  addVetVisit: (input: AddVetVisitInput) => Promise<VetVisit>;
  updateVetVisit: (id: string, input: AddVetVisitInput) => Promise<VetVisit>;
  removeVetVisit: (id: string) => Promise<void>;
  addExpense: (input: AddExpenseInput) => Promise<Expense>;
  updateExpense: (id: string, input: AddExpenseInput) => Promise<Expense>;
  removeExpense: (id: string) => Promise<void>;
  addCareTask: (petId: string, name: string) => Promise<CareTask | null>;
  renameCareTask: (id: string, name: string) => Promise<'ok' | 'duplicate' | 'empty'>;
  removeCareTask: (id: string) => Promise<void>;
  addCareLog: (input: AddCareLogInput) => Promise<CareLog>;
  updateCareLog: (id: string, input: AddCareLogInput) => Promise<CareLog>;
  removeCareLog: (id: string) => Promise<void>;
  careTasksForPet: (petId: string) => CareTask[];
  careLogsForPet: (petId: string) => CareLog[];
  careLogsForPetOnDate: (petId: string, dateIso: string) => CareLog[];
  feedingsForPet: (petId: string) => FeedingLog[];
  feedingsForPetOnDate: (petId: string, dateIso: string) => FeedingLog[];
  caloriesForPetOnDate: (petId: string, dateIso: string) => number;
  todayCaloriesForPet: (petId: string) => number;
  exercisesForPet: (petId: string) => ExerciseLog[];
  exercisesForPetOnDate: (petId: string, dateIso: string) => ExerciseLog[];
  minutesForPetOnDate: (petId: string, dateIso: string) => number;
  vetVisitsForPet: (petId: string) => VetVisit[];
  expensesForPet: (petId: string) => Expense[];
}

const CareLogsContext = createContext<CareLogsContextValue | null>(null);

export function CareLogsProvider({ children }: { children: React.ReactNode }) {
  const { user, isLoading: authLoading } = useAuth();
  const [feedings, setFeedings] = useState<FeedingLog[]>([]);
  const [exercises, setExercises] = useState<ExerciseLog[]>([]);
  const [vetVisits, setVetVisits] = useState<VetVisit[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [careTasks, setCareTasks] = useState<CareTask[]>([]);
  const [careLogs, setCareLogs] = useState<CareLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;
    setIsLoading(true);

    async function load() {
      try {
        const feedKey = storageKey(FEEDINGS_KEY, user?.id ?? null);
        const exKey = storageKey(EXERCISES_KEY, user?.id ?? null);
        const vetKey = storageKey(VETS_KEY, user?.id ?? null);
        const expKey = storageKey(EXPENSES_KEY, user?.id ?? null);
        const careTaskKey = storageKey(CARE_TASKS_KEY, user?.id ?? null);
        const careLogKey = storageKey(CARE_LOGS_KEY, user?.id ?? null);

        if (user?.id && isSupabaseConfigured) {
          const [feedRes, exRes, vetRes, expRes, careTaskRes, careLogRes] = await Promise.all([
            supabase
              .from('feeding_logs')
              .select('*')
              .eq('user_id', user.id)
              .order('fed_at', { ascending: false }),
            supabase
              .from('exercise_logs')
              .select('*')
              .eq('user_id', user.id)
              .order('exercised_at', { ascending: false }),
            supabase
              .from('vet_visits')
              .select('*')
              .eq('user_id', user.id)
              .order('visit_date', { ascending: false }),
            supabase
              .from('expenses')
              .select('*')
              .eq('user_id', user.id)
              .order('expense_date', { ascending: false }),
            supabase
              .from('care_tasks')
              .select('*')
              .eq('user_id', user.id)
              .order('created_at', { ascending: false }),
            supabase
              .from('care_logs')
              .select('*')
              .eq('user_id', user.id)
              .order('done_at', { ascending: false }),
          ]);

          if (!feedRes.error && feedRes.data) {
            const mapped = feedRes.data.map((r) => mapFeedingRow(r as Record<string, unknown>));
            if (!cancelled) {
              setFeedings(mapped);
              await storageSetItem(feedKey, JSON.stringify(mapped));
            }
          } else {
            const raw = await storageGetItem(feedKey);
            if (!cancelled && raw) {
              try {
                setFeedings(JSON.parse(raw) as FeedingLog[]);
              } catch {
                setFeedings([]);
              }
            }
          }

          if (!exRes.error && exRes.data) {
            const mapped = exRes.data.map((r) => mapExerciseRow(r as Record<string, unknown>));
            if (!cancelled) {
              setExercises(mapped);
              await storageSetItem(exKey, JSON.stringify(mapped));
            }
          } else {
            const raw = await storageGetItem(exKey);
            if (!cancelled && raw) {
              try {
                setExercises(JSON.parse(raw) as ExerciseLog[]);
              } catch {
                setExercises([]);
              }
            }
          }

          if (!vetRes.error && vetRes.data) {
            const mapped = vetRes.data.map((r) => mapVetRow(r as Record<string, unknown>));
            if (!cancelled) {
              setVetVisits(mapped);
              await storageSetItem(vetKey, JSON.stringify(mapped));
            }
          } else {
            const raw = await storageGetItem(vetKey);
            if (!cancelled && raw) {
              try {
                setVetVisits(JSON.parse(raw) as VetVisit[]);
              } catch {
                setVetVisits([]);
              }
            }
          }

          if (!expRes.error && expRes.data) {
            const mapped = expRes.data.map((r) => mapExpenseRow(r as Record<string, unknown>));
            if (!cancelled) {
              setExpenses(mapped);
              await storageSetItem(expKey, JSON.stringify(mapped));
            }
          } else {
            const raw = await storageGetItem(expKey);
            if (!cancelled && raw) {
              try {
                setExpenses(JSON.parse(raw) as Expense[]);
              } catch {
                setExpenses([]);
              }
            }
          }

          if (!careTaskRes.error && careTaskRes.data) {
            const mapped = careTaskRes.data.map((r) => mapCareTaskRow(r as Record<string, unknown>));
            if (!cancelled) {
              setCareTasks(mapped);
              await storageSetItem(careTaskKey, JSON.stringify(mapped));
            }
          } else {
            const raw = await storageGetItem(careTaskKey);
            if (!cancelled && raw) {
              try {
                setCareTasks(JSON.parse(raw) as CareTask[]);
              } catch {
                setCareTasks([]);
              }
            }
          }

          if (!careLogRes.error && careLogRes.data) {
            const mapped = careLogRes.data.map((r) => mapCareLogRow(r as Record<string, unknown>));
            if (!cancelled) {
              setCareLogs(mapped);
              await storageSetItem(careLogKey, JSON.stringify(mapped));
            }
          } else {
            const raw = await storageGetItem(careLogKey);
            if (!cancelled && raw) {
              try {
                setCareLogs(JSON.parse(raw) as CareLog[]);
              } catch {
                setCareLogs([]);
              }
            }
          }
          return;
        }

        const [feedRaw, exRaw, vetRaw, expRaw, careTaskRaw, careLogRaw] = await Promise.all([
          storageGetItem(feedKey),
          storageGetItem(exKey),
          storageGetItem(vetKey),
          storageGetItem(expKey),
          storageGetItem(careTaskKey),
          storageGetItem(careLogKey),
        ]);
        if (!cancelled) {
          try {
            setFeedings(feedRaw ? (JSON.parse(feedRaw) as FeedingLog[]) : []);
          } catch {
            setFeedings([]);
          }
          try {
            setExercises(exRaw ? (JSON.parse(exRaw) as ExerciseLog[]) : []);
          } catch {
            setExercises([]);
          }
          try {
            setVetVisits(vetRaw ? (JSON.parse(vetRaw) as VetVisit[]) : []);
          } catch {
            setVetVisits([]);
          }
          try {
            setExpenses(expRaw ? (JSON.parse(expRaw) as Expense[]) : []);
          } catch {
            setExpenses([]);
          }
          try {
            setCareTasks(careTaskRaw ? (JSON.parse(careTaskRaw) as CareTask[]) : []);
          } catch {
            setCareTasks([]);
          }
          try {
            setCareLogs(careLogRaw ? (JSON.parse(careLogRaw) as CareLog[]) : []);
          } catch {
            setCareLogs([]);
          }
        }
      } catch {
        if (!cancelled) {
          setFeedings([]);
          setExercises([]);
          setVetVisits([]);
          setExpenses([]);
          setCareTasks([]);
          setCareLogs([]);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [user?.id, authLoading]);

  const persistFeedings = useCallback(
    async (next: FeedingLog[]) => {
      setFeedings(next);
      await storageSetItem(storageKey(FEEDINGS_KEY, user?.id ?? null), JSON.stringify(next));
    },
    [user?.id]
  );

  const persistExercises = useCallback(
    async (next: ExerciseLog[]) => {
      setExercises(next);
      await storageSetItem(storageKey(EXERCISES_KEY, user?.id ?? null), JSON.stringify(next));
    },
    [user?.id]
  );

  const persistVets = useCallback(
    async (next: VetVisit[]) => {
      setVetVisits(next);
      await storageSetItem(storageKey(VETS_KEY, user?.id ?? null), JSON.stringify(next));
    },
    [user?.id]
  );

  const persistExpenses = useCallback(
    async (next: Expense[]) => {
      setExpenses(next);
      await storageSetItem(storageKey(EXPENSES_KEY, user?.id ?? null), JSON.stringify(next));
    },
    [user?.id]
  );

  const persistCareTasks = useCallback(
    async (next: CareTask[]) => {
      setCareTasks(next);
      await storageSetItem(storageKey(CARE_TASKS_KEY, user?.id ?? null), JSON.stringify(next));
    },
    [user?.id]
  );

  const persistCareLogs = useCallback(
    async (next: CareLog[]) => {
      setCareLogs(next);
      await storageSetItem(storageKey(CARE_LOGS_KEY, user?.id ?? null), JSON.stringify(next));
    },
    [user?.id]
  );

  const createCareTask = useCallback(
    async (petId: string, name: string): Promise<CareTask> => {
      const trimmed = name.trim();
      if (user?.id && isSupabaseConfigured) {
        const { data, error } = await supabase
          .from('care_tasks')
          .insert({
            user_id: user.id,
            pet_id: petId,
            name: trimmed,
          })
          .select('*')
          .single();
        if (!error && data) {
          return mapCareTaskRow(data as Record<string, unknown>);
        }
      }
      return {
        id: localId('caretask'),
        petId,
        name: trimmed,
        createdAt: new Date().toISOString(),
      };
    },
    [user?.id]
  );

  const addFeeding = useCallback(
    async (input: AddFeedingInput): Promise<FeedingLog> => {
      const fedAt = input.fedAt ?? new Date().toISOString();
      const calories =
        input.calories ??
        (input.amountCups != null ? Math.round(input.amountCups * 350) : undefined);

      if (user?.id && isSupabaseConfigured) {
        const { data, error } = await supabase
          .from('feeding_logs')
          .insert({
            user_id: user.id,
            pet_id: input.petId,
            fed_at: fedAt,
            meal_type: input.mealType,
            amount_cups: input.amountCups ?? null,
            calories: calories ?? null,
            food_note: emptyToNull(input.foodNote),
            treat_name: emptyToNull(input.treatName),
            notes: emptyToNull(input.notes),
          })
          .select('*')
          .single();

        if (!error && data) {
          const log = mapFeedingRow(data as Record<string, unknown>);
          await persistFeedings([log, ...feedings]);
          return log;
        }
      }

      const log: FeedingLog = {
        id: localId('feed'),
        petId: input.petId,
        fedAt,
        mealType: input.mealType,
        amountCups: input.amountCups,
        calories,
        foodNote: emptyToUndefined(input.foodNote),
        treatName: emptyToUndefined(input.treatName),
        notes: emptyToUndefined(input.notes),
        createdAt: new Date().toISOString(),
      };
      await persistFeedings([log, ...feedings]);
      return log;
    },
    [feedings, persistFeedings, user?.id]
  );

  const updateFeeding = useCallback(
    async (id: string, input: AddFeedingInput): Promise<FeedingLog> => {
      const existing = feedings.find((f) => f.id === id);
      const fedAt = input.fedAt ?? existing?.fedAt ?? new Date().toISOString();
      const calories =
        input.calories ??
        (input.amountCups != null ? Math.round(input.amountCups * 350) : undefined);

      if (user?.id && isSupabaseConfigured) {
        const { data, error } = await supabase
          .from('feeding_logs')
          .update({
            pet_id: input.petId,
            fed_at: fedAt,
            meal_type: input.mealType,
            amount_cups: input.amountCups ?? null,
            calories: calories ?? null,
            food_note: emptyToNull(input.foodNote),
            treat_name: emptyToNull(input.treatName),
            notes: emptyToNull(input.notes),
          })
          .eq('id', id)
          .eq('user_id', user.id)
          .select('*')
          .single();

        if (!error && data) {
          const log = mapFeedingRow(data as Record<string, unknown>);
          await persistFeedings(feedings.map((f) => (f.id === id ? log : f)));
          return log;
        }
      }

      const log: FeedingLog = {
        id,
        petId: input.petId,
        fedAt,
        mealType: input.mealType,
        amountCups: input.amountCups,
        calories,
        foodNote: emptyToUndefined(input.foodNote),
        treatName: emptyToUndefined(input.treatName),
        notes: emptyToUndefined(input.notes),
        createdAt: existing?.createdAt ?? new Date().toISOString(),
      };
      await persistFeedings(feedings.map((f) => (f.id === id ? log : f)));
      return log;
    },
    [feedings, persistFeedings, user?.id]
  );

  const removeFeeding = useCallback(
    async (id: string) => {
      if (user?.id && isSupabaseConfigured) {
        await supabase.from('feeding_logs').delete().eq('id', id).eq('user_id', user.id);
      }
      await persistFeedings(feedings.filter((f) => f.id !== id));
    },
    [feedings, persistFeedings, user?.id]
  );

  const addExercise = useCallback(
    async (input: AddExerciseInput): Promise<ExerciseLog> => {
      const exercisedAt = input.exercisedAt ?? new Date().toISOString();
      const durationMinutes = Math.max(1, Math.round(input.durationMinutes));

      const customType =
        input.exerciseType === 'other'
          ? emptyToUndefined(input.customType?.trim() ?? null)
          : undefined;

      if (user?.id && isSupabaseConfigured) {
        const { data, error } = await supabase
          .from('exercise_logs')
          .insert({
            user_id: user.id,
            pet_id: input.petId,
            exercised_at: exercisedAt,
            exercise_type: input.exerciseType,
            custom_type: emptyToNull(customType),
            duration_minutes: durationMinutes,
            intensity: input.intensity,
            notes: emptyToNull(input.notes),
          })
          .select('*')
          .single();

        if (!error && data) {
          const log = mapExerciseRow(data as Record<string, unknown>);
          await persistExercises([log, ...exercises]);
          return log;
        }
      }

      const log: ExerciseLog = {
        id: localId('ex'),
        petId: input.petId,
        exercisedAt,
        exerciseType: input.exerciseType,
        customType,
        durationMinutes,
        intensity: input.intensity,
        notes: emptyToUndefined(input.notes),
        createdAt: new Date().toISOString(),
      };
      await persistExercises([log, ...exercises]);
      return log;
    },
    [exercises, persistExercises, user?.id]
  );

  const removeExercise = useCallback(
    async (id: string) => {
      if (user?.id && isSupabaseConfigured) {
        await supabase.from('exercise_logs').delete().eq('id', id).eq('user_id', user.id);
      }
      await persistExercises(exercises.filter((e) => e.id !== id));
    },
    [exercises, persistExercises, user?.id]
  );

  const addExpense = useCallback(
    async (input: AddExpenseInput): Promise<Expense> => {
      if (user?.id && isSupabaseConfigured) {
        const payload: Record<string, unknown> = {
          user_id: user.id,
          pet_id: input.petId,
          category: input.category,
          title: input.title.trim(),
          amount: input.amount,
          expense_date: input.expenseDate,
          notes: emptyToNull(input.notes),
        };
        if (input.vetVisitId) {
          payload.vet_visit_id = input.vetVisitId;
        }

        const { data, error } = await supabase
          .from('expenses')
          .insert(payload)
          .select('*')
          .single();

        if (!error && data) {
          const expense = mapExpenseRow(data as Record<string, unknown>);
          await persistExpenses([expense, ...expenses]);
          return expense;
        }
      }

      const expense: Expense = {
        id: localId('exp'),
        petId: input.petId,
        category: input.category,
        title: input.title.trim(),
        amount: input.amount,
        expenseDate: input.expenseDate,
        notes: emptyToUndefined(input.notes),
        vetVisitId: input.vetVisitId,
        createdAt: new Date().toISOString(),
      };
      await persistExpenses([expense, ...expenses]);
      return expense;
    },
    [expenses, persistExpenses, user?.id]
  );

  const addVetVisit = useCallback(
    async (input: AddVetVisitInput): Promise<VetVisit> => {
      let visit: VetVisit | null = null;

      if (user?.id && isSupabaseConfigured) {
        const { data, error } = await supabase
          .from('vet_visits')
          .insert({
            user_id: user.id,
            pet_id: input.petId,
            visit_date: input.visitDate,
            reason: emptyToNull(input.reason),
            diagnosis: emptyToNull(input.diagnosis),
            treatments: emptyToNull(input.treatments),
            next_visit_date: emptyToNull(input.nextVisitDate),
            cost: input.cost ?? null,
            notes: emptyToNull(input.notes),
          })
          .select('*')
          .single();

        if (!error && data) {
          visit = mapVetRow(data as Record<string, unknown>);
        }
      }

      if (!visit) {
        visit = {
          id: localId('vet'),
          petId: input.petId,
          visitDate: input.visitDate,
          reason: emptyToUndefined(input.reason),
          diagnosis: emptyToUndefined(input.diagnosis),
          treatments: emptyToUndefined(input.treatments),
          nextVisitDate: emptyToUndefined(input.nextVisitDate),
          cost: input.cost,
          notes: emptyToUndefined(input.notes),
          createdAt: new Date().toISOString(),
        };
      }

      await persistVets([visit, ...vetVisits]);

      if (input.cost != null && input.cost > 0) {
        const title = input.reason?.trim()
          ? `Vet: ${input.reason.trim()}`
          : 'Vet visit';
        await addExpense({
          petId: input.petId,
          category: 'large',
          title,
          amount: Math.round(input.cost * 100) / 100,
          expenseDate: input.visitDate,
          notes: input.notes?.trim() || undefined,
          vetVisitId: visit.id,
        });
      }

      return visit;
    },
    [addExpense, persistVets, user?.id, vetVisits]
  );

  const updateExpense = useCallback(
    async (id: string, input: AddExpenseInput): Promise<Expense> => {
      const existing = expenses.find((e) => e.id === id);

      if (user?.id && isSupabaseConfigured) {
        const payload: Record<string, unknown> = {
          pet_id: input.petId,
          category: input.category,
          title: input.title.trim(),
          amount: input.amount,
          expense_date: input.expenseDate,
          notes: emptyToNull(input.notes),
        };
        if (input.vetVisitId !== undefined) {
          payload.vet_visit_id = input.vetVisitId || null;
        }

        const { data, error } = await supabase
          .from('expenses')
          .update(payload)
          .eq('id', id)
          .eq('user_id', user.id)
          .select('*')
          .single();

        if (!error && data) {
          const expense = mapExpenseRow(data as Record<string, unknown>);
          await persistExpenses(expenses.map((e) => (e.id === id ? expense : e)));
          return expense;
        }
      }

      const expense: Expense = {
        id,
        petId: input.petId,
        category: input.category,
        title: input.title.trim(),
        amount: input.amount,
        expenseDate: input.expenseDate,
        notes: emptyToUndefined(input.notes),
        vetVisitId: input.vetVisitId ?? existing?.vetVisitId,
        createdAt: existing?.createdAt ?? new Date().toISOString(),
      };
      await persistExpenses(expenses.map((e) => (e.id === id ? expense : e)));
      return expense;
    },
    [expenses, persistExpenses, user?.id]
  );

  const removeExpense = useCallback(
    async (id: string) => {
      if (user?.id && isSupabaseConfigured) {
        await supabase.from('expenses').delete().eq('id', id).eq('user_id', user.id);
      }
      await persistExpenses(expenses.filter((e) => e.id !== id));
    },
    [expenses, persistExpenses, user?.id]
  );

  const updateVetVisit = useCallback(
    async (id: string, input: AddVetVisitInput): Promise<VetVisit> => {
      const existing = vetVisits.find((v) => v.id === id);
      let visit: VetVisit | null = null;

      if (user?.id && isSupabaseConfigured) {
        const { data, error } = await supabase
          .from('vet_visits')
          .update({
            pet_id: input.petId,
            visit_date: input.visitDate,
            reason: emptyToNull(input.reason),
            diagnosis: emptyToNull(input.diagnosis),
            treatments: emptyToNull(input.treatments),
            next_visit_date: emptyToNull(input.nextVisitDate),
            cost: input.cost ?? null,
            notes: emptyToNull(input.notes),
          })
          .eq('id', id)
          .eq('user_id', user.id)
          .select('*')
          .single();

        if (!error && data) {
          visit = mapVetRow(data as Record<string, unknown>);
        }
      }

      if (!visit) {
        visit = {
          id,
          petId: input.petId,
          visitDate: input.visitDate,
          reason: emptyToUndefined(input.reason),
          diagnosis: emptyToUndefined(input.diagnosis),
          treatments: emptyToUndefined(input.treatments),
          nextVisitDate: emptyToUndefined(input.nextVisitDate),
          cost: input.cost,
          notes: emptyToUndefined(input.notes),
          createdAt: existing?.createdAt ?? new Date().toISOString(),
        };
      }

      await persistVets(vetVisits.map((v) => (v.id === id ? visit! : v)));

      const linked = expenses.find((e) => e.vetVisitId === id);
      const title = input.reason?.trim() ? `Vet: ${input.reason.trim()}` : 'Vet visit';

      if (input.cost != null && input.cost > 0) {
        if (linked) {
          await updateExpense(linked.id, {
            petId: input.petId,
            category: 'large',
            title,
            amount: Math.round(input.cost * 100) / 100,
            expenseDate: input.visitDate,
            notes: input.notes?.trim() || undefined,
            vetVisitId: id,
          });
        } else {
          await addExpense({
            petId: input.petId,
            category: 'large',
            title,
            amount: Math.round(input.cost * 100) / 100,
            expenseDate: input.visitDate,
            notes: input.notes?.trim() || undefined,
            vetVisitId: id,
          });
        }
      } else if (linked) {
        await removeExpense(linked.id);
      }

      return visit;
    },
    [addExpense, expenses, persistVets, removeExpense, updateExpense, user?.id, vetVisits]
  );

  const removeVetVisit = useCallback(
    async (id: string) => {
      if (user?.id && isSupabaseConfigured) {
        // Linked expenses cascade when vet_visit_id FK is present; also clear locally.
        await supabase.from('expenses').delete().eq('vet_visit_id', id).eq('user_id', user.id);
        await supabase.from('vet_visits').delete().eq('id', id).eq('user_id', user.id);
      }
      await persistExpenses(expenses.filter((e) => e.vetVisitId !== id));
      await persistVets(vetVisits.filter((v) => v.id !== id));
    },
    [expenses, persistExpenses, persistVets, user?.id, vetVisits]
  );

  const addCareTask = useCallback(
    async (petId: string, name: string): Promise<CareTask | null> => {
      const trimmed = name.trim();
      if (!trimmed) return null;
      const existing = findCareTaskByName(careTasks, petId, trimmed);
      if (existing) return existing;
      const task = await createCareTask(petId, trimmed);
      await persistCareTasks([task, ...careTasks]);
      return task;
    },
    [careTasks, createCareTask, persistCareTasks]
  );

  const renameCareTask = useCallback(
    async (id: string, name: string): Promise<'ok' | 'duplicate' | 'empty'> => {
      const trimmed = name.trim();
      if (!trimmed) return 'empty';
      const existing = careTasks.find((t) => t.id === id);
      if (!existing) return 'empty';
      const duplicate = careTasks.find(
        (t) =>
          t.id !== id &&
          t.petId === existing.petId &&
          t.name.trim().toLowerCase() === trimmed.toLowerCase()
      );
      if (duplicate) return 'duplicate';

      if (user?.id && isSupabaseConfigured) {
        await supabase
          .from('care_tasks')
          .update({ name: trimmed })
          .eq('id', id)
          .eq('user_id', user.id);
        await supabase
          .from('care_logs')
          .update({ title: trimmed })
          .eq('task_id', id)
          .eq('user_id', user.id);
      }

      await persistCareTasks(careTasks.map((t) => (t.id === id ? { ...t, name: trimmed } : t)));
      await persistCareLogs(
        careLogs.map((log) => (log.taskId === id ? { ...log, title: trimmed } : log))
      );
      return 'ok';
    },
    [careLogs, careTasks, persistCareLogs, persistCareTasks, user?.id]
  );

  const removeCareTask = useCallback(
    async (id: string) => {
      if (user?.id && isSupabaseConfigured) {
        await supabase.from('care_tasks').delete().eq('id', id).eq('user_id', user.id);
      }
      await persistCareTasks(careTasks.filter((t) => t.id !== id));
      await persistCareLogs(
        careLogs.map((log) => (log.taskId === id ? { ...log, taskId: undefined } : log))
      );
    },
    [careLogs, careTasks, persistCareLogs, persistCareTasks, user?.id]
  );

  const ensureCareTask = useCallback(
    async (petId: string, title: string, preferredId?: string) => {
      const named = findCareTaskByName(careTasks, petId, title);
      if (named) {
        return { tasks: careTasks, taskId: named.id, title: named.name };
      }
      const current = preferredId
        ? careTasks.find((t) => t.id === preferredId && t.petId === petId)
        : undefined;
      if (current && current.name.trim().toLowerCase() === title.trim().toLowerCase()) {
        return { tasks: careTasks, taskId: current.id, title: current.name };
      }
      const task = await createCareTask(petId, title);
      const tasks = [task, ...careTasks.filter((t) => t.id !== task.id)];
      await persistCareTasks(tasks);
      return { tasks, taskId: task.id, title: task.name };
    },
    [careTasks, createCareTask, persistCareTasks]
  );

  const addCareLog = useCallback(
    async (input: AddCareLogInput): Promise<CareLog> => {
      const doneAt = input.doneAt ?? new Date().toISOString();
      const ensured = await ensureCareTask(input.petId, input.title, input.taskId);

      if (user?.id && isSupabaseConfigured) {
        const { data, error } = await supabase
          .from('care_logs')
          .insert({
            user_id: user.id,
            pet_id: input.petId,
            task_id: ensured.taskId,
            title: ensured.title,
            done_at: doneAt,
            notes: emptyToNull(input.notes),
          })
          .select('*')
          .single();

        if (!error && data) {
          const log = mapCareLogRow(data as Record<string, unknown>);
          await persistCareLogs([log, ...careLogs]);
          return log;
        }
      }

      const log: CareLog = {
        id: localId('care'),
        petId: input.petId,
        taskId: ensured.taskId,
        title: ensured.title,
        doneAt,
        notes: emptyToUndefined(input.notes),
        createdAt: new Date().toISOString(),
      };
      await persistCareLogs([log, ...careLogs]);
      return log;
    },
    [careLogs, ensureCareTask, persistCareLogs, user?.id]
  );

  const updateCareLog = useCallback(
    async (id: string, input: AddCareLogInput): Promise<CareLog> => {
      const existing = careLogs.find((log) => log.id === id);
      const doneAt = input.doneAt ?? existing?.doneAt ?? new Date().toISOString();
      const ensured = await ensureCareTask(
        input.petId,
        input.title,
        input.taskId ?? existing?.taskId
      );

      if (user?.id && isSupabaseConfigured) {
        const { data, error } = await supabase
          .from('care_logs')
          .update({
            pet_id: input.petId,
            task_id: ensured.taskId,
            title: ensured.title,
            done_at: doneAt,
            notes: emptyToNull(input.notes),
          })
          .eq('id', id)
          .eq('user_id', user.id)
          .select('*')
          .single();

        if (!error && data) {
          const log = mapCareLogRow(data as Record<string, unknown>);
          await persistCareLogs(careLogs.map((item) => (item.id === id ? log : item)));
          return log;
        }
      }

      const log: CareLog = {
        id,
        petId: input.petId,
        taskId: ensured.taskId,
        title: ensured.title,
        doneAt,
        notes: emptyToUndefined(input.notes),
        createdAt: existing?.createdAt ?? new Date().toISOString(),
      };
      await persistCareLogs(careLogs.map((item) => (item.id === id ? log : item)));
      return log;
    },
    [careLogs, ensureCareTask, persistCareLogs, user?.id]
  );

  const removeCareLog = useCallback(
    async (id: string) => {
      if (user?.id && isSupabaseConfigured) {
        await supabase.from('care_logs').delete().eq('id', id).eq('user_id', user.id);
      }
      await persistCareLogs(careLogs.filter((log) => log.id !== id));
    },
    [careLogs, persistCareLogs, user?.id]
  );

  const careTasksForPet = useCallback(
    (petId: string) =>
      careTasks
        .filter((t) => t.petId === petId)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [careTasks]
  );

  const careLogsForPet = useCallback(
    (petId: string) => careLogs.filter((log) => log.petId === petId),
    [careLogs]
  );

  const careLogsForPetOnDate = useCallback(
    (petId: string, dateIso: string) =>
      careLogs
        .filter((log) => log.petId === petId && localDateIso(new Date(log.doneAt)) === dateIso)
        .sort((a, b) => b.doneAt.localeCompare(a.doneAt)),
    [careLogs]
  );

  const feedingsForPet = useCallback(
    (petId: string) => feedings.filter((f) => f.petId === petId),
    [feedings]
  );

  const feedingsForPetOnDate = useCallback(
    (petId: string, dateIso: string) =>
      feedings
        .filter((f) => f.petId === petId && localDateIso(new Date(f.fedAt)) === dateIso)
        .sort((a, b) => b.fedAt.localeCompare(a.fedAt)),
    [feedings]
  );

  const caloriesForPetOnDate = useCallback(
    (petId: string, dateIso: string) =>
      feedingsForPetOnDate(petId, dateIso).reduce((sum, f) => sum + (f.calories ?? 0), 0),
    [feedingsForPetOnDate]
  );

  const todayCaloriesForPet = useCallback(
    (petId: string) => caloriesForPetOnDate(petId, localDateIso()),
    [caloriesForPetOnDate]
  );

  const exercisesForPet = useCallback(
    (petId: string) => exercises.filter((e) => e.petId === petId),
    [exercises]
  );

  const exercisesForPetOnDate = useCallback(
    (petId: string, dateIso: string) =>
      exercises
        .filter((e) => e.petId === petId && localDateIso(new Date(e.exercisedAt)) === dateIso)
        .sort((a, b) => b.exercisedAt.localeCompare(a.exercisedAt)),
    [exercises]
  );

  const minutesForPetOnDate = useCallback(
    (petId: string, dateIso: string) =>
      exercisesForPetOnDate(petId, dateIso).reduce((sum, e) => sum + (e.durationMinutes ?? 0), 0),
    [exercisesForPetOnDate]
  );

  const vetVisitsForPet = useCallback(
    (petId: string) => vetVisits.filter((v) => v.petId === petId),
    [vetVisits]
  );

  const expensesForPet = useCallback(
    (petId: string) => expenses.filter((e) => e.petId === petId),
    [expenses]
  );

  const value = useMemo(
    () => ({
      feedings,
      exercises,
      vetVisits,
      expenses,
      careTasks,
      careLogs,
      isLoading,
      addFeeding,
      updateFeeding,
      removeFeeding,
      addExercise,
      removeExercise,
      addVetVisit,
      updateVetVisit,
      removeVetVisit,
      addExpense,
      updateExpense,
      removeExpense,
      addCareTask,
      renameCareTask,
      removeCareTask,
      addCareLog,
      updateCareLog,
      removeCareLog,
      careTasksForPet,
      careLogsForPet,
      careLogsForPetOnDate,
      feedingsForPet,
      feedingsForPetOnDate,
      caloriesForPetOnDate,
      todayCaloriesForPet,
      exercisesForPet,
      exercisesForPetOnDate,
      minutesForPetOnDate,
      vetVisitsForPet,
      expensesForPet,
    }),
    [
      feedings,
      exercises,
      vetVisits,
      expenses,
      careTasks,
      careLogs,
      isLoading,
      addFeeding,
      updateFeeding,
      removeFeeding,
      addExercise,
      removeExercise,
      addVetVisit,
      updateVetVisit,
      removeVetVisit,
      addExpense,
      updateExpense,
      removeExpense,
      addCareTask,
      renameCareTask,
      removeCareTask,
      addCareLog,
      updateCareLog,
      removeCareLog,
      careTasksForPet,
      careLogsForPet,
      careLogsForPetOnDate,
      feedingsForPet,
      feedingsForPetOnDate,
      caloriesForPetOnDate,
      todayCaloriesForPet,
      exercisesForPet,
      exercisesForPetOnDate,
      minutesForPetOnDate,
      vetVisitsForPet,
      expensesForPet,
    ]
  );

  return <CareLogsContext.Provider value={value}>{children}</CareLogsContext.Provider>;
}

export function useCareLogs() {
  const ctx = useContext(CareLogsContext);
  if (!ctx) throw new Error('useCareLogs must be used within CareLogsProvider');
  return ctx;
}
