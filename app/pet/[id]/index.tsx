import { Href, router } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useCareLogs } from '@/context/CareLogsContext';
import { useCurrentPet } from '@/hooks/use-current-pet';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { ActivityLevel, Pet, PetSex } from '@/types';

const SEX_LABELS: Record<PetSex, string> = {
  male: 'Male',
  female: 'Female',
  unknown: 'Unknown',
};

const ACTIVITY_LABELS: Record<ActivityLevel, string> = {
  low: 'Low',
  moderate: 'Moderate',
  high: 'High',
  very_high: 'Very high',
};

function formatVisit(dateStr?: string) {
  if (!dateStr) return null;
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString();
}

function HealthRow({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <View style={styles.healthRow}>
      <ThemedText style={styles.healthLabel}>{label}</ThemedText>
      <ThemedText style={styles.healthValue}>{value}</ThemedText>
    </View>
  );
}

function hasHealthDetails(pet: Pet) {
  return Boolean(
    pet.ageYears != null ||
      pet.sex !== 'unknown' ||
      pet.isNeutered != null ||
      pet.allergies ||
      pet.medicalConditions ||
      pet.medications ||
      pet.microchipId ||
      pet.vetName ||
      pet.vetPhone ||
      pet.lastVetVisit ||
      pet.notes
  );
}

