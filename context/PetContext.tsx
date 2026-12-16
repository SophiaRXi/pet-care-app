import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import { useAuth } from '@/context/AuthContext';
import { storageGetItem, storageSetItem } from '@/lib/storage';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type {
  ActivityLevel,
  Pet,
  PetSex,
  PetType,
  SavedTreat,
  WeightUnit,
} from '@/types';

const LOCAL_STORAGE_KEY = '@pet-care-app:pets';

const ACTIVITY_MULTIPLIER: Record<ActivityLevel, number> = {
  low: 0.85,
  moderate: 1,
  high: 1.15,
  very_high: 1.3,
};

function estimateDailyCalories(
  species: PetType,
  weightLbs: number | undefined,
  activityLevel: ActivityLevel
): number {
  let base: number;
  if (!weightLbs || weightLbs <= 0) {
    const defaults: Record<PetType, number> = {
      dog: 800,
      cat: 200,
      bird: 50,
      fish: 0,
      rabbit: 100,
      hamster: 20,
      other: 200,
    };
    base = defaults[species];
  } else if (species === 'dog') {
    base = Math.round(weightLbs * 30);
  } else if (species === 'cat') {
    base = Math.round(weightLbs * 25);
  } else if (species === 'rabbit') {
    base = Math.round(weightLbs * 50);
  } else {
    base = Math.round(weightLbs * 20);
  }
  return Math.round(base * ACTIVITY_MULTIPLIER[activityLevel]);
}

function toLbs(weight: number, unit: WeightUnit): number {
  return unit === 'kg' ? weight * 2.205 : weight;
}

function storageKeyForUser(userId: string | null) {
  return userId ? `${LOCAL_STORAGE_KEY}:${userId}` : LOCAL_STORAGE_KEY;
}

function emptyToNull(value?: string): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function emptyToUndefined(value?: string | null): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export type PetFormInput = {
  name: string;
  species: PetType;
  breed: string;
  weight?: number;
  weightUnit: WeightUnit;
  ageYears?: number;
  sex: PetSex;
  isNeutered?: boolean;
  activityLevel: ActivityLevel;
  allergies?: string;
  medicalConditions?: string;
  medications?: string;
  microchipId?: string;
  vetName?: string;
  vetPhone?: string;
  lastVetVisit?: string;
  notes?: string;
  defaultServingCups?: number;
  defaultServingCalories?: number;
  savedTreats?: SavedTreat[];
};

function parseSavedTreats(value: unknown): SavedTreat[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const row = item as Record<string, unknown>;
      const name = typeof row.name === 'string' ? row.name.trim() : '';
      if (!name) return null;
      return {
        id: typeof row.id === 'string' ? row.id : `treat-${Math.random().toString(36).slice(2, 9)}`,
        name,
        calories: typeof row.calories === 'number' ? row.calories : undefined,
      } satisfies SavedTreat;
    })
    .filter((t): t is SavedTreat => t != null);
}

function mapRowToPet(row: Record<string, unknown>): Pet {
  return {
    id: row.id as string,
    name: row.name as string,
    species: row.species as PetType,
    breed: row.breed as string,
    weight: (row.weight as number | null) ?? undefined,
    weightUnit: ((row.weight_unit as WeightUnit | null) ?? 'lbs') as WeightUnit,
    ageYears: (row.age_years as number | null) ?? undefined,
    sex: ((row.sex as PetSex | null) ?? 'unknown') as PetSex,
    isNeutered: (row.is_neutered as boolean | null) ?? undefined,
    activityLevel: ((row.activity_level as ActivityLevel | null) ?? 'moderate') as ActivityLevel,
    allergies: emptyToUndefined(row.allergies as string | null),
    medicalConditions: emptyToUndefined(row.medical_conditions as string | null),
    medications: emptyToUndefined(row.medications as string | null),
    microchipId: emptyToUndefined(row.microchip_id as string | null),
    vetName: emptyToUndefined(row.vet_name as string | null),
    vetPhone: emptyToUndefined(row.vet_phone as string | null),
    lastVetVisit: emptyToUndefined(row.last_vet_visit as string | null),
    notes: emptyToUndefined(row.notes as string | null),
    dailyCalorieTarget: (row.daily_calorie_target as number) ?? 200,
    defaultServingCups: (row.default_serving_cups as number | null) ?? undefined,
    defaultServingCalories: (row.default_serving_calories as number | null) ?? undefined,
    savedTreats: parseSavedTreats(row.saved_treats),
    createdAt: row.created_at as string,
  };
}

