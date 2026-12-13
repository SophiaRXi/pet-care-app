import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet } from 'react-native';

import { AddPetForm } from '@/components/AddPetForm';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { usePets } from '@/context/PetContext';

export default function EditPetScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { pets, updatePet } = usePets();
  const pet = pets.find((p) => p.id === id);

  if (!pet) {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText>Pet not found</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title" style={styles.title}>
        Edit {pet.name}
      </ThemedText>
      <AddPetForm
        initialPet={pet}
        submitLabel="Save changes"
        onSubmit={async (input) => {
          await updatePet(pet.id, input);
          if (router.canDismiss()) router.dismiss();
          else if (router.canGoBack()) router.back();
          else router.replace(`/pet/${pet.id}`);
        }}
        onCancel={() => {
          if (router.canDismiss()) router.dismiss();
          else if (router.canGoBack()) router.back();
          else router.replace(`/pet/${pet.id}`);
        }}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 8,
  },
});
