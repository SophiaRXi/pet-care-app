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
import { useCurrentPet } from '@/hooks/use-current-pet';
import { useColorScheme } from '@/hooks/use-color-scheme';
import {
  fedAtForDate,
  hmTo12h,
  isValidTimeHm,
  localDateIso,
  localTimeHm,
} from '@/lib/dates';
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

type TimerPhase = 'idle' | 'running' | 'stopped';

function formatClock(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatElapsed(ms: number) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function minutesFromElapsed(ms: number) {
  return Math.max(1, Math.round(ms / 60000));
}

function typeLabel(type: ExerciseType, customType?: string) {
  if (type === 'other' && customType?.trim()) return customType.trim();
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

function timeLabel(hm: string) {
  const { hour, minute, period } = hmTo12h(hm);
  return `${hour}:${String(minute).padStart(2, '0')} ${period}`;
}

export default function PetExerciseScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const tint = colors.tint;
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

  const [timerType, setTimerType] = useState<ExerciseType>('walk');
  const [timerCustomType, setTimerCustomType] = useState('');
  const [timerPhase, setTimerPhase] = useState<TimerPhase>('idle');
  const [timerStartedAt, setTimerStartedAt] = useState<number | null>(null);
  const [timerElapsedMs, setTimerElapsedMs] = useState(0);
  const [timerIntensity, setTimerIntensity] = useState<ExerciseIntensity>('moderate');
  const [timerNotes, setTimerNotes] = useState('');
  const [timerTime, setTimerTime] = useState(localTimeHm());
  const [showTimerTimeWheel, setShowTimerTimeWheel] = useState(false);
  const [timerSaving, setTimerSaving] = useState(false);

  const [exerciseType, setExerciseType] = useState<ExerciseType>('walk');
  const [customType, setCustomType] = useState('');
  const [duration, setDuration] = useState('30');
  const [exerciseTime, setExerciseTime] = useState(localTimeHm());
  const [showTimeWheel, setShowTimeWheel] = useState(false);
  const [intensity, setIntensity] = useState<ExerciseIntensity>('moderate');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const petId = pet?.id ?? '';
  const isToday = selectedDate === localDateIso();

  useEffect(() => {
    if (timerPhase !== 'running' || timerStartedAt == null) return;
    const tick = () => setTimerElapsedMs(Date.now() - timerStartedAt);
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [timerPhase, timerStartedAt]);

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
  const fieldStyle = [
    styles.input,
    { backgroundColor: inputBg, color: inputColor, borderColor: inputBorder },
  ];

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

  const startTimer = () => {
    if (timerType === 'other' && !timerCustomType.trim()) {
      notify('Describe activity', 'Say what “Other” means before starting the timer.');
      return;
    }
    const now = Date.now();
    setSelectedDate(localDateIso());
    setTimerTime(localTimeHm());
    setTimerStartedAt(now);
    setTimerElapsedMs(0);
    setTimerIntensity('moderate');
    setTimerNotes('');
    setTimerPhase('running');
  };

  const stopTimer = () => {
    if (timerStartedAt == null) return;
    const elapsed = Date.now() - timerStartedAt;
    setTimerElapsedMs(elapsed);
    setTimerPhase('stopped');
  };

  const discardTimer = () => {
    setTimerPhase('idle');
    setTimerStartedAt(null);
    setTimerElapsedMs(0);
    setTimerNotes('');
    setShowTimerTimeWheel(false);
  };

  const saveTimedSession = async () => {
    if (timerType === 'other' && !timerCustomType.trim()) {
      notify('Describe activity', 'Say what “Other” means for this session.');
      return;
    }
    if (!isValidTimeHm(timerTime)) {
      notify('Invalid time', 'Pick a valid time for this session.');
      return;
    }
    const mins = minutesFromElapsed(timerElapsedMs);
    setTimerSaving(true);
    try {
      await addExercise({
        petId: pet.id,
        exercisedAt: fedAtForDate(localDateIso(), timerTime),
        exerciseType: timerType,
        customType: timerCustomType,
        durationMinutes: mins,
        intensity: timerIntensity,
        notes: timerNotes.trim() || undefined,
      });
      discardTimer();
    } finally {
      setTimerSaving(false);
    }
  };

  const onSaveManual = async () => {
    const mins = parseInt(duration.trim(), 10);
    if (!duration.trim() || Number.isNaN(mins) || mins <= 0) {
      notify('Missing duration', 'Enter how many minutes the exercise lasted.');
      return;
    }
    if (exerciseType === 'other' && !customType.trim()) {
      notify('Describe activity', 'Say what “Other” means for this session.');
      return;
    }
    if (!isValidTimeHm(exerciseTime)) {
      notify('Invalid time', 'Pick a valid time for this session.');
      return;
    }
    setSaving(true);
    try {
      await addExercise({
        petId: pet.id,
        exercisedAt: fedAtForDate(selectedDate, exerciseTime),
        exerciseType,
        customType,
        durationMinutes: mins,
        intensity,
        notes: notes.trim() || undefined,
      });
      setNotes('');
      setCustomType('');
      setExerciseTime(localTimeHm());
    } finally {
      setSaving(false);
    }
  };

  const timedMinutes = minutesFromElapsed(timerElapsedMs);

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
        {timerPhase === 'stopped' ? (
          <ThemedText type="subtitle">Finish timed session</ThemedText>
        ) : (
          <ThemedText type="subtitle">Timed session</ThemedText>
        )}

        {timerPhase === 'idle' ? (
          <>
            <ThemedText style={styles.hint}>
              Pick a type, tap Start, then add details when you stop.
            </ThemedText>
            <ThemedText style={styles.label}>Type</ThemedText>
            <Dropdown
              options={TYPE_OPTIONS}
              value={timerType}
              onSelect={(v) => setTimerType(v as ExerciseType)}
              placeholder="Exercise type"
            />
            {timerType === 'other' ? (
              <>
                <ThemedText style={styles.label}>What kind of exercise?</ThemedText>
                <TextInput
                  style={fieldStyle}
                  value={timerCustomType}
                  onChangeText={setTimerCustomType}
                  placeholder="e.g. Agility, bikejoring…"
                  placeholderTextColor={placeholderColor}
                />
              </>
            ) : null}
            <Pressable
              onPress={startTimer}
              style={[styles.saveBtn, { backgroundColor: tint }]}>
              <ThemedText style={styles.saveText}>Start</ThemedText>
            </Pressable>
          </>
        ) : null}

        {timerPhase === 'running' ? (
          <View style={styles.timerRunning}>
            <ThemedText style={styles.timerTypeLabel}>
              {typeLabel(timerType, timerCustomType)}
            </ThemedText>
            <ThemedText style={styles.timerClock}>{formatElapsed(timerElapsedMs)}</ThemedText>
            <ThemedText style={styles.hint}>Timing in progress</ThemedText>
            <Pressable
              onPress={stopTimer}
              style={[styles.stopBtn, { backgroundColor: '#c0392b' }]}>
              <ThemedText style={styles.stopBtnText}>Stop</ThemedText>
            </Pressable>
          </View>
        ) : null}

        {timerPhase === 'stopped' ? (
          <View
            style={[
              styles.sessionBanner,
              {
                backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
                borderColor: tint,
              },
            ]}>
            <ThemedText style={[styles.sessionBannerEyebrow, { color: tint }]}>
              Just timed
            </ThemedText>
            <ThemedText type="defaultSemiBold" style={styles.sessionBannerTitle}>
              {typeLabel(timerType, timerCustomType)}
            </ThemedText>
            <ThemedText style={styles.sessionBannerMeta}>
              {timedMinutes} min logged from {formatElapsed(timerElapsedMs)} on the clock
            </ThemedText>
            <ThemedText style={styles.hint}>
              Fill these in for this session, then save.
            </ThemedText>

            <View style={styles.sessionFields}>
              {timerType === 'other' ? (
                <>
                  <ThemedText style={styles.label}>What kind of exercise?</ThemedText>
                  <TextInput
                    style={fieldStyle}
                    value={timerCustomType}
                    onChangeText={setTimerCustomType}
                    placeholder="e.g. Agility, bikejoring…"
                    placeholderTextColor={placeholderColor}
                  />
                </>
              ) : null}

              <ThemedText style={styles.label}>Time of day</ThemedText>
              <Pressable
                onPress={() => setShowTimerTimeWheel(true)}
                style={[
                  styles.timeRow,
                  { backgroundColor: inputBg, borderColor: inputBorder },
                ]}>
                <ThemedText type="defaultSemiBold" style={styles.timeValue}>
                  {timeLabel(timerTime)}
                </ThemedText>
              </Pressable>

              <ThemedText style={styles.label}>Intensity</ThemedText>
              <Dropdown
                options={INTENSITY_OPTIONS}
                value={timerIntensity}
                onSelect={(v) => setTimerIntensity(v as ExerciseIntensity)}
                placeholder="Intensity"
              />

              <ThemedText style={styles.label}>Notes (optional)</ThemedText>
              <TextInput
                style={[...fieldStyle, styles.notes]}
                value={timerNotes}
                onChangeText={setTimerNotes}
                placeholder="Park loop, fetch in yard…"
                placeholderTextColor={placeholderColor}
                multiline
              />

              <View style={styles.rowActions}>
                <Pressable
                  onPress={discardTimer}
                  style={[styles.secondaryBtn, { borderColor: inputBorder }]}>
                  <ThemedText type="defaultSemiBold">Discard</ThemedText>
                </Pressable>
                <Pressable
                  onPress={() => void saveTimedSession()}
                  disabled={timerSaving}
                  style={[
                    styles.saveBtn,
                    styles.flexBtn,
                    { backgroundColor: tint, opacity: timerSaving ? 0.7 : 1, marginTop: 0 },
                  ]}>
                  <ThemedText style={styles.saveText}>
                    {timerSaving ? 'Saving…' : 'Save this session'}
                  </ThemedText>
                </Pressable>
              </View>
            </View>
          </View>
        ) : null}
      </ThemedView>

      {timerPhase === 'idle' ? (
        <ThemedView style={styles.section}>
          <ThemedText type="subtitle">Log manually</ThemedText>
          <ThemedText style={styles.label}>Type</ThemedText>
          <Dropdown
            options={TYPE_OPTIONS}
            value={exerciseType}
            onSelect={(v) => setExerciseType(v as ExerciseType)}
            placeholder="Exercise type"
          />
          {exerciseType === 'other' ? (
            <>
              <ThemedText style={styles.label}>What kind of exercise?</ThemedText>
              <TextInput
                style={fieldStyle}
                value={customType}
                onChangeText={setCustomType}
                placeholder="e.g. Agility, bikejoring…"
                placeholderTextColor={placeholderColor}
              />
            </>
          ) : null}
          <ThemedText style={styles.label}>Length (minutes)</ThemedText>
          <TextInput
            style={fieldStyle}
            value={duration}
            onChangeText={setDuration}
            keyboardType="number-pad"
            placeholder="e.g. 30"
            placeholderTextColor={placeholderColor}
          />
          <ThemedText style={styles.label}>Time</ThemedText>
          <Pressable
            onPress={() => setShowTimeWheel(true)}
            style={[
              styles.timeRow,
              { backgroundColor: inputBg, borderColor: inputBorder },
            ]}>
            <ThemedText type="defaultSemiBold" style={styles.timeValue}>
              {timeLabel(exerciseTime)}
            </ThemedText>
          </Pressable>
          <ThemedText style={styles.hint}>
            Defaults to now. Tap the time to adjust.
          </ThemedText>
          <ThemedText style={styles.label}>Intensity</ThemedText>
          <Dropdown
            options={INTENSITY_OPTIONS}
            value={intensity}
            onSelect={(v) => setIntensity(v as ExerciseIntensity)}
            placeholder="Intensity"
          />
          <ThemedText style={styles.label}>Notes (optional)</ThemedText>
          <TextInput
            style={[...fieldStyle, styles.notes]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Park loop, fetch in yard…"
            placeholderTextColor={placeholderColor}
            multiline
          />
          <Pressable
            onPress={() => void onSaveManual()}
            disabled={saving}
            style={[styles.saveBtn, { backgroundColor: tint, opacity: saving ? 0.7 : 1 }]}>
            <ThemedText style={styles.saveText}>
              {saving ? 'Saving…' : isToday ? 'Log exercise' : `Log for ${selectedDate}`}
            </ThemedText>
          </Pressable>
        </ThemedView>
      ) : null}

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
                    {typeLabel(log.exerciseType, log.customType)} · {log.durationMinutes} min
                  </ThemedText>
                  <ThemedText style={styles.logMeta}>
                    {intensityLabel(log.intensity)} intensity · {formatClock(log.exercisedAt)}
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

      <Modal
        visible={showTimeWheel}
        transparent
        animationType="fade"
        onRequestClose={() => setShowTimeWheel(false)}>
        <Pressable style={styles.timeBackdrop} onPress={() => setShowTimeWheel(false)}>
          <Pressable
            style={[
              styles.timeSheet,
              {
                backgroundColor: colors.backgroundElevated,
                borderColor: inputBorder,
              },
            ]}
            onPress={(e) => e.stopPropagation?.()}>
            <ThemedText type="defaultSemiBold" style={styles.timeSheetLabel}>
              {timeLabel(exerciseTime)}
            </ThemedText>
            <TimeWheelPicker value={exerciseTime} onChange={setExerciseTime} />
            <ThemedText style={[styles.hint, { marginTop: 10 }]}>
              Scroll to set · tap outside to close
            </ThemedText>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={showTimerTimeWheel}
        transparent
        animationType="fade"
        onRequestClose={() => setShowTimerTimeWheel(false)}>
        <Pressable style={styles.timeBackdrop} onPress={() => setShowTimerTimeWheel(false)}>
          <Pressable
            style={[
              styles.timeSheet,
              {
                backgroundColor: colors.backgroundElevated,
                borderColor: inputBorder,
              },
            ]}
            onPress={(e) => e.stopPropagation?.()}>
            <ThemedText type="defaultSemiBold" style={styles.timeSheetLabel}>
              {timeLabel(timerTime)}
            </ThemedText>
            <TimeWheelPicker value={timerTime} onChange={setTimerTime} />
            <ThemedText style={[styles.hint, { marginTop: 10 }]}>
              Scroll to set · tap outside to close
            </ThemedText>
          </Pressable>
        </Pressable>
      </Modal>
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
  hint: {
    fontSize: 13,
    opacity: 0.7,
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
  timerRunning: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
  },
  timerTypeLabel: {
    fontSize: 16,
    fontWeight: '600',
    opacity: 0.85,
  },
  timerClock: {
    fontSize: 48,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    letterSpacing: 1,
  },
  stopBtn: {
    alignSelf: 'stretch',
    marginTop: 12,
    paddingVertical: 22,
    borderRadius: 16,
    alignItems: 'center',
  },
  stopBtnText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 22,
  },
  sessionBanner: {
    borderWidth: 2,
    borderRadius: 14,
    padding: 16,
    gap: 6,
  },
  sessionBannerEyebrow: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  sessionBannerTitle: {
    fontSize: 22,
  },
  sessionBannerMeta: {
    fontSize: 15,
    opacity: 0.8,
  },
  sessionFields: {
    marginTop: 12,
    gap: 10,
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
  rowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  secondaryBtn: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
  },
  flexBtn: {
    flex: 1,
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
