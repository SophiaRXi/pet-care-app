import { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  TextInput,
  TextInputSelectionChangeEventData,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import {
  applyUsDateMask,
  countDigitsBefore,
  cursorAfterDigits,
  daysInMonth,
  formatMonthLabel,
  isoToUsDate,
  localDateIso,
  parseLocalDate,
  shiftMonthIso,
  startOfMonthIso,
  usDateToIso,
  validateUsDateInput,
} from '@/lib/dates';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

type DateFieldProps = {
  /** ISO date YYYY-MM-DD, or empty string when allowEmpty */
  value: string;
  onChange: (isoDate: string) => void;
  allowEmpty?: boolean;
  placeholder?: string;
  /** Block selecting dates after today */
  disableFuture?: boolean;
};

export function DateField({
  value,
  onChange,
  allowEmpty = false,
  placeholder = 'MM-DD-YYYY',
  disableFuture = false,
}: DateFieldProps) {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const today = localDateIso();
  const [text, setText] = useState(value ? isoToUsDate(value) : '');
  const [selection, setSelection] = useState<{ start: number; end: number }>({
    start: text.length,
    end: text.length,
  });
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [touched, setTouched] = useState(false);
  const [monthAnchor, setMonthAnchor] = useState(
    startOfMonthIso(value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : today)
  );

  const validation = validateUsDateInput(text, {
    allowEmpty,
    disableFuture,
    requireComplete: touched && !allowEmpty,
    today,
  });
  const showError = Boolean(validation.ok === false && validation.error);

  useEffect(() => {
    const next = value ? isoToUsDate(value) : '';
    setText((prev) => {
      if (usDateToIso(prev) === value) return prev;
      // Keep in-progress edits (incomplete or with trailing segment dash)
      const digits = prev.replace(/\D/g, '').length;
      if (digits > 0 && digits < 8) return prev;
      if (prev.endsWith('-') && digits > 0 && digits < 8) return prev;
      return next;
    });
  }, [value]);

  const weeks = useMemo(() => {
    const days = daysInMonth(monthAnchor);
    const firstWeekday = parseLocalDate(days[0]!).getDay();
    const cells: (string | null)[] = [
      ...Array.from({ length: firstWeekday }, () => null),
      ...days,
    ];
    while (cells.length % 7 !== 0) cells.push(null);
    const rows: (string | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      rows.push(cells.slice(i, i + 7));
    }
    return rows;
  }, [monthAnchor]);

  const commitText = (raw: string) => {
    const selStart = selection.start;
    const selEnd = selection.end;
    const digitsBeforeCaret = countDigitsBefore(text, selStart);
    const digitsInSelection = countDigitsBefore(text, selEnd) - digitsBeforeCaret;
    const oldDigitCount = text.replace(/\D/g, '').length;
    const newDigitCount = raw.replace(/\D/g, '').length;
    const digitDelta = newDigitCount - oldDigitCount;
    const formatted = applyUsDateMask(text, raw);
    const formattedDigitCount = formatted.replace(/\D/g, '').length;

    // Keep caret anchored to the digit index being edited
    let targetDigits = digitsBeforeCaret - digitsInSelection + Math.max(digitDelta, 0);
    if (digitDelta < 0) {
      // Deletion / backspace: caret sits where the removed digits started
      targetDigits = Math.max(0, digitsBeforeCaret + digitDelta);
    }
    targetDigits = Math.max(0, Math.min(targetDigits, formattedDigitCount));

    let cursor = cursorAfterDigits(formatted, targetDigits);
    // After completing mm or dd, land after the trailing dash
    if (
      digitDelta > 0 &&
      formatted.endsWith('-') &&
      (formattedDigitCount === 2 || formattedDigitCount === 4) &&
      targetDigits === formattedDigitCount
    ) {
      cursor = formatted.length;
    }

    setText(formatted);
    // Defer selection so web/native don't fight the controlled value update
    requestAnimationFrame(() => {
      setSelection({ start: cursor, end: cursor });
    });

    const result = validateUsDateInput(formatted, {
      allowEmpty,
      disableFuture,
      today,
    });
    if (result.ok) {
      onChange(result.iso);
      return;
    }
    // Complete-but-invalid (or cleared): don't keep a stale parent date
    if (!formatted || formatted.replace(/\D/g, '').length >= 8) {
      if (allowEmpty || formatted.replace(/\D/g, '').length >= 8) {
        onChange('');
      }
    }
  };

  const onSelectionChange = (e: NativeSyntheticEvent<TextInputSelectionChangeEventData>) => {
    setSelection(e.nativeEvent.selection);
  };

  const pickDate = (iso: string) => {
    if (disableFuture && iso > today) return;
    const display = isoToUsDate(iso);
    setText(display);
    setTouched(true);
    setSelection({ start: display.length, end: display.length });
    onChange(iso);
    setCalendarOpen(false);
  };

  return (
    <View>
      <View style={styles.row}>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: colors.input,
              color: colors.text,
              borderColor: showError ? colors.danger : colors.cardBorder,
            },
          ]}
          value={text}
          onChangeText={commitText}
          onBlur={() => setTouched(true)}
          selection={selection}
          onSelectionChange={onSelectionChange}
          placeholder={placeholder}
          placeholderTextColor={colors.textSecondary}
          keyboardType="number-pad"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={10}
        />
        <Pressable
          accessibilityLabel="Open calendar"
          onPress={() => {
            setMonthAnchor(
              startOfMonthIso(value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : today)
            );
            setCalendarOpen(true);
          }}
          style={[
            styles.calBtn,
            {
              backgroundColor: colors.tintSoft,
              borderColor: colors.cardBorder,
            },
          ]}>
          <IconSymbol name="calendar" size={22} color={colors.tint} />
        </Pressable>
      </View>
      {showError ? (
        <ThemedText style={[styles.errorText, { color: colors.danger }]}>
          {validation.ok === false ? validation.error : null}
        </ThemedText>
      ) : null}

      <Modal
        visible={calendarOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCalendarOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setCalendarOpen(false)}>
          <Pressable
            style={[
              styles.sheet,
              {
                backgroundColor: colors.backgroundElevated,
                borderColor: colors.cardBorder,
              },
            ]}
            onPress={(e) => e.stopPropagation?.()}>
            <View style={styles.monthRow}>
              <Pressable
                onPress={() => setMonthAnchor((m) => shiftMonthIso(m, -1))}
                hitSlop={10}
                style={styles.monthArrow}>
                <IconSymbol name="chevron.left" size={22} color={colors.tint} />
              </Pressable>
              <ThemedText type="defaultSemiBold">{formatMonthLabel(monthAnchor)}</ThemedText>
              <Pressable
                onPress={() => setMonthAnchor((m) => shiftMonthIso(m, 1))}
                hitSlop={10}
                style={styles.monthArrow}>
                <IconSymbol name="chevron.right" size={22} color={colors.tint} />
              </Pressable>
            </View>

            <View style={styles.weekdayRow}>
              {WEEKDAYS.map((d, i) => (
                <ThemedText
                  key={`${d}-${i}`}
                  style={[styles.weekday, { color: colors.textSecondary }]}>
                  {d}
                </ThemedText>
              ))}
            </View>

            {weeks.map((row, ri) => (
              <View key={ri} style={styles.weekRow}>
                {row.map((dateIso, ci) => {
                  if (!dateIso) {
                    return <View key={`e-${ri}-${ci}`} style={styles.dayCell} />;
                  }
                  const selected = dateIso === value;
                  const isToday = dateIso === today;
                  const blocked = disableFuture && dateIso > today;
                  return (
                    <Pressable
                      key={dateIso}
                      disabled={blocked}
                      onPress={() => pickDate(dateIso)}
                      style={[
                        styles.dayCell,
                        selected && { backgroundColor: colors.tint },
                        isToday && !selected
                          ? { borderColor: colors.tint, borderWidth: 1.5 }
                          : null,
                        blocked && { opacity: 0.3 },
                      ]}>
                      <ThemedText
                        style={[
                          styles.dayNum,
                          selected ? { color: '#fff', fontWeight: '700' } : null,
                        ]}>
                        {String(Number(dateIso.slice(8)))}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </View>
            ))}

            <View style={styles.footer}>
              {allowEmpty ? (
                <Pressable
                  onPress={() => {
                    setText('');
                    setSelection({ start: 0, end: 0 });
                    onChange('');
                    setCalendarOpen(false);
                  }}>
                  <ThemedText type="defaultSemiBold" style={{ color: colors.textSecondary }}>
                    Clear
                  </ThemedText>
                </Pressable>
              ) : (
                <View />
              )}
              <Pressable onPress={() => pickDate(today)}>
                <ThemedText type="defaultSemiBold" style={{ color: colors.tint }}>
                  Today
                </ThemedText>
              </Pressable>
              <Pressable onPress={() => setCalendarOpen(false)}>
                <ThemedText type="defaultSemiBold" style={{ color: colors.tint }}>
                  Done
                </ThemedText>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  input: {
    flex: 1,
    borderWidth: 2,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    minHeight: 48,
  },
  calBtn: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: '600',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.4)',
    justifyContent: 'center',
    padding: 20,
  },
  sheet: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  monthArrow: { padding: 6 },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
  },
  weekRow: {
    flexDirection: 'row',
  },
  dayCell: {
    flex: 1,
    aspectRatio: 1,
    maxHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    margin: 1,
  },
  dayNum: {
    fontSize: 15,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
  },
});
