import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import { AddPetForm } from '@/components/AddPetForm';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { usePets } from '@/context/PetContext';

export default function AddPetScreen() {
  const { addPet } = usePets();

  return (
    <ThemedView style={styles.container}>
      <ThemedText type="title" style={styles.title}>
        Add Pet
      </ThemedText>
      <AddPetForm
        onSubmit={async (input) => {
          const pet = await addPet(input);
          if (router.canDismiss()) {
            router.dismiss();
          }
          router.push(`/pet/${pet.id}`);
        }}
        onCancel={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/');
        }}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  title: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 8,
  },
});
