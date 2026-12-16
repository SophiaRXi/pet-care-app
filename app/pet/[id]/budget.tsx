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
import { Dropdown } from '@/components/ui/dropdown';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useCareLogs } from '@/context/CareLogsContext';
import { useCurrentPet } from '@/hooks/use-current-pet';
import { useColorScheme } from '@/hooks/use-color-scheme';
import {
  endOfMonthIso,
  formatMonthLabel,
  isoToUsDate,
  localDateIso,
  shiftMonthIso,
  startOfMonthIso,
} from '@/lib/dates';
import type { Expense, ExpenseCategory } from '@/types';

const CATEGORY_OPTIONS: { value: ExpenseCategory; label: string }[] = [
  { value: 'daily', label: 'Small / daily' },
  { value: 'large', label: 'Large expense' },
];

function formatMoney(n: number) {
  return `$${n.toFixed(2)}`;
}

function formatExpenseDate(dateStr: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  return isoToUsDate(dateStr);
}

export default function PetBudgetScreen() {
  const colorScheme = useColorScheme();
  const tint = Colors[colorScheme ?? 'light'].tint;
  const isDark = (colorScheme ?? 'light') === 'dark';
  const { pet, isLoading } = useCurrentPet();
  const { expensesForPet, addExpense, updateExpense, removeExpense } = useCareLogs();

  const [monthAnchor, setMonthAnchor] = useState(localDateIso());
  const [category, setCategory] = useState<ExpenseCategory>('daily');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(localDateIso());
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const monthStart = startOfMonthIso(monthAnchor);
  const monthEnd = endOfMonthIso(monthAnchor);

  const petExpenses = useMemo(
    () => (pet ? expensesForPet(pet.id) : []),
    [expensesForPet, pet]
  );

  const monthExpenses = useMemo(
    () =>
      petExpenses
        .filter((e) => e.expenseDate >= monthStart && e.expenseDate <= monthEnd)
        .sort((a, b) => b.expenseDate.localeCompare(a.expenseDate)),
    [petExpenses, monthStart, monthEnd]
  );

  const large = monthExpenses.filter((e) => e.category === 'large');
  const daily = monthExpenses.filter((e) => e.category === 'daily');
  const largeTotal = large.reduce((s, e) => s + e.amount, 0);
  const dailyTotal = daily.reduce((s, e) => s + e.amount, 0);
  const grandTotal = largeTotal + dailyTotal;

  const inputBg = isDark ? '#252628' : '#f8f9fa';
  const inputBorder = isDark ? '#3d3d3d' : '#ccc';
  const inputColor = isDark ? '#ECEDEE' : '#11181C';
  const placeholderColor = isDark ? '#9BA1A6' : '#687076';
  const fieldStyle = [
    styles.input,
    { backgroundColor: inputBg, color: inputColor, borderColor: inputBorder },
  ];

  const notify = (t: string, message: string) => {
    if (Platform.OS === 'web') {
      window.alert(`${t}\n\n${message}`);
      return;
    }
    Alert.alert(t, message);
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
    setTitle('');
    setAmount('');
    setNotes('');
    setExpenseDate(localDateIso());
    setCategory('daily');
    setEditingId(null);
    setShowForm(false);
  };

  const startEdit = (expense: Expense) => {
    setEditingId(expense.id);
    setCategory(expense.category);
    setTitle(expense.title);
    setAmount(String(expense.amount));
    setExpenseDate(expense.expenseDate);
    setNotes(expense.notes ?? '');
    setMonthAnchor(expense.expenseDate);
    setShowForm(true);
  };

  const handleSave = async () => {
    const trimmed = title.trim();
    if (!trimmed) {
      notify('Missing title', 'What was this expense for?');
      return;
    }
    const amt = parseFloat(amount);
    if (isNaN(amt) || amt <= 0) {
      notify('Invalid amount', 'Enter a positive dollar amount.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(expenseDate)) {
      notify('Invalid date', 'Enter a real date as MM-DD-YYYY.');
      return;
    }

    const existing = editingId ? petExpenses.find((e) => e.id === editingId) : undefined;
    const payload = {
      petId: pet.id,
      category,
      title: trimmed,
      amount: Math.round(amt * 100) / 100,
      expenseDate,
      notes: notes.trim() || undefined,
      vetVisitId: existing?.vetVisitId,
    };

    setSaving(true);
    try {
      if (editingId) {
        await updateExpense(editingId, payload);
      } else {
        await addExpense(payload);
      }
      setMonthAnchor(expenseDate);
      resetForm();
    } finally {
      setSaving(false);
    }
  };

  const confirmRemove = (id: string) => {
    const message = 'Delete this expense?';
    const run = () => void removeExpense(id);
    if (Platform.OS === 'web') {
      if (window.confirm(message)) run();
      return;
    }
    Alert.alert('Delete expense', message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: run },
    ]);
  };

  const renderList = (items: typeof monthExpenses, empty: string) =>
    items.length === 0 ? (
      <ThemedText style={styles.emptyLine}>{empty}</ThemedText>
    ) : (
      items.map((e) => (
        <ThemedView key={e.id} style={styles.expenseRow}>
          <View style={styles.expenseMain}>
            <ThemedText type="defaultSemiBold">{e.title}</ThemedText>
            <ThemedText style={styles.expenseMeta}>
              {formatExpenseDate(e.expenseDate)}
              {e.vetVisitId ? ' · from vet visit' : ''}
              {e.notes ? ` · ${e.notes}` : ''}
            </ThemedText>
          </View>
          <ThemedText type="defaultSemiBold">{formatMoney(e.amount)}</ThemedText>
          <Pressable onPress={() => startEdit(e)} hitSlop={8} style={styles.trash}>
            <IconSymbol name="pencil" size={20} color={tint} />
          </Pressable>
          <Pressable onPress={() => confirmRemove(e.id)} hitSlop={8} style={styles.trash}>
            <IconSymbol name="trash" size={20} color="#c0392b" />
          </Pressable>
        </ThemedView>
      ))
    );

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled">
      <ThemedText type="title">Budget</ThemedText>
      <ThemedText style={styles.subtitle}>
        Log large one-offs and small daily costs for {pet.name}.
      </ThemedText>

      <View style={styles.monthRow}>
        <Pressable
          onPress={() => setMonthAnchor(shiftMonthIso(monthAnchor, -1))}
          hitSlop={10}
          style={styles.monthArrow}>
          <IconSymbol name="chevron.left" size={22} color={tint} />
        </Pressable>
        <ThemedText type="defaultSemiBold" style={styles.monthLabel}>
          {formatMonthLabel(monthAnchor)}
        </ThemedText>
        <Pressable
          onPress={() => setMonthAnchor(shiftMonthIso(monthAnchor, 1))}
          hitSlop={10}
          style={styles.monthArrow}>
          <IconSymbol name="chevron.right" size={22} color={tint} />
        </Pressable>
      </View>

      <ThemedView style={styles.summaryCard}>
        <ThemedText style={styles.bigNumber}>{formatMoney(grandTotal)}</ThemedText>
        <ThemedText style={styles.monthlyEst}>Total this month</ThemedText>
        <View style={styles.splitRow}>
          <View style={styles.splitItem}>
            <ThemedText style={styles.splitLabel}>Large</ThemedText>
            <ThemedText type="defaultSemiBold">{formatMoney(largeTotal)}</ThemedText>
          </View>
          <View style={styles.splitItem}>
            <ThemedText style={styles.splitLabel}>Daily</ThemedText>
            <ThemedText type="defaultSemiBold">{formatMoney(dailyTotal)}</ThemedText>
          </View>
        </View>
      </ThemedView>

      {!showForm ? (
        <Pressable
          onPress={() => {
            setEditingId(null);
            setShowForm(true);
          }}
          style={[styles.primaryBtn, { backgroundColor: tint }]}>
          <ThemedText style={styles.primaryBtnText}>Log expense</ThemedText>
        </Pressable>
      ) : (
        <ThemedView style={styles.formCard}>
          <ThemedText type="subtitle" style={styles.formTitle}>
            {editingId ? 'Edit expense' : 'New expense'}
          </ThemedText>

          <ThemedText style={styles.label}>Category</ThemedText>
          <Dropdown
            options={CATEGORY_OPTIONS}
            value={category}
            onSelect={(v) => setCategory(v as ExpenseCategory)}
            placeholder="Category"
          />
          <ThemedText style={styles.hint}>
            {category === 'large'
              ? 'Big purchases: surgery, crate, boarding, gear…'
              : 'Everyday costs: food bags, treats, litter, meds…'}
          </ThemedText>

          <ThemedText style={styles.label}>Title</ThemedText>
          <TextInput
            style={fieldStyle}
            placeholder={category === 'large' ? 'e.g. Dental cleaning' : 'e.g. Bag of kibble'}
            placeholderTextColor={placeholderColor}
            value={title}
            onChangeText={setTitle}
          />

          <ThemedText style={styles.label}>Amount ($)</ThemedText>
          <TextInput
            style={fieldStyle}
            placeholder="0.00"
            placeholderTextColor={placeholderColor}
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
          />

          <ThemedText style={styles.label}>Date</ThemedText>
          <DateField value={expenseDate} onChange={setExpenseDate} />
          <ThemedText style={styles.hint}>Type MM-DD-YYYY or tap the calendar.</ThemedText>

          <ThemedText style={styles.label}>Notes (optional)</ThemedText>
          <TextInput
            style={[...fieldStyle, styles.multiline]}
            placeholder="Store, brand, etc."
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
                {saving ? 'Saving…' : editingId ? 'Save changes' : 'Save expense'}
              </ThemedText>
            </Pressable>
          </View>
        </ThemedView>
      )}

      <ThemedText type="subtitle" style={styles.sectionTitle}>
        Large expenses
      </ThemedText>
      <ThemedView style={styles.listCard}>
        {renderList(large, 'No large expenses this month.')}
      </ThemedView>

      <ThemedText type="subtitle" style={styles.sectionTitle}>
        Small / daily
      </ThemedText>
      <ThemedView style={styles.listCard}>
        {renderList(daily, 'No daily expenses this month.')}
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: 24, paddingBottom: 48 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  subtitle: { opacity: 0.75, marginTop: 6, marginBottom: 16 },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  monthArrow: { padding: 8 },
  monthLabel: { fontSize: 17 },
  summaryCard: {
    padding: 20,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.04)',
    marginBottom: 16,
    alignItems: 'center',
    gap: 4,
  },
  bigNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    marginVertical: 4,
  },
  monthlyEst: {
    fontSize: 15,
    opacity: 0.8,
    marginBottom: 8,
  },
  splitRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 18,
    marginTop: 8,
  },
  splitItem: { alignItems: 'center', minWidth: 72 },
  splitLabel: { fontSize: 12, opacity: 0.65, marginBottom: 2, textTransform: 'uppercase' },
  formCard: {
    padding: 18,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.03)',
    marginBottom: 20,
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
  sectionTitle: { marginBottom: 10, marginTop: 4 },
  listCard: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.03)',
    marginBottom: 18,
    gap: 10,
  },
  emptyLine: { opacity: 0.7, fontSize: 14 },
  expenseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  expenseMain: { flex: 1, gap: 2 },
  expenseMeta: { fontSize: 13, opacity: 0.7 },
  trash: { padding: 4 },
});