function inputToDbPayload(input: PetFormInput, dailyCalorieTarget: number) {
  return {
    name: input.name.trim(),
    species: input.species,
    breed: input.breed.trim() || 'Mixed',
    weight: input.weight ?? null,
    weight_unit: input.weightUnit,
    age_years: input.ageYears ?? null,
    sex: input.sex,
    is_neutered: input.isNeutered ?? null,
    activity_level: input.activityLevel,
    allergies: emptyToNull(input.allergies),
    medical_conditions: emptyToNull(input.medicalConditions),
    medications: emptyToNull(input.medications),
    microchip_id: emptyToNull(input.microchipId),
    vet_name: emptyToNull(input.vetName),
    vet_phone: emptyToNull(input.vetPhone),
    last_vet_visit: emptyToNull(input.lastVetVisit),
    notes: emptyToNull(input.notes),
    daily_calorie_target: dailyCalorieTarget,
    default_serving_cups: input.defaultServingCups ?? null,
    default_serving_calories: input.defaultServingCalories ?? null,
    saved_treats: input.savedTreats ?? [],
  };
}

function buildLocalPet(id: string, input: PetFormInput, dailyCalorieTarget: number, createdAt: string): Pet {
  return {
    id,
    name: input.name.trim(),
    species: input.species,
    breed: input.breed.trim() || 'Mixed',
    weight: input.weight,
    weightUnit: input.weightUnit,
    ageYears: input.ageYears,
    sex: input.sex,
    isNeutered: input.isNeutered,
    activityLevel: input.activityLevel,
    allergies: emptyToUndefined(input.allergies),
    medicalConditions: emptyToUndefined(input.medicalConditions),
    medications: emptyToUndefined(input.medications),
    microchipId: emptyToUndefined(input.microchipId),
    vetName: emptyToUndefined(input.vetName),
    vetPhone: emptyToUndefined(input.vetPhone),
    lastVetVisit: emptyToUndefined(input.lastVetVisit),
    notes: emptyToUndefined(input.notes),
    dailyCalorieTarget,
    defaultServingCups: input.defaultServingCups,
    defaultServingCalories: input.defaultServingCalories,
    savedTreats: input.savedTreats ?? [],
    createdAt,
  };
}

function caloriesForInput(input: PetFormInput): number {
  const weightLbs = input.weight != null ? toLbs(input.weight, input.weightUnit) : undefined;
  return estimateDailyCalories(input.species, weightLbs, input.activityLevel);
}

interface PetContextValue {
  pets: Pet[];
  addPet: (input: PetFormInput) => Promise<Pet>;
  updatePet: (id: string, input: PetFormInput) => Promise<Pet>;
  removePet: (id: string) => Promise<void>;
  isLoading: boolean;
}

const PetContext = createContext<PetContextValue | null>(null);

