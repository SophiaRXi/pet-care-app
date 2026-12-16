import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { DayNavigator } from '@/components/DayNavigator';
import { FeedingMonthCalendar } from '@/components/FeedingMonthCalendar';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { TimeWheelPicker } from '@/components/TimeWheelPicker';
import { Dropdown } from '@/components/ui/dropdown';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useCareLogs } from '@/context/CareLogsContext';
import type { PetFormInput } from '@/context/PetContext';
import { useCurrentPet } from '@/hooks/use-current-pet';
import { useColorScheme } from '@/hooks/use-color-scheme';
import {
  dateIsoFromFedAt,
  fedAtForDate,
  hmTo12h,
  isValidTimeHm,
  localDateIso,
  localTimeHm,
  timeHmFromIso,
} from '@/lib/dates';
import {
  FEEDING_RATING_COLORS,
  FEEDING_RATING_LABELS,
  feedingRatingForDay,
} from '@/lib/feeding-rating';
import type { FeedingLog, MealType, Pet, SavedTreat } from '@/types';

const ENTRY_OPTIONS: { value: MealType; label: string }[] = [
  { value: 'standard', label: 'Standard meal' },
  { value: 'treat', label: 'Treat' },
  { value: 'custom', label: 'Custom feeding' },
];

function formatTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString(undefined, {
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
    defaultServingCalories: pet.defaultServingCalories,
    savedTreats: pet.savedTreats ?? [],
    ...overrides,
  };
}

function mealLabel(type: MealType) {
  if (type === 'standard') return 'Standard meal';
  if (type === 'treat') return 'Treat';
  return 'Custom';
}

