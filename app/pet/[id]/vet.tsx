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
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useCareLogs } from '@/context/CareLogsContext';
import { useCurrentPet } from '@/hooks/use-current-pet';
import { useColorScheme } from '@/hooks/use-color-scheme';

function todayIsoDate() {
  return new Date().toISOString().split('T')[0];
}

function formatDate(dateStr: string) {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function PetVetScreen() {
  const colorScheme = useColorScheme();
  const tint = Colors[colorScheme ?? 'light'].tint;
  const isDark = (colorScheme ?? 'light') === 'dark';
  const { pet, isLoading } = useCurrentPet();
  const { vetVisits, addVetVisit, removeVetVisit } = useCareLogs();

  const [visitDate, setVisitDate] = useState(todayIsoDate());
  const [reason, setReason] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [treatments, setTreatments] = useState('');
  const [nextVisitDate, setNextVisitDate] = useState('');
  const [cost, setCost] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const visits = useMemo(
    () =>
      vetVisits
        .filter((v) => v.petId === pet?.id)
        .sort((a, b) => b.visitDate.localeCompare(a.visitDate)),
    [vetVisits, pet?.id]
  );

  const upcoming = visits
    .filter((v) => v.nextVisitDate && v.nextVisitDate >= todayIsoDate())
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

  const handleSave = async () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(visitDate.trim())) {
      notify('Invalid date', 'Visit date must be YYYY-MM-DD.');
      return;
    }
    if (nextVisitDate.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(nextVisitDate.trim())) {
      notify('Invalid date', 'Next visit must be YYYY-MM-DD or blank.');
      return;
    }
    const costNum = cost.trim() ? parseFloat(cost) : undefined;
    if (cost.trim() && (isNaN(costNum!) || costNum! < 0)) {
      notify('Invalid cost', 'Enter a valid cost or leave it blank.');
      return;
    }

    setSaving(true);
    try {
      await addVetVisit({
        petId: pet.id,
        visitDate: visitDate.trim(),
        reason: reason.trim() || undefined,
        diagnosis: diagnosis.trim() || undefined,
        treatments: treatments.trim() || undefined,
        nextVisitDate: nextVisitDate.trim() || undefined,
        cost: costNum,
        notes: notes.trim() || undefined,
      });
      setReason('');
      setDiagnosis('');
      setTreatments('');
      setNextVisitDate('');
      setCost('');
      setNotes('');
      setVisitDate(todayIsoDate());
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  const confirmRemove = (id: string) => {
    const message = 'Delete this vet visit?';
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
          onPress={() => setShowForm(true)}
          style={[styles.primaryBtn, { backgroundColor: tint }]}>
          <ThemedText style={styles.primaryBtnText}>Log vet visit</ThemedText>
        </Pressable>
      ) : (
        <ThemedView style={styles.formCard}>
          <ThemedText type="subtitle" style={styles.formTitle}>
            New visit
          </ThemedText>

          <ThemedText style={styles.label}>Visit date</ThemedText>
          <TextInput
            style={fieldStyle}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={placeholderColor}
            value={visitDate}
            onChangeText={setVisitDate}
            autoCapitalize="none"
          />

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
          <TextInput
            style={fieldStyle}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={placeholderColor}
            value={nextVisitDate}
            onChangeText={setNextVisitDate}
            autoCapitalize="none"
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
              onPress={() => setShowForm(false)}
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
                {saving ? 'Saving…' : 'Save visit'}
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
                <ThemedText style={styles.visitMeta}>Cost: ${visit.cost.toFixed(2)}</ThemedText>
              ) : null}
              {visit.notes ? <ThemedText style={styles.visitNotes}>{visit.notes}</ThemedText> : null}
            </View>
            <Pressable onPress={() => confirmRemove(visit.id)} hitSlop={8}>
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
  visitReason: { fontSize: 15 },
  visitMeta: { fontSize: 14, opacity: 0.8 },
  visitNotes: { fontSize: 14, marginTop: 2, opacity: 0.9 },
});
