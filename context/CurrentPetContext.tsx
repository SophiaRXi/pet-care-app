import { useGlobalSearchParams, useLocalSearchParams } from 'expo-router';
import React, { createContext, useContext, useMemo } from 'react';

import { usePets } from '@/context/PetContext';
import type { Pet } from '@/types';

function normalizeId(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value || undefined;
}

const CurrentPetIdContext = createContext<string | undefined>(undefined);

/** Provides the dynamic [id] from the pet layout so nested tabs always see it. */
export function CurrentPetIdProvider({
  petId,
  children,
}: {
  petId: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <CurrentPetIdContext.Provider value={petId}>{children}</CurrentPetIdContext.Provider>
  );
}

export function useCurrentPet() {
  const fromLayout = useContext(CurrentPetIdContext);
  const local = useLocalSearchParams<{ id?: string | string[] }>();
  const global = useGlobalSearchParams<{ id?: string | string[] }>();
  const { pets, isLoading, updatePet, removePet } = usePets();

  const petId = useMemo(
    () => fromLayout ?? normalizeId(local.id) ?? normalizeId(global.id),
    [fromLayout, local.id, global.id]
  );

  const pet: Pet | undefined = useMemo(
    () => (petId ? pets.find((p) => p.id === petId) : undefined),
    [pets, petId]
  );

  return { petId, pet, pets, isLoading, updatePet, removePet };
}
