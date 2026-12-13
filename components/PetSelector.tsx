import { StyleSheet, View } from 'react-native';

import { Dropdown } from '@/components/ui/dropdown';
import { ThemedText } from '@/components/themed-text';
import type { Pet } from '@/types';

export function PetSelector({
  pets,
  value,
  onChange,
  label = 'Pet',
}: {
  pets: Pet[];
  value: string;
  onChange: (petId: string) => void;
  label?: string;
}) {
  if (pets.length === 0) {
    return (
      <View style={styles.empty}>
        <ThemedText>Add a pet first to use this feature.</ThemedText>
      </View>
    );
  }

  if (pets.length === 1) {
    return null;
  }

  return (
    <View style={styles.wrap}>
      <ThemedText type="subtitle" style={styles.label}>
        {label}
      </ThemedText>
      <Dropdown
        options={pets.map((p) => ({ value: p.id, label: p.name }))}
        value={value}
        onSelect={onChange}
        placeholder="Select pet"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 8,
  },
  label: {
    marginBottom: 10,
  },
  empty: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.03)',
  },
});
