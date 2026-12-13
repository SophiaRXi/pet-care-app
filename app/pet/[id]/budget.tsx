import { ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useCareLogs } from '@/context/CareLogsContext';
import { useCurrentPet } from '@/hooks/use-current-pet';
import { MOCK_BRANDS } from '@/data/mock';

function estimateWeeklyFood(dailyCalorieTarget: number) {
  const mainFood = MOCK_BRANDS.find((b) => b.id === 'brand-1');
  const treatBrand = MOCK_BRANDS.find((b) => b.id === 'treat-1');
  const cupsPerWeek = (dailyCalorieTarget * 7) / (mainFood?.caloriesPerCup ?? 350);
  const bagsPerWeek = cupsPerWeek / 60;
  const food = (mainFood?.pricePerUnit ?? 65) * Math.max(0.1, bagsPerWeek);
  const treats = ((treatBrand?.pricePerUnit ?? 25) / 36) * 14;
  const care = 5;
  return {
    food: Math.round(food * 100) / 100,
    treats: Math.round(treats * 100) / 100,
    care,
    total: Math.round((food + treats + care) * 100) / 100,
  };
}

function startOfWeekIso() {
  const d = new Date();
  const day = d.getDay();
  const diff = day === 0 ? 6 : day - 1;
  d.setDate(d.getDate() - diff);
  return d.toISOString().split('T')[0];
}

export default function PetBudgetScreen() {
  const { pet } = useCurrentPet();
  const { vetVisits } = useCareLogs();
  const weekStart = startOfWeekIso();

  if (!pet) {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText>Pet not found</ThemedText>
      </ThemedView>
    );
  }

  const cost = estimateWeeklyFood(pet.dailyCalorieTarget);
  const monthly = cost.total * 4.33;
  const vetSpendThisWeek = vetVisits
    .filter((v) => v.petId === pet.id && v.visitDate >= weekStart && v.cost != null)
    .reduce((sum, v) => sum + (v.cost ?? 0), 0);

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <ThemedText type="title">Budget</ThemedText>
      <ThemedText style={styles.subtitle}>Estimates for {pet.name}</ThemedText>

      <ThemedView style={styles.summaryCard}>
        <ThemedText type="subtitle">Food & care</ThemedText>
        <ThemedText style={styles.bigNumber}>${cost.total.toFixed(2)}/week</ThemedText>
        <ThemedText style={styles.monthlyEst}>~${monthly.toFixed(2)}/month</ThemedText>
      </ThemedView>

      {vetSpendThisWeek > 0 && (
        <ThemedView style={styles.vetSpendCard}>
          <ThemedText type="defaultSemiBold">Vet spend this week</ThemedText>
          <ThemedText style={styles.vetSpend}>${vetSpendThisWeek.toFixed(2)}</ThemedText>
        </ThemedView>
      )}

      <ThemedView style={styles.petBudgetCard}>
        <View style={styles.costRows}>
          <ThemedText style={styles.costRow}>
            Food: <ThemedText type="defaultSemiBold">${cost.food.toFixed(2)}</ThemedText>
          </ThemedText>
          <ThemedText style={styles.costRow}>
            Treats: <ThemedText type="defaultSemiBold">${cost.treats.toFixed(2)}</ThemedText>
          </ThemedText>
          <ThemedText style={styles.costRow}>
            Care supplies: <ThemedText type="defaultSemiBold">${cost.care.toFixed(2)}</ThemedText>
          </ThemedText>
        </View>
      </ThemedView>

      <ThemedView style={styles.noteCard}>
        <ThemedText type="defaultSemiBold">Note</ThemedText>
        <ThemedText>
          Based on {pet.name}&apos;s calorie target and sample brand prices.
        </ThemedText>
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: 24, paddingBottom: 48 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  subtitle: { opacity: 0.75, marginTop: 6, marginBottom: 20 },
  summaryCard: {
    padding: 20,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.04)',
    marginBottom: 14,
    alignItems: 'center',
  },
  vetSpendCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.03)',
    marginBottom: 20,
    alignItems: 'center',
    gap: 4,
  },
  vetSpend: { fontSize: 22, fontWeight: '700' },
  bigNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    marginVertical: 4,
  },
  monthlyEst: {
    fontSize: 15,
    opacity: 0.8,
  },
  petBudgetCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    backgroundColor: 'rgba(0,0,0,0.03)',
    gap: 8,
  },
  costRows: { gap: 4 },
  costRow: { fontSize: 15 },
  noteCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.03)',
    gap: 8,
    marginTop: 8,
  },
});
