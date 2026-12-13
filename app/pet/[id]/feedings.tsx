import { Href, router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Dropdown } from '@/components/ui/dropdown';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useCareLogs } from '@/context/CareLogsContext';
import type { PetFormInput } from '@/context/PetContext';
import { useCurrentPet } from '@/hooks/use-current-pet';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { MealType, Pet } from '@/types';
import { MEAL_TYPES } from '@/types';

const MEAL_OPTIONS = MEAL_TYPES.map((m) => ({
  value: m,
  label: m.charAt(0).toUpperCase() + m.slice(1),
}));

function formatTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function petToFormInput(pet: Pet, overrides: Partial<PetFormInput> = {}): PetFormInput {
  return {
    name: pet.name,
    species: pet.species,
    breed: pet.breed,
    weight: pet.weight,
    weightUnit: pet.weightUnit,
    ageYears: pet.ageYears,
    sex: pet.sex,
    isNeutered: pet.isNeutered,
    activityLevel: pet.activityLevel,
    allergies: pet.allergies,
    medicalConditions: pet.medicalConditions,
    medications: pet.medications,
    microchipId: pet.microchipId,
    vetName: pet.vetName,
    vetPhone: pet.vetPhone,
    lastVetVisit: pet.lastVetVisit,
    notes: pet.notes,
    defaultServingCups: pet.defaultServingCups,
    defaultMealType: pet.defaultMealType,
    defaultServingCalories: pet.defaultServingCalories,
    ...overrides,
  };
}

