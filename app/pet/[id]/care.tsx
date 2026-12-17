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
  timeHmFromIso,
} from '@/lib/dates';
import type { CareLog, CareTask, PetType } from '@/types';

const NEW_ACTIVITY = '__new__';

const CARE_SUGGESTIONS: Record<PetType, string[]> = {
  dog: ['Grooming', 'Bath at home', 'Groomer visit', 'Nail trim', 'Ear cleaning', 'Teeth brushing'],
  cat: ['Brushing', 'Nail trim', 'Litter box', 'Bath', 'Teeth brushing'],
  bird: ['Cage cleaning', 'Bath', 'Nail trim'],
  fish: ['Tank cleaning', 'Water change', 'Filter change'],
  rabbit: ['Cage cleaning', 'Grooming', 'Nail trim', 'Litter box'],
  hamster: ['Cage cleaning', 'Bedding change', 'Wheel cleaning'],
  other: ['Grooming', 'Bath', 'Cleaning'],
};

function formatClock(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function timeLabel(hm: string) {
  const { hour, minute, period } = hmTo12h(hm);
  return `${hour}:${String(minute).padStart(2, '0')} ${period}`;
}

function notify(title: string, message: string) {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}

function confirmAction(title: string, message: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: onConfirm },
  ]);
}

export default function PetCareScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const tint = colors.tint;
  const isDark = (colorScheme ?? 'light') === 'dark';
  const { pet, isLoading } = useCurrentPet();
  const {
    careLogs,
    addCareTask,
    renameCareTask,
    removeCareTask,
    addCareLog,
    updateCareLog,
    removeCareLog,
    careTasksForPet,
    careLogsForPetOnDate,
  } = useCareLogs();

  const [selectedDate, setSelectedDate] = useState(localDateIso());
  const [showCalendar, setShowCalendar] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState(NEW_ACTIVITY);
  const [customTitle, setCustomTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [careTime, setCareTime] = useState(localTimeHm());
  const [showTimeWheel, setShowTimeWheel] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [newTaskName, setNewTaskName] = useState('');
  const [taskSaving, setTaskSaving] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const petId = pet?.id ?? '';
  const tasks = useMemo(() => (petId ? careTasksForPet(petId) : []), [careTasksForPet, petId]);
  const isToday = selectedDate === localDateIso();

  useEffect(() => {
    if (editingId) return;
    setCareTime(selectedDate === localDateIso() ? localTimeHm() : '12:00');
  }, [selectedDate, editingId]);

  useEffect(() => {
    if (selectedTaskId === NEW_ACTIVITY) return;
    if (!tasks.some((task) => task.id === selectedTaskId)) {
      setSelectedTaskId(NEW_ACTIVITY);
    }
  }, [selectedTaskId, tasks]);

  const dayLogs = useMemo(
    () => (petId ? careLogsForPetOnDate(petId, selectedDate) : []),
    [careLogsForPetOnDate, petId, selectedDate]
  );

  const { countByDate, loggedDates } = useMemo(() => {
    const map: Record<string, number> = {};
    const dates = new Set<string>();
    for (const log of careLogs) {
      if (log.petId !== petId) continue;
      const day = localDateIso(new Date(log.doneAt));
      dates.add(day);
      map[day] = (map[day] ?? 0) + 1;
    }
    return { countByDate: map, loggedDates: dates };
  }, [careLogs, petId]);

  const suggestions = (pet ? CARE_SUGGESTIONS[pet.species] : CARE_SUGGESTIONS.other).filter(
    (name) => !tasks.some((task) => task.name.trim().toLowerCase() === name.toLowerCase())
  );

  const taskOptions = [
    { value: NEW_ACTIVITY, label: 'New activity…' },
    ...tasks.map((task) => ({ value: task.id, label: task.name })),
  ];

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

  const resetEntry = () => {
    setNotes('');
    setCustomTitle('');
    setEditingId(null);
    setCareTime(selectedDate === localDateIso() ? localTimeHm() : '12:00');
  };

  const selectTask = (task: CareTask) => {
    setSelectedTaskId(task.id);
    setCustomTitle('');
  };

  const startEdit = (log: CareLog) => {
    setEditingId(log.id);
    setSelectedDate(localDateIso(new Date(log.doneAt)));
    setCareTime(timeHmFromIso(log.doneAt));
    setNotes(log.notes ?? '');
    const match = tasks.find((task) => task.id === log.taskId);
    if (match) {
      setSelectedTaskId(match.id);
      setCustomTitle('');
    } else {
      setSelectedTaskId(NEW_ACTIVITY);
      setCustomTitle(log.title);
    }
  };

  const onSave = async () => {
    const selected = tasks.find((task) => task.id === selectedTaskId);
    const title = (selected?.name ?? customTitle).trim();
    if (!title) {
      notify('Name this activity', 'Say what you did, like grooming, a bath, or tank cleaning.');
      return;
    }
    if (!isValidTimeHm(careTime)) {
      notify('Invalid time', 'Pick a valid time for this entry.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        petId: pet.id,
        title,
        taskId: selected?.id,
        doneAt: fedAtForDate(selectedDate, careTime),
        notes: notes.trim() || undefined,
      };
      const log = editingId ? await updateCareLog(editingId, payload) : await addCareLog(payload);
      if (log.taskId) setSelectedTaskId(log.taskId);
      setCustomTitle('');
      setNotes('');
      setEditingId(null);
      setCareTime(selectedDate === localDateIso() ? localTimeHm() : '12:00');
    } finally {
      setSaving(false);
    }
  };

  const onAddTask = async (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) {
      notify('Name this activity', 'Add a name you want to reuse, like Grooming or Tank cleaning.');
      return;
    }
    const already = tasks.some((task) => task.name.trim().toLowerCase() === trimmed.toLowerCase());
    setTaskSaving(true);
    try {
      const task = await addCareTask(pet.id, trimmed);
      if (!task) return;
      if (already) {
        notify('Already saved', `${task.name} is already in your activities.`);
      }
      selectTask(task);
      setNewTaskName('');
    } finally {
      setTaskSaving(false);
    }
  };

  const onRenameTask = async (task: CareTask) => {
    const result = await renameCareTask(task.id, renameValue);
    if (result === 'duplicate') {
      notify('Already saved', 'You already have an activity with that name.');
      return;
    }
    if (result === 'empty') {
      notify('Name needed', 'Give this activity a name.');
      return;
    }
    setEditingTaskId(null);
    setRenameValue('');
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <ThemedText type="title">Care</ThemedText>
      <ThemedText style={styles.sub}>
        Log baths, grooming, tank cleaning, and anything else you want to remember for {pet.name}.
        Save the activities you repeat so you can log them again.
      </ThemedText>

      {showCalendar ? (
        <FeedingMonthCalendar
          selectedDate={selectedDate}
          onSelectDate={(d) => {
            setSelectedDate(d);
            setShowCalendar(false);
          }}
          onClose={() => setShowCalendar(false)}
          caloriesByDate={countByDate}
          loggedDates={loggedDates}
          dailyTarget={0}
          valueUnit="entries"
          legendItems={[{ key: 'okay', label: 'Logged' }]}
          legendNote="Days with care logged are highlighted."
        />
      ) : (
        <DayNavigator
          selectedDate={selectedDate}
          onChange={setSelectedDate}
          caloriesByDate={countByDate}
          loggedDates={loggedDates}
          dailyTarget={0}
          onOpenCalendar={() => setShowCalendar(true)}
        />
      )}

      <ThemedView style={styles.section}>
        <ThemedText type="subtitle">{editingId ? 'Edit entry' : 'Log care'}</ThemedText>
        {tasks.length > 0 ? (
          <>
            <ThemedText style={styles.label}>Activity</ThemedText>
            <Dropdown
              options={taskOptions}
              value={selectedTaskId}
              onSelect={(value) => {
                setSelectedTaskId(value);
                if (value !== NEW_ACTIVITY) setCustomTitle('');
              }}
              placeholder="Choose an activity"
            />
          </>
        ) : null}

        {selectedTaskId === NEW_ACTIVITY ? (
          <>
            <ThemedText style={styles.label}>What did you do?</ThemedText>
            <TextInput
              style={fieldStyle}
              value={customTitle}
              onChangeText={setCustomTitle}
              placeholder="Grooming, bath at the groomer, tank cleaning…"
              placeholderTextColor={placeholderColor}
            />
          </>
        ) : null}

        {suggestions.length > 0 && selectedTaskId === NEW_ACTIVITY ? (
          <>
            <ThemedText style={styles.hint}>
              Tap a suggestion to save it, or type your own.
            </ThemedText>
            <View style={styles.chips}>
              {suggestions.map((name) => (
                <Pressable
                  key={name}
                  onPress={() => void onAddTask(name)}
                  disabled={taskSaving}
                  style={[styles.chip, { borderColor: tint, backgroundColor: colors.tintSoft }]}>
                  <ThemedText style={{ color: tint }}>{name}</ThemedText>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}

        <ThemedText style={styles.label}>Notes (optional)</ThemedText>
        <TextInput
          style={[...fieldStyle, styles.notes]}
          value={notes}
          onChangeText={setNotes}
          placeholder="At home, at the groomer, which tank…"
          placeholderTextColor={placeholderColor}
          multiline
        />

        <ThemedText style={styles.label}>Time</ThemedText>
        <Pressable
          onPress={() => setShowTimeWheel(true)}
          style={[styles.timeRow, { backgroundColor: inputBg, borderColor: inputBorder }]}>
          <ThemedText type="defaultSemiBold" style={styles.timeValue}>
            {timeLabel(careTime)}
          </ThemedText>
        </Pressable>
        <ThemedText style={styles.hint}>
          {isToday ? 'Defaults to now. Tap the time to adjust.' : `Logging for ${selectedDate}.`}
        </ThemedText>

        <View style={styles.rowActions}>
          {editingId ? (
            <Pressable
              onPress={resetEntry}
              style={[styles.secondaryBtn, { borderColor: inputBorder }]}>
              <ThemedText type="defaultSemiBold">Cancel</ThemedText>
            </Pressable>
          ) : null}
          <Pressable
            onPress={() => void onSave()}
            disabled={saving}
            style={[
              styles.saveBtn,
              styles.flexBtn,
              { backgroundColor: tint, opacity: saving ? 0.7 : 1, marginTop: 0 },
            ]}>
            <ThemedText style={styles.saveText}>
              {saving ? 'Saving…' : editingId ? 'Save changes' : isToday ? 'Log care' : `Log for ${selectedDate}`}
            </ThemedText>
          </Pressable>
        </View>
      </ThemedView>

      <ThemedView style={styles.section}>
        <ThemedText type="subtitle">Your activities</ThemedText>
        <ThemedText style={styles.hint}>
          These are the names you can reuse. Removing one keeps past logs.
        </ThemedText>
        {tasks.length === 0 ? (
          <ThemedView style={[styles.emptyCard, { backgroundColor: colors.overlay }]}>
            <ThemedText>No saved activities yet. Add one below, or log something new.</ThemedText>
          </ThemedView>
        ) : (
          tasks.map((task) => {
            const selected = task.id === selectedTaskId;
            const renaming = editingTaskId === task.id;
            return (
              <ThemedView
                key={task.id}
                style={[
                  styles.taskCard,
                  {
                    backgroundColor: colors.overlay,
                    borderColor: selected ? tint : 'transparent',
                  },
                ]}>
                {renaming ? (
                  <TextInput
                    style={[...fieldStyle, styles.renameInput]}
                    value={renameValue}
                    onChangeText={setRenameValue}
                    placeholder="Activity name"
                    placeholderTextColor={placeholderColor}
                    autoFocus
                    onSubmitEditing={() => void onRenameTask(task)}
                  />
                ) : (
                  <Pressable onPress={() => selectTask(task)} style={styles.taskNameBtn}>
                    <ThemedText type="defaultSemiBold">{task.name}</ThemedText>
                  </Pressable>
                )}
                {renaming ? (
                  <>
                    <Pressable onPress={() => void onRenameTask(task)} hitSlop={8}>
                      <ThemedText type="defaultSemiBold" style={{ color: tint }}>
                        Save
                      </ThemedText>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        setEditingTaskId(null);
                        setRenameValue('');
                      }}
                      hitSlop={8}>
                      <ThemedText type="defaultSemiBold">Cancel</ThemedText>
                    </Pressable>
                  </>
                ) : (
                  <>
                    <Pressable
                      onPress={() => {
                        setEditingTaskId(task.id);
                        setRenameValue(task.name);
                      }}
                      hitSlop={8}
                      accessibilityLabel={`Rename ${task.name}`}>
                      <IconSymbol name="pencil" size={20} color={tint} />
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        confirmAction(
                          'Remove activity',
                          `Remove “${task.name}”? Logs you already saved will stay.`,
                          () => {
                            if (selectedTaskId === task.id) setSelectedTaskId(NEW_ACTIVITY);
                            void removeCareTask(task.id);
                          }
                        )
                      }
                      hitSlop={8}
                      accessibilityLabel={`Remove ${task.name}`}>
                      <IconSymbol name="trash" size={20} color="#c0392b" />
                    </Pressable>
                  </>
                )}
              </ThemedView>
            );
          })
        )}

        <View style={styles.addRow}>
          <TextInput
            style={[...fieldStyle, styles.addInput]}
            value={newTaskName}
            onChangeText={setNewTaskName}
            placeholder="Add an activity to reuse"
            placeholderTextColor={placeholderColor}
            onSubmitEditing={() => void onAddTask(newTaskName)}
          />
          <Pressable
            onPress={() => void onAddTask(newTaskName)}
            disabled={taskSaving}
            style={[styles.addBtn, { backgroundColor: tint, opacity: taskSaving ? 0.7 : 1 }]}>
            <ThemedText style={styles.saveText}>{taskSaving ? '…' : 'Add'}</ThemedText>
          </Pressable>
        </View>
      </ThemedView>

      <ThemedView style={styles.section}>
        <ThemedText type="subtitle">
          {isToday ? 'Today' : selectedDate} · {dayLogs.length}{' '}
          {dayLogs.length === 1 ? 'entry' : 'entries'}
        </ThemedText>
        {dayLogs.length === 0 ? (
          <ThemedView style={[styles.emptyCard, { backgroundColor: colors.overlay }]}>
            <ThemedText>Nothing logged for this day yet.</ThemedText>
          </ThemedView>
        ) : (
          dayLogs.map((log) => (
            <ThemedView
              key={log.id}
              style={[styles.logCard, { backgroundColor: colors.overlay }]}>
              <View style={styles.logHeader}>
                <View style={styles.logBody}>
                  <ThemedText type="defaultSemiBold">{log.title}</ThemedText>
                  <ThemedText style={styles.logMeta}>{formatClock(log.doneAt)}</ThemedText>
                  {log.notes ? <ThemedText style={styles.logNotes}>{log.notes}</ThemedText> : null}
                </View>
                <Pressable
                  onPress={() => startEdit(log)}
                  hitSlop={8}
                  accessibilityLabel={`Edit ${log.title}`}>
                  <IconSymbol name="pencil" size={20} color={tint} />
                </Pressable>
                <Pressable
                  onPress={() =>
                    confirmAction('Delete entry', `Remove this ${log.title} log?`, () => {
                      if (editingId === log.id) resetEntry();
                      void removeCareLog(log.id);
                    })
                  }
                  hitSlop={8}
                  accessibilityLabel={`Delete ${log.title}`}>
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
              { backgroundColor: colors.backgroundElevated, borderColor: inputBorder },
            ]}
            onPress={(e) => e.stopPropagation?.()}>
            <ThemedText type="defaultSemiBold" style={styles.timeSheetLabel}>
              {timeLabel(careTime)}
            </ThemedText>
            <TimeWheelPicker value={careTime} onChange={setCareTime} />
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
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderWidth: 1.5,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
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
  saveBtn: {
    marginTop: 8,
    paddingVertical: 14,
    paddingHorizontal: 16,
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
  },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 2,
  },
  taskNameBtn: {
    flex: 1,
  },
  renameInput: {
    flex: 1,
    paddingVertical: 8,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addInput: {
    flex: 1,
  },
  addBtn: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logCard: {
    padding: 14,
    borderRadius: 12,
  },
  logHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  logBody: {
    flex: 1,
  },
  logMeta: {
    fontSize: 13,
    opacity: 0.75,
    marginTop: 2,
  },
  logNotes: {
    marginTop: 6,
    fontSize: 14,
    opacity: 0.85,
  },
});
