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

import { DayNavigator } from '@/components/DayNavigator';
import { FeedingMonthCalendar } from '@/components/FeedingMonthCalendar';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Dropdown } from '@/components/ui/dropdown';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useCareLogs } from '@/context/CareLogsContext';
import { useCurrentPet } from '@/hooks/use-current-pet';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { fedAtForDate, localDateIso } from '@/lib/dates';
import {
  FEEDING_RATING_COLORS,
  feedingRatingForDay,
  type FeedingRating,
} from '@/lib/feeding-rating';
import type { ExerciseIntensity, ExerciseType } from '@/types';

/** Soft daily activity goal used for calendar color rings. */
const DAILY_TARGET_MINUTES = 30;

const TYPE_OPTIONS: { value: ExerciseType; label: string }[] = [
  { value: 'walk', label: 'Walk' },
  { value: 'run', label: 'Run' },
  { value: 'play', label: 'Play' },
  { value: 'hike', label: 'Hike' },
  { value: 'swim', label: 'Swim' },
  { value: 'training', label: 'Training' },
  { value: 'other', label: 'Other' },
];

const INTENSITY_OPTIONS: { value: ExerciseIntensity; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'high', label: 'High' },
];

const EXERCISE_LEGEND: { key: FeedingRating; label: string }[] = [
  { key: 'under', label: 'Light' },
  { key: 'okay', label: 'Okay' },
  { key: 'good', label: 'Good' },
  { key: 'over', label: 'Active' },
  { key: 'over_severe', label: 'Intense' },
];

function formatTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function typeLabel(type: ExerciseType) {
  return TYPE_OPTIONS.find((o) => o.value === type)?.label ?? type;
}

function intensityLabel(intensity: ExerciseIntensity) {
  return INTENSITY_OPTIONS.find((o) => o.value === intensity)?.label ?? intensity;
}

function notify(title: string, message: string) {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}