export default function PetFeedingsScreen() {
  const colorScheme = useColorScheme();
  const tint = Colors[colorScheme ?? 'light'].tint;
  const isDark = (colorScheme ?? 'light') === 'dark';
  const { pet, updatePet, isLoading } = useCurrentPet();
  const {
    feedings,
    addFeeding,
    updateFeeding,
    removeFeeding,
    feedingsForPetOnDate,
    caloriesForPetOnDate,
  } = useCareLogs();

  const [selectedDate, setSelectedDate] = useState(localDateIso());
  const [showCalendar, setShowCalendar] = useState(false);
  const [entryType, setEntryType] = useState<MealType>('custom');
  const [amountCups, setAmountCups] = useState('');
  const [calories, setCalories] = useState('');
  const [foodNote, setFoodNote] = useState('');
  const [notes, setNotes] = useState('');
  const [feedTime, setFeedTime] = useState(localTimeHm());
  const [selectedTreatId, setSelectedTreatId] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [quickBusy, setQuickBusy] = useState(false);
  const [quickDone, setQuickDone] = useState(false);

  const [setupCups, setSetupCups] = useState('');
  const [setupCals, setSetupCals] = useState('');
  const [setupSaving, setSetupSaving] = useState(false);
  const [editingStandard, setEditingStandard] = useState(false);
  const [showTimeWheel, setShowTimeWheel] = useState(false);

  const [newTreatName, setNewTreatName] = useState('');
  const [newTreatCals, setNewTreatCals] = useState('');
  const [treatSaving, setTreatSaving] = useState(false);

  const petId = pet?.id ?? '';
  const savedTreats = pet?.savedTreats ?? [];
  const isToday = selectedDate === localDateIso();

  useEffect(() => {
    if (editingId) return;
    setFeedTime(selectedDate === localDateIso() ? localTimeHm() : '12:00');
  }, [selectedDate, editingId]);

  const dayLogs = useMemo(
    () => (petId ? feedingsForPetOnDate(petId, selectedDate) : []),
    [feedingsForPetOnDate, petId, selectedDate]
  );
  const dayCals = petId ? caloriesForPetOnDate(petId, selectedDate) : 0;
  const target = pet?.dailyCalorieTarget ?? 0;
  const hasStandard = pet?.defaultServingCups != null && pet.defaultServingCups > 0;
  const standardCals =
    pet?.defaultServingCalories ??
    (pet?.defaultServingCups != null ? Math.round(pet.defaultServingCups * 350) : undefined);

  const { caloriesByDate, loggedDates } = useMemo(() => {
    const cals: Record<string, number> = {};
    const logged = new Set<string>();
    for (const f of feedings) {
      if (f.petId !== petId) continue;
      const day = dateIsoFromFedAt(f.fedAt);
      logged.add(day);
      cals[day] = (cals[day] ?? 0) + (f.calories ?? 0);
    }
    return { caloriesByDate: cals, loggedDates: logged };
  }, [feedings, petId]);

  const dayRating = feedingRatingForDay(dayCals, target, loggedDates.has(selectedDate));
  const dayRatingColor =
    dayRating === 'none' ? null : FEEDING_RATING_COLORS[dayRating];

  const treatOptions = [
    { value: '', label: 'Select a saved treat' },
    ...savedTreats.map((t) => ({
      value: t.id,
      label: t.calories != null ? `${t.name} (~${t.calories} kcal)` : t.name,
    })),
  ];

  const selectedTreat = savedTreats.find((t) => t.id === selectedTreatId);

  const inputBg = isDark ? '#252628' : '#f8f9fa';
  const inputBorder = isDark ? '#3d3d3d' : '#ccc';
  const inputColor = isDark ? '#ECEDEE' : '#11181C';
  const placeholderColor = isDark ? '#9BA1A6' : '#687076';
  const fieldStyle = [
    styles.input,
    { backgroundColor: inputBg, color: inputColor, borderColor: inputBorder },
  ];

  const notify = (title: string, message: string) => {
    if (Platform.OS === 'web') {
      window.alert(`${title}\n\n${message}`);
      return;
    }
    Alert.alert(title, message);
  };

  if (isLoading && !pet) {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText>Loading...</ThemedText>
      </ThemedView>
    );
  }

  if (!pet) {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText>Pet not found</ThemedText>
      </ThemedView>
    );
  }

  const resetForm = () => {
    setAmountCups('');
    setCalories('');
    setFoodNote('');
    setNotes('');
    setEditingId(null);
    setFeedTime(selectedDate === localDateIso() ? localTimeHm() : '12:00');
  };

  const startEdit = (log: FeedingLog) => {
    setEditingId(log.id);
    setSelectedDate(dateIsoFromFedAt(log.fedAt));
    setFeedTime(timeHmFromIso(log.fedAt));
    setEntryType(log.mealType);
    setAmountCups(log.amountCups != null ? String(log.amountCups) : '');
    setCalories(log.calories != null ? String(log.calories) : '');
    setFoodNote(log.foodNote ?? '');
    setNotes(log.notes ?? '');
    if (log.mealType === 'treat' && log.treatName) {
      const match = savedTreats.find((t) => t.name === log.treatName);
      setSelectedTreatId(match?.id ?? '');
    }
  };

  const logForSelectedDay = async (
    payload: Omit<Parameters<typeof addFeeding>[0], 'petId' | 'fedAt'>
  ) => {
    if (!isValidTimeHm(feedTime)) {
      notify('Invalid time', 'Use HH:MM for feeding time (e.g. 08:30).');
      throw new Error('invalid-time');
    }
    const fedAt = fedAtForDate(selectedDate, feedTime);
    if (editingId) {
      await updateFeeding(editingId, {
        ...payload,
        petId: pet.id,
        fedAt,
      });
      return;
    }
    await addFeeding({
      ...payload,
      petId: pet.id,
      fedAt,
    });
  };

  const handleQuickFeed = async () => {
    if (!hasStandard) return;
    setQuickBusy(true);
    try {
      await logForSelectedDay({
        mealType: 'standard',
        amountCups: pet.defaultServingCups,
        calories: standardCals,
        foodNote: foodNote.trim() || undefined,
      });
      setQuickDone(true);
      setTimeout(() => setQuickDone(false), 1800);
    } finally {
      setQuickBusy(false);
    }
  };

  const openEditStandard = () => {
    setSetupCups(
      pet.defaultServingCups != null ? String(pet.defaultServingCups) : ''
    );
    setSetupCals(
      pet.defaultServingCalories != null ? String(pet.defaultServingCalories) : ''
    );
    setEditingStandard(true);
  };

  const handleSaveStandard = async () => {
    const cups = setupCups.trim() ? parseFloat(setupCups) : undefined;
    if (!cups || isNaN(cups) || cups <= 0) {
      notify('Missing portion', 'Enter how many cups for the standard meal.');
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
          defaultServingCalories: cals,
        })
      );
      setSetupCups('');
      setSetupCals('');
      setEditingStandard(false);
    } finally {
      setSetupSaving(false);
    }
  };

  const feedTimeLabel = (() => {
    const { hour, minute, period } = hmTo12h(feedTime);
    return `${hour}:${String(minute).padStart(2, '0')} ${period}`;
  })();

  const handleSaveTreat = async () => {
    const name = newTreatName.trim();
    if (!name) {
      notify('Missing name', 'Give this treat a name.');
      return;
    }
    const cals = newTreatCals.trim() ? parseInt(newTreatCals, 10) : undefined;
    if (newTreatCals.trim() && (isNaN(cals!) || cals! < 0)) {
      notify('Invalid calories', 'Enter valid calories or leave blank.');
      return;
    }
    const next: SavedTreat = {
      id: `treat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      calories: cals,
    };
    setTreatSaving(true);
    try {
      await updatePet(
        pet.id,
        petToFormInput(pet, {
          savedTreats: [...savedTreats, next],
        })
      );
      setSelectedTreatId(next.id);
      setEntryType('treat');
      setNewTreatName('');
      setNewTreatCals('');
    } finally {
      setTreatSaving(false);
    }
  };

  const handleLog = async () => {
    if (entryType === 'standard') {
      if (!hasStandard) {
        notify('No standard meal', 'Set a standard meal portion first.');
        return;
      }
      setSaving(true);
      try {
        await logForSelectedDay({
          mealType: 'standard',
          amountCups: pet.defaultServingCups,
          calories: standardCals,
          foodNote: foodNote.trim() || undefined,
          notes: notes.trim() || undefined,
        });
        resetForm();
      } catch {
        /* validation already notified */
      } finally {
        setSaving(false);
      }
      return;
    }

    if (entryType === 'treat') {
      if (!selectedTreat) {
        notify('Pick a treat', 'Select a saved treat or create one below.');
        return;
      }
      setSaving(true);
      try {
        await logForSelectedDay({
          mealType: 'treat',
          treatName: selectedTreat.name,
          calories: selectedTreat.calories,
          foodNote: foodNote.trim() || undefined,
          notes: notes.trim() || undefined,
        });
        resetForm();
      } catch {
        /* validation already notified */
      } finally {
        setSaving(false);
      }
      return;
    }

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
      await logForSelectedDay({
        mealType: 'custom',
        amountCups: cups,
        calories: cals ?? (cups != null ? Math.round(cups * 350) : undefined),
        foodNote: foodNote.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      resetForm();
    } catch {
      /* validation already notified */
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
      <ThemedText style={styles.subtitle}>
        Day-by-day log for {pet.name} — flip back to add missed meals.
      </ThemedText>

      {showCalendar ? (
        <FeedingMonthCalendar
          selectedDate={selectedDate}
          onSelectDate={(d) => {
            setSelectedDate(d);
            setShowCalendar(false);
          }}
          onClose={() => setShowCalendar(false)}
          caloriesByDate={caloriesByDate}
          loggedDates={loggedDates}
          dailyTarget={target}
        />
      ) : (
        <DayNavigator
          selectedDate={selectedDate}
          onChange={setSelectedDate}
          caloriesByDate={caloriesByDate}
          loggedDates={loggedDates}
          dailyTarget={target}
          onOpenCalendar={() => setShowCalendar(true)}
        />
      )}

      <ThemedView style={styles.summaryCard}>
        <View style={styles.summaryTop}>
          <ThemedText type="defaultSemiBold">
            {isToday ? 'Today' : 'This day'}
          </ThemedText>
          {dayRatingColor ? (
            <View style={[styles.ratingPill, { backgroundColor: dayRatingColor }]}>
              <ThemedText
                style={[
                  styles.ratingPillText,
                  {
                    color:
                      dayRating === 'okay' || dayRating === 'over_mild'
                        ? '#111'
                        : '#fff',
                  },
                ]}>
                {FEEDING_RATING_LABELS[dayRating]}
              </ThemedText>
            </View>
          ) : (
            <ThemedText style={styles.summaryMeta}>No log yet</ThemedText>
          )}
        </View>
        <View style={styles.summaryTotalRow}>
          <View style={styles.summaryTotalText}>
            <ThemedText style={styles.summaryBig}>
              {dayCals}
              {target > 0 ? ` / ${target}` : ''} kcal
            </ThemedText>
            <ThemedText style={styles.summaryMeta}>
              {dayLogs.length} feeding{dayLogs.length === 1 ? '' : 's'} logged
              {!isToday ? ' · backdated OK' : ''}
            </ThemedText>
          </View>
          {hasStandard ? (
            <Pressable onPress={openEditStandard} hitSlop={8} style={styles.editStandardLink}>
              <ThemedText type="defaultSemiBold" style={{ color: tint, fontSize: 13 }}>
                Edit standard serving
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
        {hasStandard ? (
          <Pressable
            onPress={() => void handleQuickFeed()}
            disabled={quickBusy}
            style={[
              styles.quickBtn,
              styles.summaryFeedBtn,
              {
                backgroundColor: quickDone ? '#27ae60' : tint,
                opacity: quickBusy ? 0.7 : 1,
              },
            ]}>
            <ThemedText style={styles.quickBtnText}>
              {quickDone
                ? 'Logged!'
                : `Feed standard · ${pet.defaultServingCups} cups`}
            </ThemedText>
            {!quickDone && standardCals != null ? (
              <ThemedText style={styles.quickBtnSub}>
                ~{standardCals} kcal
                {!isToday ? ` · for ${selectedDate}` : ''}
              </ThemedText>
            ) : null}
          </Pressable>
        ) : null}
      </ThemedView>

      {!hasStandard || editingStandard ? (
        <ThemedView style={styles.setupCard}>
          <ThemedText type="subtitle">
            {editingStandard ? 'Edit standard meal' : 'Set standard meal'}
          </ThemedText>
          <ThemedText style={styles.setupHint}>
            One usual portion — tap once later to log it. Saved to this pet so it
            stays after refresh.
          </ThemedText>
          <ThemedText style={styles.label}>Cups</ThemedText>
          <TextInput
            style={fieldStyle}
            placeholder="e.g. 1.5"
            placeholderTextColor={placeholderColor}
            value={setupCups}
            onChangeText={setSetupCups}
            keyboardType="decimal-pad"
          />
          <ThemedText style={styles.label}>Calories (optional)</ThemedText>
          <TextInput
            style={fieldStyle}
            placeholder="Leave blank to estimate"
            placeholderTextColor={placeholderColor}
            value={setupCals}
            onChangeText={setSetupCals}
            keyboardType="number-pad"
          />
          <View style={styles.formActions}>
            {editingStandard ? (
              <Pressable
                onPress={() => {
                  setEditingStandard(false);
                  setSetupCups('');
                  setSetupCals('');
                }}
                style={[styles.secondaryBtn, { borderColor: inputBorder }]}>
                <ThemedText type="defaultSemiBold">Cancel</ThemedText>
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => void handleSaveStandard()}
              disabled={setupSaving}
              style={[
                styles.primaryBtn,
                styles.flexBtn,
                { backgroundColor: tint, opacity: setupSaving ? 0.6 : 1 },
              ]}>
              <ThemedText style={styles.primaryBtnText}>
                {setupSaving
                  ? 'Saving…'
                  : editingStandard
                    ? 'Save changes'
                    : 'Save standard meal'}
              </ThemedText>
            </Pressable>
          </View>
        </ThemedView>
      ) : null}

      <ThemedView style={styles.formCard}>
        <ThemedText type="subtitle" style={styles.formTitle}>
          {editingId
            ? 'Edit feeding'
            : `Log a feeding${!isToday ? ` for ${selectedDate}` : ''}`}
        </ThemedText>

        <ThemedText style={styles.label}>Time</ThemedText>
        <Pressable
          onPress={() => setShowTimeWheel(true)}
          style={[
            styles.timeRow,
            { backgroundColor: inputBg, borderColor: inputBorder },
          ]}>
          <ThemedText type="defaultSemiBold" style={styles.timeValue}>
            {feedTimeLabel}
          </ThemedText>
        </Pressable>
        <ThemedText style={styles.hint}>
          Defaults to now for today. Tap the time to adjust.
        </ThemedText>

        <Modal
          visible={showTimeWheel}
          transparent
          animationType="fade"
          onRequestClose={() => setShowTimeWheel(false)}>
          <Pressable
            style={styles.timeBackdrop}
            onPress={() => setShowTimeWheel(false)}>
            <Pressable
              style={[
                styles.timeSheet,
                {
                  backgroundColor: Colors[colorScheme ?? 'light'].backgroundElevated,
                  borderColor: inputBorder,
                },
              ]}
              onPress={(e) => e.stopPropagation?.()}>
              <ThemedText type="defaultSemiBold" style={styles.timeSheetLabel}>
                {feedTimeLabel}
              </ThemedText>
              <TimeWheelPicker value={feedTime} onChange={setFeedTime} />
              <ThemedText style={[styles.hint, { marginTop: 10, marginBottom: 0 }]}>
                Scroll to set · tap outside to close
              </ThemedText>
            </Pressable>
          </Pressable>
        </Modal>

        <ThemedText style={styles.label}>Type</ThemedText>
        <Dropdown
          options={ENTRY_OPTIONS}
          value={entryType}
          onSelect={(v) => setEntryType(v as MealType)}
          placeholder="Feeding type"
        />

        {entryType === 'standard' && hasStandard ? (
          <ThemedText style={styles.hint}>
            Uses {pet.defaultServingCups} cups
            {standardCals != null ? ` · ~${standardCals} kcal` : ''}
          </ThemedText>
        ) : null}

        {entryType === 'treat' ? (
          <>
            <ThemedText style={styles.label}>Saved treat</ThemedText>
            <Dropdown
              options={treatOptions}
              value={selectedTreatId}
              onSelect={setSelectedTreatId}
              placeholder="Select treat"
            />
            {savedTreats.length === 0 ? (
              <ThemedText style={styles.hint}>No saved treats yet — add one below.</ThemedText>
            ) : null}
          </>
        ) : null}

        {entryType === 'custom' ? (
          <>
            <ThemedText style={styles.label}>Amount (cups, optional)</ThemedText>
            <TextInput
              style={fieldStyle}
              placeholder="e.g. 0.75"
              placeholderTextColor={placeholderColor}
              value={amountCups}
              onChangeText={setAmountCups}
              keyboardType="decimal-pad"
            />
            <ThemedText style={styles.label}>Calories (optional)</ThemedText>
            <TextInput
              style={fieldStyle}
              placeholder="Leave blank to estimate from cups"
              placeholderTextColor={placeholderColor}
              value={calories}
              onChangeText={setCalories}
              keyboardType="number-pad"
            />
          </>
        ) : null}

        <ThemedText style={styles.label}>Food</ThemedText>
        <TextInput
          style={fieldStyle}
          placeholder="Brand, recipe, leftovers…"
          placeholderTextColor={placeholderColor}
          value={foodNote}
          onChangeText={setFoodNote}
        />

        <ThemedText style={styles.label}>Notes (optional)</ThemedText>
        <TextInput
          style={[...fieldStyle, styles.multiline]}
          placeholder="Anything else"
          placeholderTextColor={placeholderColor}
          value={notes}
          onChangeText={setNotes}
          multiline
        />

        <View style={styles.formActions}>
          {editingId ? (
            <Pressable
              onPress={resetForm}
              style={[styles.secondaryBtn, { borderColor: inputBorder }]}>
              <ThemedText type="defaultSemiBold">Cancel</ThemedText>
            </Pressable>
          ) : null}
          <Pressable
            onPress={() => void handleLog()}
            disabled={saving}
            style={[
              styles.primaryBtn,
              styles.flexBtn,
              { backgroundColor: tint, opacity: saving ? 0.6 : 1 },
            ]}>
            <ThemedText style={styles.primaryBtnText}>
              {saving
                ? 'Saving…'
                : editingId
                  ? 'Save changes'
                  : isToday
                    ? 'Log feeding'
                    : 'Add to this day'}
            </ThemedText>
          </Pressable>
        </View>
      </ThemedView>

      <ThemedView style={styles.formCard}>
        <ThemedText type="subtitle" style={styles.formTitle}>
          Save a treat size
        </ThemedText>
        <ThemedText style={styles.setupHint}>
          Custom treat sizes show up in the Treat dropdown above.
        </ThemedText>
        <ThemedText style={styles.label}>Name</ThemedText>
        <TextInput
          style={fieldStyle}
          placeholder="e.g. Dental chew, small biscuit"
          placeholderTextColor={placeholderColor}
          value={newTreatName}
          onChangeText={setNewTreatName}
        />
        <ThemedText style={styles.label}>Calories (optional)</ThemedText>
        <TextInput
          style={fieldStyle}
          placeholder="e.g. 90"
          placeholderTextColor={placeholderColor}
          value={newTreatCals}
          onChangeText={setNewTreatCals}
          keyboardType="number-pad"
        />
        <Pressable
          onPress={() => void handleSaveTreat()}
          disabled={treatSaving}
          style={[styles.primaryBtn, { backgroundColor: tint, opacity: treatSaving ? 0.6 : 1 }]}>
          <ThemedText style={styles.primaryBtnText}>
            {treatSaving ? 'Saving…' : 'Save treat'}
          </ThemedText>
        </Pressable>
        {savedTreats.length > 0 ? (
          <View style={styles.treatList}>
            {savedTreats.map((t) => (
              <ThemedText key={t.id} style={styles.treatChip}>
                {t.name}
                {t.calories != null ? ` · ${t.calories} kcal` : ''}
              </ThemedText>
            ))}
          </View>
        ) : null}
      </ThemedView>

      <ThemedText type="subtitle" style={styles.sectionTitle}>
        {isToday ? "Today's entries" : 'Entries for this day'}
      </ThemedText>
      {dayLogs.length === 0 ? (
        <ThemedView style={styles.emptyCard}>
          <ThemedText>No feedings logged for this day yet.</ThemedText>
        </ThemedView>
      ) : (
        dayLogs.map((log) => (
          <ThemedView key={log.id} style={styles.logCard}>
            <View style={styles.logMain}>
              <ThemedText type="defaultSemiBold">{mealLabel(log.mealType)}</ThemedText>
              <ThemedText style={styles.logMeta}>{formatTime(log.fedAt)}</ThemedText>
              <ThemedText style={styles.logMeta}>
                {[
                  log.treatName,
                  log.amountCups != null ? `${log.amountCups} cups` : null,
                  log.calories != null ? `${log.calories} kcal` : null,
                ]
                  .filter(Boolean)
                  .join(' · ') || 'No amount logged'}
              </ThemedText>
              {log.foodNote ? (
                <ThemedText style={styles.logFood}>Food: {log.foodNote}</ThemedText>
              ) : null}
              {log.notes ? <ThemedText style={styles.logNotes}>{log.notes}</ThemedText> : null}
            </View>
            <View style={styles.logActions}>
              <Pressable onPress={() => startEdit(log)} hitSlop={8}>
                <IconSymbol name="pencil" size={22} color={tint} />
              </Pressable>
              <Pressable onPress={() => confirmRemove(log.id)} hitSlop={8}>
                <IconSymbol name="trash" size={22} color="#c0392b" />
              </Pressable>
            </View>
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
  subtitle: { opacity: 0.75, marginTop: 6, marginBottom: 16 },
  summaryCard: {
    padding: 18,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.04)',
    marginBottom: 16,
    gap: 4,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  ratingPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  ratingPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  summaryTotalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 2,
  },
  summaryTotalText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  summaryBig: { fontSize: 26, fontWeight: '700' },
  summaryMeta: { opacity: 0.7, fontSize: 14 },
  editStandardLink: {
    flexShrink: 0,
    maxWidth: '42%',
  },
  summaryFeedBtn: {
    marginTop: 14,
    marginBottom: 0,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    minHeight: 48,
  },
  timeValue: {
    fontSize: 17,
  },
  timeBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.4)',
    justifyContent: 'center',
    padding: 20,
  },
  timeSheet: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
  },
  timeSheetLabel: {
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 12,
  },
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
  formCard: {
    padding: 18,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.03)',
    marginBottom: 20,
  },
  formTitle: { marginBottom: 8 },
  label: { marginTop: 14, marginBottom: 8, fontWeight: '600' },
  hint: { marginTop: 10, opacity: 0.75, fontSize: 14 },
  input: {
    borderWidth: 2,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    minHeight: 48,
  },
  multiline: { minHeight: 72, textAlignVertical: 'top' },
  formActions: { flexDirection: 'row', gap: 10, marginTop: 20 },
  secondaryBtn: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: {
    marginTop: 20,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  flexBtn: { flex: 1, marginTop: 0 },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  logActions: { flexDirection: 'row', gap: 12, paddingTop: 2 },
  treatList: { marginTop: 14, gap: 6 },
  treatChip: {
    fontSize: 14,
    opacity: 0.85,
  },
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
  logMeta: { fontSize: 14, opacity: 0.75 },
  logFood: { fontSize: 14, marginTop: 4 },
  logNotes: { fontSize: 14, marginTop: 2, opacity: 0.9 },
});
