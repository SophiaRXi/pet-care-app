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

import { DateField } from '@/components/DateField';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useCareLogs } from '@/context/CareLogsContext';
import { useCurrentPet } from '@/hooks/use-current-pet';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { isoToUsDate, localDateIso } from '@/lib/dates';
import type { VetVisit } from '@/types';

function formatDate(dateStr: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  return isoToUsDate(dateStr);
}

export default function PetVetScreen() {
  const colorScheme = useColorScheme();
  const tint = Colors[colorScheme ?? 'light'].tint;
  const isDark = (colorScheme ?? 'light') === 'dark';
  const { pet, isLoading } = useCurrentPet();
  const { vetVisits, addVetVisit, updateVetVisit, removeVetVisit } = useCareLogs();

  const [visitDate, setVisitDate] = useState(localDateIso());
  const [reason, setReason] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [treatments, setTreatments] = useState('');
  const [nextVisitDate, setNextVisitDate] = useState('');
  const [cost, setCost] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const visits = useMemo(
    () =>
      vetVisits
        .filter((v) => v.petId === pet?.id)
        .sort((a, b) => b.visitDate.localeCompare(a.visitDate)),
    [vetVisits, pet?.id]
  );

  const upcoming = visits
    .filter((v) => v.nextVisitDate && v.nextVisitDate >= localDateIso())
    .sort((a, b) => (a.nextVisitDate ?? '').localeCompare(b.nextVisitDate ?? ''));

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
    setReason('');
    setDiagnosis('');
    setTreatments('');
    setNextVisitDate('');
    setCost('');
    setNotes('');
    setVisitDate(localDateIso());
    setEditingId(null);
    setShowForm(false);
  };

  const startEdit = (visit: VetVisit) => {
    setEditingId(visit.id);
    setVisitDate(visit.visitDate);
    setReason(visit.reason ?? '');
    setDiagnosis(visit.diagnosis ?? '');
    setTreatments(visit.treatments ?? '');
    setNextVisitDate(visit.nextVisitDate ?? '');
    setCost(visit.cost != null ? String(visit.cost) : '');
    setNotes(visit.notes ?? '');
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(visitDate)) {
      notify('Invalid date', 'Enter a real visit date as MM-DD-YYYY.');
      return;
    }
    if (nextVisitDate && !/^\d{4}-\d{2}-\d{2}$/.test(nextVisitDate)) {
      notify('Invalid date', 'Next visit must be a real date (MM-DD-YYYY) or blank.');
      return;
    }
    const costNum = cost.trim() ? parseFloat(cost) : undefined;
    if (cost.trim() && (isNaN(costNum!) || costNum! < 0)) {
      notify('Invalid cost', 'Enter a valid cost or leave it blank.');
      return;
    }

    const payload = {
      petId: pet.id,
      visitDate,
      reason: reason.trim() || undefined,
      diagnosis: diagnosis.trim() || undefined,
      treatments: treatments.trim() || undefined,
      nextVisitDate: nextVisitDate || undefined,
      cost: costNum,
      notes: notes.trim() || undefined,
    };

    setSaving(true);
    try {
      if (editingId) {
        await updateVetVisit(editingId, payload);
      } else {
        await addVetVisit(payload);
      }
      resetForm();
    } finally {
      setSaving(false);
    }
  };

  const confirmRemove = (id: string) => {
    const message = 'Delete this vet visit? Any linked budget expense will be removed too.';
    const run = () => void removeVetVisit(id);
    if (Platform.OS === 'web') {
      if (window.confirm(message)) run();
      return;
    }
    Alert.alert('Delete visit', message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: run },
    ]);
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled">
      <ThemedText type="title">Vet visits</ThemedText>
      <ThemedText style={styles.subtitle}>History for {pet.name}</ThemedText>

      <ThemedView style={styles.summaryCard}>
        {pet.vetName || pet.vetPhone ? (
          <ThemedText style={styles.summaryMeta}>
            {[pet.vetName, pet.vetPhone].filter(Boolean).join(' · ')}
          </ThemedText>
        ) : (
          <ThemedText style={styles.summaryMeta}>
            Add a preferred vet in Edit details.
          </ThemedText>
        )}
        {upcoming[0]?.nextVisitDate && (
          <ThemedText style={styles.nextVisit}>
            Next follow-up: {formatDate(upcoming[0].nextVisitDate)}
          </ThemedText>
        )}
      </ThemedView>

      {!showForm ? (
        <Pressable
          onPress={() => {
            setEditingId(null);
            setShowForm(true);
          }}
          style={[styles.primaryBtn, { backgroundColor: tint }]}>
          <ThemedText style={styles.primaryBtnText}>Log vet visit</ThemedText>
        </Pressable>
      ) : (
        <ThemedView style={styles.formCard}>
          <ThemedText type="subtitle" style={styles.formTitle}>
            {editingId ? 'Edit visit' : 'New visit'}
          </ThemedText>

          <ThemedText style={styles.label}>Visit date</ThemedText>
          <DateField value={visitDate} onChange={setVisitDate} />
          <ThemedText style={styles.hint}>
            Type MM-DD-YYYY or tap the calendar. Cost is added to Budget for that month.
          </ThemedText>

          <ThemedText style={styles.label}>Reason</ThemedText>
          <TextInput
            style={fieldStyle}
            placeholder="Checkup, vaccines, illness…"
            placeholderTextColor={placeholderColor}
            value={reason}
            onChangeText={setReason}
          />

          <ThemedText style={styles.label}>Diagnosis</ThemedText>
          <TextInput
            style={[...fieldStyle, styles.multiline]}
            placeholder="What the vet found"
            placeholderTextColor={placeholderColor}
            value={diagnosis}
            onChangeText={setDiagnosis}
            multiline
          />

          <ThemedText style={styles.label}>Treatments / meds</ThemedText>
          <TextInput
            style={[...fieldStyle, styles.multiline]}
            placeholder="Prescriptions, procedures…"
            placeholderTextColor={placeholderColor}
            value={treatments}
            onChangeText={setTreatments}
            multiline
          />

          <ThemedText style={styles.label}>Next visit (optional)</ThemedText>
          <DateField
            value={nextVisitDate}
            onChange={setNextVisitDate}
            allowEmpty
          />

          <ThemedText style={styles.label}>Cost (optional)</ThemedText>
          <TextInput
            style={fieldStyle}
            placeholder="0.00"
            placeholderTextColor={placeholderColor}
            value={cost}
            onChangeText={setCost}
            keyboardType="decimal-pad"
          />

          <ThemedText style={styles.label}>Notes</ThemedText>
          <TextInput
            style={[...fieldStyle, styles.multiline]}
            placeholder="Anything else to remember"
            placeholderTextColor={placeholderColor}
            value={notes}
            onChangeText={setNotes}
            multiline
          />

          <View style={styles.formActions}>
            <Pressable
              onPress={resetForm}
              style={[styles.secondaryBtn, { borderColor: inputBorder }]}>
              <ThemedText type="defaultSemiBold">Cancel</ThemedText>
            </Pressable>
            <Pressable
              onPress={() => void handleSave()}
              disabled={saving}
              style={[
                styles.primaryBtn,
                styles.flexBtn,
                { backgroundColor: tint, opacity: saving ? 0.6 : 1 },
              ]}>
              <ThemedText style={styles.primaryBtnText}>
                {saving ? 'Saving…' : editingId ? 'Save changes' : 'Save visit'}
              </ThemedText>
            </Pressable>
          </View>
        </ThemedView>
      )}

      <ThemedText type="subtitle" style={styles.sectionTitle}>
        History
      </ThemedText>
      {visits.length === 0 ? (
        <ThemedView style={styles.emptyCard}>
          <ThemedText>No vet visits logged yet.</ThemedText>
        </ThemedView>
      ) : (
        visits.map((visit) => (
          <ThemedView key={visit.id} style={styles.visitCard}>
            <View style={styles.visitMain}>
              <ThemedText type="defaultSemiBold">{formatDate(visit.visitDate)}</ThemedText>
              {visit.reason ? (
                <ThemedText style={styles.visitReason}>{visit.reason}</ThemedText>
              ) : null}
              {visit.diagnosis ? (
                <ThemedText style={styles.visitMeta}>Diagnosis: {visit.diagnosis}</ThemedText>
              ) : null}
              {visit.treatments ? (
                <ThemedText style={styles.visitMeta}>Treatment: {visit.treatments}</ThemedText>
              ) : null}
              {visit.nextVisitDate ? (
                <ThemedText style={styles.visitMeta}>
                  Follow-up: {formatDate(visit.nextVisitDate)}
                </ThemedText>
              ) : null}
              {visit.cost != null ? (
                <ThemedText style={styles.visitMeta}>
                  Cost: ${visit.cost.toFixed(2)} · in Budget
                </ThemedText>
              ) : null}
              {visit.notes ? <ThemedText style={styles.visitNotes}>{visit.notes}</ThemedText> : null}
            </View>
            <View style={styles.visitActions}>
              <Pressable onPress={() => startEdit(visit)} hitSlop={8}>
                <IconSymbol name="pencil" size={22} color={tint} />
              </Pressable>
              <Pressable onPress={() => confirmRemove(visit.id)} hitSlop={8}>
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
  subtitle: { opacity: 0.75, marginTop: 6, marginBottom: 20 },
  summaryCard: {
    padding: 18,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.04)',
    marginBottom: 16,
    gap: 4,
  },
  summaryMeta: { opacity: 0.75, fontSize: 14 },
  nextVisit: { marginTop: 6, fontWeight: '600' },
  formCard: {
    padding: 18,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.03)',
    marginBottom: 24,
  },
  formTitle: { marginBottom: 4 },
  label: { marginTop: 14, marginBottom: 8, fontWeight: '600' },
  hint: { marginTop: 8, fontSize: 13, opacity: 0.7 },
  input: {
    borderWidth: 2,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    minHeight: 48,
  },
  multiline: { minHeight: 72, textAlignVertical: 'top' },
  formActions: { flexDirection: 'row', gap: 10, marginTop: 18 },
  secondaryBtn: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: {
    marginBottom: 20,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  flexBtn: { flex: 1, marginBottom: 0 },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  sectionTitle: { marginBottom: 12, marginTop: 8 },
  emptyCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.03)',
  },
  visitCard: {
    flexDirection: 'row',
    gap: 12,
    padding: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.03)',
    marginBottom: 10,
  },
  visitMain: { flex: 1, gap: 4 },
  visitActions: { flexDirection: 'row', gap: 12, paddingTop: 2 },
  visitReason: { fontSize: 15 },
  visitMeta: { fontSize: 14, opacity: 0.8 },
  visitNotes: { fontSize: 14, marginTop: 2, opacity: 0.9 },
});