export default function PetFeedingsScreen() {
  const colorScheme = useColorScheme();
  const tint = Colors[colorScheme ?? 'light'].tint;
  const isDark = (colorScheme ?? 'light') === 'dark';
  const { pet, updatePet } = useCurrentPet();
  const { feedings, addFeeding, removeFeeding, todayCaloriesForPet } = useCareLogs();

  const [mealType, setMealType] = useState<MealType>('breakfast');
  const [amountCups, setAmountCups] = useState('');
  const [calories, setCalories] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [quickBusy, setQuickBusy] = useState(false);
  const [quickDone, setQuickDone] = useState(false);
  const [setupCups, setSetupCups] = useState('');
  const [setupMeal, setSetupMeal] = useState<MealType>('breakfast');
  const [setupCals, setSetupCals] = useState('');
  const [setupSaving, setSetupSaving] = useState(false);

  const petId = pet?.id ?? '';
  const today = new Date().toISOString().split('T')[0];
  const todayLogs = useMemo(
    () =>
      feedings
        .filter((f) => f.petId === petId && f.fedAt.startsWith(today))
        .sort((a, b) => b.fedAt.localeCompare(a.fedAt)),
    [feedings, petId, today]
  );
  const recentLogs = useMemo(
    () => feedings.filter((f) => f.petId === petId).slice(0, 20),
    [feedings, petId]
  );

  const todayCals = petId ? todayCaloriesForPet(petId) : 0;
  const target = pet?.dailyCalorieTarget ?? 0;
  const hasStandard = pet?.defaultServingCups != null && pet.defaultServingCups > 0;
  const standardCals =
    pet?.defaultServingCalories ??
    (pet?.defaultServingCups != null ? Math.round(pet.defaultServingCups * 350) : undefined);

  const inputBg = isDark ? '#252628' : '#f8f9fa';
  const inputBorder = isDark ? '#3d3d3d' : '#ccc';
  const inputColor = isDark ? '#ECEDEE' : '#11181C';
  const placeholderColor = isDark ? '#9BA1A6' : '#687076';

  const notify = (title: string, message: string) => {
    if (Platform.OS === 'web') {
      window.alert(`${title}\n\n${message}`);
      return;
    }
    Alert.alert(title, message);
  };

  if (!pet) {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText>Pet not found</ThemedText>
      </ThemedView>
    );
  }

  const handleQuickFeed = async () => {
    if (!hasStandard) return;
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

  const handleSaveStandard = async () => {
    const cups = setupCups.trim() ? parseFloat(setupCups) : undefined;
    if (!cups || isNaN(cups) || cups <= 0) {
      notify('Missing serving', 'Enter how many cups you usually give.');
      return;
    }
    const cals = setupCals.trim() ? parseInt(setupCals, 10) : undefined;
    if (setupCals.trim() && (isNaN(cals!) || cals! < 0)) {
      notify('Invalid calories', 'Enter valid calories or leave blank.');
      return;
    }
    setSetupSaving(true);
    try {
      await updatePet(
        pet.id,
        petToFormInput(pet, {
          defaultServingCups: cups,
          defaultMealType: setupMeal,
          defaultServingCalories: cals,
        })
      );
      setSetupCups('');
      setSetupCals('');
    } finally {
      setSetupSaving(false);
    }
  };

  const handleLog = async () => {
    const cups = amountCups.trim() ? parseFloat(amountCups) : undefined;
    if (amountCups.trim() && (isNaN(cups!) || cups! <= 0)) {
      notify('Invalid amount', 'Enter a valid cup amount or leave it blank.');
      return;
    }
    const cals = calories.trim() ? parseInt(calories, 10) : undefined;
    if (calories.trim() && (isNaN(cals!) || cals! < 0)) {
      notify('Invalid calories', 'Enter a valid calorie amount or leave it blank.');
      return;
    }

    setSaving(true);
    try {
      await addFeeding({
        petId: pet.id,
        mealType,
        amountCups: cups,
        calories: cals,
        notes: notes.trim() || undefined,
      });
      setAmountCups('');
      setCalories('');
      setNotes('');
    } finally {
      setSaving(false);
    }
  };

  const confirmRemove = (id: string) => {
    const message = 'Remove this feeding entry?';
    const run = () => void removeFeeding(id);
    if (Platform.OS === 'web') {
      if (window.confirm(message)) run();
      return;
    }
    Alert.alert('Remove feeding', message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: run },
    ]);
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled">
      <ThemedText type="title">Feedings</ThemedText>
      <ThemedText style={styles.subtitle}>Logging for {pet.name}</ThemedText>

      <ThemedView style={styles.summaryCard}>
        <ThemedText type="defaultSemiBold">Today</ThemedText>
        <ThemedText style={styles.summaryBig}>
          {todayCals}
          {target > 0 ? ` / ${target}` : ''} kcal
        </ThemedText>
        <ThemedText style={styles.summaryMeta}>
          {todayLogs.length} feeding{todayLogs.length === 1 ? '' : 's'} logged
        </ThemedText>
      </ThemedView>

      {hasStandard ? (
        <Pressable
          onPress={() => void handleQuickFeed()}
          disabled={quickBusy}
          style={[
            styles.quickBtn,
            {
              backgroundColor: quickDone ? '#27ae60' : tint,
              opacity: quickBusy ? 0.7 : 1,
            },
          ]}>
          <ThemedText style={styles.quickBtnText}>
            {quickDone
              ? 'Logged!'
              : `Quick feed · ${pet.defaultServingCups} cups`}
          </ThemedText>
          {!quickDone ? (
            <ThemedText style={styles.quickBtnSub}>
              {(pet.defaultMealType ?? 'breakfast').replace(/^./, (c) => c.toUpperCase())}
              {standardCals != null ? ` · ~${standardCals} kcal` : ''}
            </ThemedText>
          ) : null}
        </Pressable>
      ) : (
        <ThemedView style={styles.setupCard}>
          <ThemedText type="subtitle">Set a standard serving</ThemedText>
          <ThemedText style={styles.setupHint}>
            Save the usual meal so you can log it with one tap.
          </ThemedText>
          <ThemedText style={styles.label}>Meal</ThemedText>
          <Dropdown
            options={MEAL_OPTIONS}
            value={setupMeal}
            onSelect={(v) => setSetupMeal(v as MealType)}
            placeholder="Meal type"
          />
          <ThemedText style={styles.label}>Cups</ThemedText>
          <TextInput
            style={[
              styles.input,
              { backgroundColor: inputBg, color: inputColor, borderColor: inputBorder },
            ]}
            placeholder="e.g. 1.5"
            placeholderTextColor={placeholderColor}
            value={setupCups}
            onChangeText={setSetupCups}
            keyboardType="decimal-pad"
          />
          <ThemedText style={styles.label}>Calories (optional)</ThemedText>
          <TextInput
            style={[
              styles.input,
              { backgroundColor: inputBg, color: inputColor, borderColor: inputBorder },
            ]}
            placeholder="Leave blank to estimate"
            placeholderTextColor={placeholderColor}
            value={setupCals}
            onChangeText={setSetupCals}
            keyboardType="number-pad"
          />
          <Pressable
            onPress={() => void handleSaveStandard()}
            disabled={setupSaving}
            style={[styles.primaryBtn, { backgroundColor: tint, opacity: setupSaving ? 0.6 : 1 }]}>
            <ThemedText style={styles.primaryBtnText}>
              {setupSaving ? 'Saving…' : 'Save standard serving'}
            </ThemedText>
          </Pressable>
          <Pressable onPress={() => router.push(`/edit-pet/${pet.id}` as Href)}>
            <ThemedText style={[styles.link, { color: tint }]}>Or edit full pet details</ThemedText>
          </Pressable>
        </ThemedView>
      )}

      <ThemedView style={styles.formCard}>
        <ThemedText type="subtitle" style={styles.formTitle}>
          Custom entry
        </ThemedText>

        <ThemedText style={styles.label}>Meal</ThemedText>
        <Dropdown
          options={MEAL_OPTIONS}
          value={mealType}
          onSelect={(v) => setMealType(v as MealType)}
          placeholder="Meal type"
        />

        <ThemedText style={styles.label}>Amount (cups, optional)</ThemedText>
        <TextInput
          style={[
            styles.input,
            { backgroundColor: inputBg, color: inputColor, borderColor: inputBorder },
          ]}
          placeholder="e.g. 1.5"
          placeholderTextColor={placeholderColor}
          value={amountCups}
          onChangeText={setAmountCups}
          keyboardType="decimal-pad"
        />

        <ThemedText style={styles.label}>Calories (optional)</ThemedText>
        <TextInput
          style={[
            styles.input,
            { backgroundColor: inputBg, color: inputColor, borderColor: inputBorder },
          ]}
          placeholder="Leave blank to estimate from cups"
          placeholderTextColor={placeholderColor}
          value={calories}
          onChangeText={setCalories}
          keyboardType="number-pad"
        />

        <ThemedText style={styles.label}>Notes (optional)</ThemedText>
        <TextInput
          style={[
            styles.input,
            styles.multiline,
            { backgroundColor: inputBg, color: inputColor, borderColor: inputBorder },
          ]}
          placeholder="Brand, leftovers, etc."
          placeholderTextColor={placeholderColor}
          value={notes}
          onChangeText={setNotes}
          multiline
        />

        <Pressable
          onPress={() => void handleLog()}
          disabled={saving}
          style={[styles.primaryBtn, { backgroundColor: tint, opacity: saving ? 0.6 : 1 }]}>
          <ThemedText style={styles.primaryBtnText}>
            {saving ? 'Saving…' : 'Log feeding now'}
          </ThemedText>
        </Pressable>
      </ThemedView>

      <ThemedText type="subtitle" style={styles.sectionTitle}>
        Recent
      </ThemedText>
      {recentLogs.length === 0 ? (
        <ThemedView style={styles.emptyCard}>
          <ThemedText>No feedings logged yet.</ThemedText>
        </ThemedView>
      ) : (
        recentLogs.map((log) => (
          <ThemedView key={log.id} style={styles.logCard}>
            <View style={styles.logMain}>
              <ThemedText type="defaultSemiBold" style={styles.mealLabel}>
                {log.mealType}
              </ThemedText>
              <ThemedText style={styles.logMeta}>{formatTime(log.fedAt)}</ThemedText>
              <ThemedText style={styles.logMeta}>
                {[
                  log.amountCups != null ? `${log.amountCups} cups` : null,
                  log.calories != null ? `${log.calories} kcal` : null,
                ]
                  .filter(Boolean)
                  .join(' · ') || 'No amount logged'}
              </ThemedText>
              {log.notes ? <ThemedText style={styles.logNotes}>{log.notes}</ThemedText> : null}
            </View>
            <Pressable onPress={() => confirmRemove(log.id)} hitSlop={8}>
              <IconSymbol name="trash" size={22} color="#c0392b" />
            </Pressable>
          </ThemedView>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: 24, paddingBottom: 48 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  subtitle: { opacity: 0.75, marginTop: 6, marginBottom: 20 },
  summaryCard: {
    padding: 18,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.04)',
    marginBottom: 16,
    gap: 4,
  },
  summaryBig: { fontSize: 26, fontWeight: '700', marginTop: 4 },
  summaryMeta: { opacity: 0.7, fontSize: 14 },
  quickBtn: {
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 20,
  },
  quickBtnText: { color: '#fff', fontWeight: '800', fontSize: 18 },
  quickBtnSub: { color: 'rgba(255,255,255,0.9)', marginTop: 4, fontSize: 14 },
  setupCard: {
    padding: 18,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.03)',
    marginBottom: 20,
  },
  setupHint: { opacity: 0.75, marginBottom: 8, marginTop: 4 },
  link: { textAlign: 'center', marginTop: 10, fontWeight: '600' },
  formCard: {
    padding: 18,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.03)',
    marginBottom: 28,
  },
  formTitle: { marginBottom: 8 },
  label: { marginTop: 14, marginBottom: 8, fontWeight: '600' },
  input: {
    borderWidth: 2,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    minHeight: 48,
  },
  multiline: { minHeight: 72, textAlignVertical: 'top' },
  primaryBtn: {
    marginTop: 20,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  sectionTitle: { marginBottom: 12 },
  emptyCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.03)',
  },
  logCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.03)',
    marginBottom: 10,
  },
  logMain: { flex: 1, gap: 2 },
  mealLabel: { textTransform: 'capitalize' },
  logMeta: { fontSize: 14, opacity: 0.75 },
  logNotes: { fontSize: 14, marginTop: 4, opacity: 0.9 },
});
