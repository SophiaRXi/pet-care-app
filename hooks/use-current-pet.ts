import { useLocalSearchParams } from 'expo-router';

import { usePets } from '@/context/PetContext';

export function useCurrentPet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { pets, isLoading, updatePet, removePet } = usePets();
  const pet = pets.find((p) => p.id === id);

  return { petId: id, pet, pets, isLoading, updatePet, removePet };
}