export function PetProvider({ children }: { children: React.ReactNode }) {
  const { user, isLoading: authLoading } = useAuth();
  const [pets, setPets] = useState<Pet[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;

    let cancelled = false;
    setIsLoading(true);

    async function load() {
      try {
        const key = storageKeyForUser(user?.id ?? null);

        if (user?.id && isSupabaseConfigured) {
          const { data, error } = await supabase
            .from('pets')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: true });

          if (!error && data) {
            let mapped = data.map((row) => mapRowToPet(row as Record<string, unknown>));
            // Keep local standard-meal / treats if cloud row is missing those fields
            // (e.g. migration not run yet, or stale select).
            const rawLocal = await storageGetItem(key);
            if (rawLocal) {
              try {
                const localPets = JSON.parse(rawLocal) as Pet[];
                if (Array.isArray(localPets)) {
                  mapped = mapped.map((cloudPet) => {
                    const local = localPets.find((p) => p.id === cloudPet.id);
                    if (!local) return cloudPet;
                    return {
                      ...cloudPet,
                      defaultServingCups:
                        cloudPet.defaultServingCups ?? local.defaultServingCups,
                      defaultServingCalories:
                        cloudPet.defaultServingCalories ?? local.defaultServingCalories,
                      savedTreats:
                        cloudPet.savedTreats?.length > 0
                          ? cloudPet.savedTreats
                          : Array.isArray(local.savedTreats)
                            ? local.savedTreats
                            : [],
                    };
                  });
                }
              } catch {
                /* ignore corrupt local cache */
              }
            }
            if (!cancelled) {
              setPets(mapped);
              await storageSetItem(key, JSON.stringify(mapped));
            }
            return;
          }
        }

        const raw = await storageGetItem(key);
        if (!cancelled) {
          if (raw) {
            try {
              const parsed = JSON.parse(raw) as Pet[];
              setPets(
                Array.isArray(parsed)
                  ? parsed.map((p) => ({
                      ...p,
                      sex: p.sex ?? 'unknown',
                      activityLevel: p.activityLevel ?? 'moderate',
                      savedTreats: Array.isArray(p.savedTreats) ? p.savedTreats : [],
                    }))
                  : []
              );
            } catch {
              setPets([]);
            }
          } else {
            setPets([]);
          }
        }
      } catch {
        if (!cancelled) setPets([]);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [user?.id, authLoading]);

  const persistLocal = useCallback(
    async (next: Pet[]) => {
      setPets(next);
      await storageSetItem(storageKeyForUser(user?.id ?? null), JSON.stringify(next));
    },
    [user?.id]
  );

  const addPet = useCallback(
    async (input: PetFormInput): Promise<Pet> => {
      const dailyCalorieTarget = caloriesForInput(input);

      if (user?.id && isSupabaseConfigured) {
        const { data, error } = await supabase
          .from('pets')
          .insert({
            user_id: user.id,
            ...inputToDbPayload(input, dailyCalorieTarget),
          })
          .select('*')
          .single();

        if (!error && data) {
          const pet = mapRowToPet(data as Record<string, unknown>);
          await persistLocal([...pets, pet]);
          return pet;
        }
      }

      const pet = buildLocalPet(
        `pet-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        input,
        dailyCalorieTarget,
        new Date().toISOString()
      );
      await persistLocal([...pets, pet]);
      return pet;
    },
    [pets, persistLocal, user?.id]
  );

  const updatePet = useCallback(
    async (id: string, input: PetFormInput): Promise<Pet> => {
      const existing = pets.find((p) => p.id === id);
      if (!existing) throw new Error('Pet not found');

      const dailyCalorieTarget = caloriesForInput(input);

      // Always build the full local pet from input so standard meal / treats
      // survive refresh even if the cloud schema is missing columns.
      const localPet = buildLocalPet(id, input, dailyCalorieTarget, existing.createdAt);

      if (user?.id && isSupabaseConfigured) {
        const { data, error } = await supabase
          .from('pets')
          .update(inputToDbPayload(input, dailyCalorieTarget))
          .eq('id', id)
          .eq('user_id', user.id)
          .select('*')
          .single();

        if (!error && data) {
          const cloudPet = mapRowToPet(data as Record<string, unknown>);
          const pet: Pet = {
            ...cloudPet,
            defaultServingCups:
              cloudPet.defaultServingCups ?? localPet.defaultServingCups,
            defaultServingCalories:
              cloudPet.defaultServingCalories ?? localPet.defaultServingCalories,
            savedTreats:
              cloudPet.savedTreats?.length > 0
                ? cloudPet.savedTreats
                : localPet.savedTreats,
          };
          await persistLocal(pets.map((p) => (p.id === id ? pet : p)));
          return pet;
        }
      }

      await persistLocal(pets.map((p) => (p.id === id ? localPet : p)));
      return localPet;
    },
    [pets, persistLocal, user?.id]
  );

  const removePet = useCallback(
    async (id: string) => {
      if (user?.id && isSupabaseConfigured) {
        await supabase.from('pets').delete().eq('id', id).eq('user_id', user.id);
      }
      await persistLocal(pets.filter((p) => p.id !== id));
    },
    [pets, persistLocal, user?.id]
  );

  return (
    <PetContext.Provider value={{ pets, addPet, updatePet, removePet, isLoading }}>
      {children}
    </PetContext.Provider>
  );
}

export function usePets() {
  const ctx = useContext(PetContext);
  if (!ctx) throw new Error('usePets must be used within PetProvider');
  return ctx;
}