export default function PetInfoScreen() {
  const { pet, removePet } = useCurrentPet();
  const { todayCaloriesForPet, feedingsForPet, vetVisitsForPet, addFeeding } = useCareLogs();
  const colorScheme = useColorScheme();
  const tint = Colors[colorScheme ?? 'light'].tint;
  const isDark = (colorScheme ?? 'light') === 'dark';
  const [quickBusy, setQuickBusy] = useState(false);
  const [quickDone, setQuickDone] = useState(false);

  if (!pet) {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText>Pet not found</ThemedText>
      </ThemedView>
    );
  }

  const todayCals = todayCaloriesForPet(pet.id);
  const feedingCount = feedingsForPet(pet.id).length;
  const visitCount = vetVisitsForPet(pet.id).length;
  const danger = '#c0392b';
  const hasStandard = pet.defaultServingCups != null && pet.defaultServingCups > 0;
  const standardCals =
    pet.defaultServingCalories ??
    (pet.defaultServingCups != null ? Math.round(pet.defaultServingCups * 350) : undefined);

  const confirmDelete = () => {
    const message = `Remove ${pet.name}? This can’t be undone.`;
    const doDelete = async () => {
      await removePet(pet.id);
      router.replace('/');
    };

    if (Platform.OS === 'web') {
      if (window.confirm(message)) void doDelete();
      return;
    }

    Alert.alert('Delete pet', message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void doDelete() },
    ]);
  };

  const quickFeed = async () => {
    if (!hasStandard) {
      router.push(`/edit-pet/${pet.id}` as Href);
      return;
    }
    setQuickBusy(true);
    try {
      await addFeeding({
        petId: pet.id,
        mealType: pet.defaultMealType ?? 'breakfast',
        amountCups: pet.defaultServingCups,
        calories: standardCals,
      });
      setQuickDone(true);
      setTimeout(() => setQuickDone(false), 1800);
    } finally {
      setQuickBusy(false);
    }
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <ThemedText type="title">{pet.name}</ThemedText>
      <ThemedText style={styles.meta}>
        {pet.species} • {pet.breed}
        {pet.weight != null && ` • ${pet.weight} ${pet.weightUnit}`}
        {pet.ageYears != null && ` • ${pet.ageYears} yrs`}
      </ThemedText>

      <Pressable
        onPress={() => void quickFeed()}
        disabled={quickBusy}
        style={[
          styles.quickFeedBtn,
          {
            backgroundColor: quickDone ? '#27ae60' : tint,
            opacity: quickBusy ? 0.7 : 1,
          },
        ]}>
        <ThemedText style={styles.quickFeedText}>
          {quickDone
            ? 'Logged!'
            : hasStandard
              ? `Fed ${pet.name} · ${pet.defaultServingCups} cups`
              : 'Set standard serving'}
        </ThemedText>
        {hasStandard && !quickDone ? (
          <ThemedText style={styles.quickFeedSub}>
            {(pet.defaultMealType ?? 'breakfast').replace(/^./, (c) => c.toUpperCase())}
            {standardCals != null ? ` · ~${standardCals} kcal` : ''}
          </ThemedText>
        ) : null}
      </Pressable>

      <View style={styles.actionsRow}>
        <Pressable
          onPress={() => router.push(`/edit-pet/${pet.id}` as Href)}
          style={[styles.actionBtn, { backgroundColor: tint }]}>
          <ThemedText style={styles.actionBtnText}>Edit details</ThemedText>
        </Pressable>
        <Pressable
          onPress={confirmDelete}
          style={[
            styles.actionBtn,
            styles.deleteBtn,
            { borderColor: danger, backgroundColor: isDark ? 'rgba(192,57,43,0.15)' : '#fdecea' },
          ]}>
          <ThemedText style={[styles.actionBtnText, { color: danger }]}>Delete</ThemedText>
        </Pressable>
      </View>

      <ThemedView style={styles.section}>
        <ThemedText type="subtitle">Quick snapshot</ThemedText>
        <ThemedView style={styles.card}>
          <ThemedText>
            Today’s feedings:{' '}
            <ThemedText type="defaultSemiBold">
              {todayCals} / {pet.dailyCalorieTarget} kcal
            </ThemedText>
          </ThemedText>
          <ThemedText style={styles.snapshotMeta}>
            {feedingCount} feeding{feedingCount === 1 ? '' : 's'} logged · {visitCount} vet visit
            {visitCount === 1 ? '' : 's'}
          </ThemedText>
        </ThemedView>
      </ThemedView>

      <ThemedView style={styles.section}>
        <ThemedText type="subtitle">Health profile</ThemedText>
        {!hasHealthDetails(pet) ? (
          <ThemedView style={styles.card}>
            <ThemedText>
              No health details yet. Tap Edit details to add age, allergies, meds, and vet info.
            </ThemedText>
          </ThemedView>
        ) : (
          <ThemedView style={styles.card}>
            <HealthRow
              label="Sex"
              value={
                pet.sex === 'unknown' && pet.isNeutered == null
                  ? undefined
                  : [
                      pet.sex !== 'unknown' ? SEX_LABELS[pet.sex] : null,
                      pet.isNeutered === true
                        ? 'spayed/neutered'
                        : pet.isNeutered === false
                          ? 'intact'
                          : null,
                    ]
                      .filter(Boolean)
                      .join(' · ') || undefined
              }
            />
            <HealthRow
              label="Age"
              value={pet.ageYears != null ? `${pet.ageYears} years` : undefined}
            />
            <HealthRow label="Activity" value={ACTIVITY_LABELS[pet.activityLevel]} />
            <HealthRow label="Allergies" value={pet.allergies} />
            <HealthRow label="Conditions" value={pet.medicalConditions} />
            <HealthRow label="Medications" value={pet.medications} />
            <HealthRow label="Microchip" value={pet.microchipId} />
            <HealthRow label="Vet" value={pet.vetName} />
            <HealthRow label="Vet phone" value={pet.vetPhone} />
            <HealthRow label="Last vet visit" value={formatVisit(pet.lastVetVisit) ?? undefined} />
            <HealthRow label="Notes" value={pet.notes} />
            <HealthRow
              label="Standard serving"
              value={
                hasStandard
                  ? `${pet.defaultServingCups} cups (${pet.defaultMealType ?? 'breakfast'})${
                      standardCals != null ? ` · ${standardCals} kcal` : ''
                    }`
                  : undefined
              }
            />
          </ThemedView>
        )}
      </ThemedView>

      <ThemedView style={styles.section}>
        <ThemedText type="subtitle">Nutrition target</ThemedText>
        <ThemedView style={styles.card}>
          <ThemedText>
            Daily target:{' '}
            <ThemedText type="defaultSemiBold">{pet.dailyCalorieTarget} kcal</ThemedText>
          </ThemedText>
        </ThemedView>
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: 24, paddingBottom: 48 },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  meta: {
    opacity: 0.8,
    textTransform: 'capitalize',
    marginBottom: 16,
  },
  quickFeedBtn: {
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 16,
  },
  quickFeedText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 17,
  },
  quickFeedSub: {
    color: 'rgba(255,255,255,0.9)',
    marginTop: 4,
    fontSize: 14,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    borderWidth: 2,
  },
  actionBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
  section: {
    marginBottom: 20,
  },
  card: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.03)',
    gap: 8,
  },
  snapshotMeta: {
    fontSize: 14,
    opacity: 0.75,
  },
  healthRow: {
    gap: 2,
  },
  healthLabel: {
    fontSize: 13,
    opacity: 0.65,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  healthValue: {
    fontSize: 16,
  },
});