export default function PetExerciseScreen() {
  const colorScheme = useColorScheme();
  const tint = Colors[colorScheme ?? 'light'].tint;
  const isDark = (colorScheme ?? 'light') === 'dark';
  const { pet, isLoading } = useCurrentPet();
  const {
    exercises,
    addExercise,
    removeExercise,
    exercisesForPetOnDate,
    minutesForPetOnDate,
  } = useCareLogs();

  const [selectedDate, setSelectedDate] = useState(localDateIso());
  const [showCalendar, setShowCalendar] = useState(false);
  const [exerciseType, setExerciseType] = useState<ExerciseType>('walk');
  const [duration, setDuration] = useState('30');
  const [intensity, setIntensity] = useState<ExerciseIntensity>('moderate');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const petId = pet?.id ?? '';
  const isToday = selectedDate === localDateIso();

  const dayLogs = useMemo(
    () => (petId ? exercisesForPetOnDate(petId, selectedDate) : []),
    [exercisesForPetOnDate, petId, selectedDate]
  );
  const dayMinutes = petId ? minutesForPetOnDate(petId, selectedDate) : 0;
  const dayRating = feedingRatingForDay(dayMinutes, DAILY_TARGET_MINUTES, dayLogs.length > 0);

  const { minutesByDate, loggedDates } = useMemo(() => {
    const map: Record<string, number> = {};
    const dates = new Set<string>();
    for (const log of exercises) {
      if (log.petId !== petId) continue;
      const day = localDateIso(new Date(log.exercisedAt));
      dates.add(day);
      map[day] = (map[day] ?? 0) + (log.durationMinutes ?? 0);
    }
    return { minutesByDate: map, loggedDates: dates };
  }, [exercises, petId]);

  const inputBg = isDark ? '#252628' : '#f8f9fa';
  const inputBorder = isDark ? '#3d3d3d' : '#ccc';
  const inputColor = isDark ? '#ECEDEE' : '#11181C';
  const placeholderColor = isDark ? '#9BA1A6' : '#687076';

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

  const confirmRemove = (id: string) => {
    const message = 'Remove this exercise entry?';
    const doRemove = () => void removeExercise(id);
    if (Platform.OS === 'web') {
      if (window.confirm(message)) doRemove();
      return;
    }
    Alert.alert('Delete entry', message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: doRemove },
    ]);
  };

  const onSave = async () => {
    const mins = parseInt(duration.trim(), 10);
    if (!duration.trim() || Number.isNaN(mins) || mins <= 0) {
      notify('Missing duration', 'Enter how many minutes the exercise lasted.');
      return;
    }
    setSaving(true);
    try {
      await addExercise({
        petId: pet.id,
        exercisedAt: fedAtForDate(selectedDate),
        exerciseType,
        durationMinutes: mins,
        intensity,
        notes: notes.trim() || undefined,
      });
      setNotes('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <ThemedText type="title">Exercise</ThemedText>
      <ThemedText style={styles.sub}>
        Log walks, play, and training for {pet.name}. Rings use a {DAILY_TARGET_MINUTES}-minute daily
        guide.
      </ThemedText>

      {showCalendar ? (
        <FeedingMonthCalendar
          selectedDate={selectedDate}
          onSelectDate={(d) => {
            setSelectedDate(d);
            setShowCalendar(false);
          }}
          onClose={() => setShowCalendar(false)}
          caloriesByDate={minutesByDate}
          loggedDates={loggedDates}
          dailyTarget={DAILY_TARGET_MINUTES}
          valueUnit="min"
          legendItems={EXERCISE_LEGEND}
          legendNote={`Circle color vs ${DAILY_TARGET_MINUTES} min/day. Purple darkens as activity goes further over.`}
        />
      ) : (
        <DayNavigator
          selectedDate={selectedDate}
          onChange={setSelectedDate}
          caloriesByDate={minutesByDate}
          loggedDates={loggedDates}
          dailyTarget={DAILY_TARGET_MINUTES}
          onOpenCalendar={() => setShowCalendar(true)}
        />
      )}

      <View
        style={[
          styles.summaryPill,
          {
            borderColor:
              dayRating === 'none' ? (isDark ? '#3d3d3d' : '#ddd') : FEEDING_RATING_COLORS[dayRating],
            backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
          },
        ]}>
        <ThemedText type="defaultSemiBold">
          {isToday ? 'Today' : selectedDate}: {dayMinutes} min
        </ThemedText>
        <ThemedText style={styles.summaryMeta}>
          {dayLogs.length} session{dayLogs.length === 1 ? '' : 's'} · guide {DAILY_TARGET_MINUTES}{' '}
          min
        </ThemedText>
      </View>

      <ThemedView style={styles.section}>
        <ThemedText type="subtitle">Log exercise</ThemedText>
        <ThemedText style={styles.label}>Type</ThemedText>
        <Dropdown
          options={TYPE_OPTIONS}
          value={exerciseType}
          onSelect={(v) => setExerciseType(v as ExerciseType)}
          placeholder="Exercise type"
        />
        <ThemedText style={styles.label}>Length (minutes)</ThemedText>
        <TextInput
          style={[
            styles.input,
            { backgroundColor: inputBg, color: inputColor, borderColor: inputBorder },
          ]}
          value={duration}
          onChangeText={setDuration}
          keyboardType="number-pad"
          placeholder="e.g. 30"
          placeholderTextColor={placeholderColor}
        />
        <ThemedText style={styles.label}>Intensity</ThemedText>
        <Dropdown
          options={INTENSITY_OPTIONS}
          value={intensity}
          onSelect={(v) => setIntensity(v as ExerciseIntensity)}
          placeholder="Intensity"
        />
        <ThemedText style={styles.label}>Notes (optional)</ThemedText>
        <TextInput
          style={[
            styles.input,
            styles.notes,
            { backgroundColor: inputBg, color: inputColor, borderColor: inputBorder },
          ]}
          value={notes}
          onChangeText={setNotes}
          placeholder="Park loop, fetch in yard…"
          placeholderTextColor={placeholderColor}
          multiline
        />
        <Pressable
          onPress={() => void onSave()}
          disabled={saving}
          style={[styles.saveBtn, { backgroundColor: tint, opacity: saving ? 0.7 : 1 }]}>
          <ThemedText style={styles.saveText}>
            {saving ? 'Saving…' : isToday ? 'Log exercise' : `Log for ${selectedDate}`}
          </ThemedText>
        </Pressable>
      </ThemedView>

      <ThemedView style={styles.section}>
        <ThemedText type="subtitle">
          {isToday ? "Today's sessions" : `Sessions on ${selectedDate}`}
        </ThemedText>
        {dayLogs.length === 0 ? (
          <ThemedView style={styles.emptyCard}>
            <ThemedText>No exercise logged for this day yet.</ThemedText>
          </ThemedView>
        ) : (
          dayLogs.map((log) => (
            <ThemedView key={log.id} style={styles.logCard}>
              <View style={styles.logHeader}>
                <View style={{ flex: 1 }}>
                  <ThemedText type="defaultSemiBold">
                    {typeLabel(log.exerciseType)} · {log.durationMinutes} min
                  </ThemedText>
                  <ThemedText style={styles.logMeta}>
                    {intensityLabel(log.intensity)} intensity · {formatTime(log.exercisedAt)}
                  </ThemedText>
                  {log.notes ? <ThemedText style={styles.logNotes}>{log.notes}</ThemedText> : null}
                </View>
                <Pressable onPress={() => confirmRemove(log.id)} hitSlop={8}>
                  <IconSymbol name="trash" size={22} color="#c0392b" />
                </Pressable>
              </View>
            </ThemedView>
          ))
        )}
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
  sub: {
    opacity: 0.8,
    marginBottom: 16,
  },
  summaryPill: {
    borderWidth: 2,
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
    gap: 4,
  },
  summaryMeta: {
    fontSize: 13,
    opacity: 0.75,
  },
  section: {
    marginBottom: 24,
    gap: 10,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    opacity: 0.85,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  notes: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  saveBtn: {
    marginTop: 8,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  emptyCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.03)',
  },
  logCard: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.03)',
    marginBottom: 8,
  },
  logHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  logMeta: {
    fontSize: 13,
    opacity: 0.75,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  logNotes: {
    marginTop: 6,
    fontSize: 14,
    opacity: 0.85,
  },
});
