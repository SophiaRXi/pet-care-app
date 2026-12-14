import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import {
  daysInMonth,
  formatMonthLabel,
  localDateIso,
  parseLocalDate,
  shiftMonthIso,
  startOfMonthIso,
} from '@/lib/dates';
import {
  FEEDING_RATING_COLORS,
  FEEDING_RATING_LABELS,
  feedingRatingForDay,
  type FeedingRating,
} from '@/lib/feeding-rating';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

type Mode = 'month' | 'year';

function DateCircle({
  label,
  ratingColor,
  selected,
  isToday,
  muted,
  textColor,
  accent,
}: {
  label: string;
  ratingColor: string | null;
  selected: boolean;
  isToday: boolean;
  muted?: boolean;
  textColor: string;
  accent: string;
}) {
  return (
    <View
      style={[
        styles.dateCircle,
        ratingColor
          ? { borderColor: ratingColor, borderWidth: 2.5 }
          : isToday
            ? { borderColor: accent, borderWidth: 1.5 }
            : { borderColor: 'transparent', borderWidth: 2.5 },
        selected && {
          backgroundColor: accent,
          borderColor: ratingColor ?? accent,
        },
        muted && { opacity: 0.35 },
      ]}>
      <ThemedText
        style={[
          styles.dayNum,
          { color: selected ? '#fff' : textColor },
        ]}>
        {label}
      </ThemedText>
    </View>
  );
}

export function FeedingMonthCalendar({
  selectedDate,
  onSelectDate,
  onClose,
  caloriesByDate,
  loggedDates,
  dailyTarget,
  valueUnit = 'kcal',
  legendNote,
  legendItems,
}: {
  selectedDate: string;
  onSelectDate: (dateIso: string) => void;
  onClose?: () => void;
  caloriesByDate: Record<string, number>;
  loggedDates: Set<string>;
  dailyTarget: number;
  /** Unit shown in selected-day hint (e.g. kcal, min) */
  valueUnit?: string;
  legendNote?: string;
  legendItems?: readonly { key: FeedingRating; label: string }[];
}) {
  const colorScheme = useColorScheme();
  const tint = Colors[colorScheme ?? 'light'].tint;
  const isDark = (colorScheme ?? 'light') === 'dark';
  const today = localDateIso();
  const textColor = isDark ? '#ECEDEE' : '#11181C';

  const [mode, setMode] = useState<Mode>('month');
  const [monthAnchor, setMonthAnchor] = useState(startOfMonthIso(selectedDate));
  const year = parseLocalDate(monthAnchor).getFullYear();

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

  const ratingFor = (dateIso: string): FeedingRating =>
    feedingRatingForDay(
      caloriesByDate[dateIso] ?? 0,
      dailyTarget,
      loggedDates.has(dateIso)
    );

  const monthAccent = (monthIndex: number): string | null => {
    const start = `${year}-${String(monthIndex + 1).padStart(2, '0')}-01`;
    const days = daysInMonth(start);
    let totalCals = 0;
    let logged = 0;
    for (const d of days) {
      if (!loggedDates.has(d)) continue;
      logged += 1;
      totalCals += caloriesByDate[d] ?? 0;
    }
    if (logged === 0) return null;
    const rating = feedingRatingForDay(totalCals / logged, dailyTarget, true);
    return FEEDING_RATING_COLORS[rating];
  };

  return (
    <View style={[styles.wrap, isDark && styles.wrapDark]}>
      <View style={styles.header}>
        {mode === 'month' ? (
          <>
            <Pressable
              onPress={() => setMonthAnchor(shiftMonthIso(monthAnchor, -1))}
              hitSlop={10}
              style={styles.arrow}>
              <IconSymbol name="chevron.left" size={22} color={tint} />
            </Pressable>
            <Pressable onPress={() => setMode('year')} style={styles.titleBtn}>
              <ThemedText type="defaultSemiBold" style={styles.title}>
                {formatMonthLabel(monthAnchor)}
              </ThemedText>
              <ThemedText style={[styles.yearHint, { color: tint }]}>
                Year view
              </ThemedText>
            </Pressable>
            <Pressable
              onPress={() => setMonthAnchor(shiftMonthIso(monthAnchor, 1))}
              hitSlop={10}
              style={styles.arrow}>
              <IconSymbol name="chevron.right" size={22} color={tint} />
            </Pressable>
          </>
        ) : (
          <>
            <Pressable
              onPress={() =>
                setMonthAnchor(`${year - 1}-${monthAnchor.slice(5, 7)}-01`)
              }
              hitSlop={10}
              style={styles.arrow}>
              <IconSymbol name="chevron.left" size={22} color={tint} />
            </Pressable>
            <ThemedText type="defaultSemiBold" style={styles.title}>
              {year}
            </ThemedText>
            <Pressable
              onPress={() =>
                setMonthAnchor(`${year + 1}-${monthAnchor.slice(5, 7)}-01`)
              }
              hitSlop={10}
              style={styles.arrow}>
              <IconSymbol name="chevron.right" size={22} color={tint} />
            </Pressable>
          </>
        )}
      </View>

      {mode === 'year' ? (
        <View style={styles.yearGrid}>
          {MONTH_NAMES.map((name, idx) => {
            const monthIso = `${year}-${String(idx + 1).padStart(2, '0')}-01`;
            const accent = monthAccent(idx);
            const isCurrent =
              startOfMonthIso(selectedDate) === startOfMonthIso(monthIso);
            return (
              <Pressable
                key={name}
                onPress={() => {
                  setMonthAnchor(monthIso);
                  setMode('month');
                }}
                style={[
                  styles.monthCell,
                  isCurrent && { backgroundColor: isDark ? '#2a2a2c' : '#eef2f5' },
                ]}>
                <ThemedText style={[styles.monthName, { color: textColor }]}>
                  {name.slice(0, 3)}
                </ThemedText>
                <View
                  style={[
                    styles.monthDot,
                    {
                      backgroundColor: accent ?? (isDark ? '#444' : '#d0d5d9'),
                    },
                  ]}
                />
              </Pressable>
            );
          })}
        </View>
      ) : (
        <View style={styles.calendar}>
          <View style={styles.weekRow}>
            {WEEKDAYS.map((d, i) => (
              <View key={`${d}-${i}`} style={styles.gridCell}>
                <ThemedText style={styles.weekday}>{d}</ThemedText>
              </View>
            ))}
          </View>
          {weeks.map((row, ri) => (
            <View key={`week-${ri}`} style={styles.weekRow}>
              {row.map((dateIso, ci) => {
                if (!dateIso) {
                  return <View key={`empty-${ri}-${ci}`} style={styles.gridCell} />;
                }
                const rating = ratingFor(dateIso);
                const color =
                  rating === 'none' ? null : FEEDING_RATING_COLORS[rating];
                const selected = dateIso === selectedDate;
                const isToday = dateIso === today;
                const future = dateIso > today;

                return (
                  <Pressable
                    key={dateIso}
                    disabled={future}
                    onPress={() => onSelectDate(dateIso)}
                    style={styles.gridCell}>
                    <DateCircle
                      label={String(Number(dateIso.slice(8)))}
                      ratingColor={color}
                      selected={selected}
                      isToday={isToday}
                      muted={future}
                      textColor={textColor}
                      accent={tint}
                    />
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      )}

      <View style={styles.legend}>
        {(
          legendItems ??
          ([
            { key: 'under', label: 'Under' },
            { key: 'okay', label: 'Okay' },
            { key: 'good', label: 'Good' },
            { key: 'over', label: 'Over' },
            { key: 'over_severe', label: 'Very over' },
          ] as const)
        ).map(({ key, label }) => (
          <View key={key} style={styles.legendItem}>
            <View
              style={[
                styles.legendRing,
                { borderColor: FEEDING_RATING_COLORS[key] },
              ]}
            />
            <ThemedText style={styles.legendText}>{label}</ThemedText>
          </View>
        ))}
      </View>
      <ThemedText style={styles.legendNote}>
        {legendNote ??
          `Circle color vs daily target${
            dailyTarget > 0 ? ` (${dailyTarget} ${valueUnit})` : ''
          }. Purple darkens as the day goes further over.`}
      </ThemedText>

      <View style={styles.footer}>
        {mode === 'year' ? (
          <Pressable onPress={() => setMode('month')}>
            <ThemedText type="defaultSemiBold" style={{ color: tint }}>
              Back to month
            </ThemedText>
          </Pressable>
        ) : (
          <Pressable onPress={() => onSelectDate(today)}>
            <ThemedText type="defaultSemiBold" style={{ color: tint }}>
              Today
            </ThemedText>
          </Pressable>
        )}
        {onClose ? (
          <Pressable onPress={onClose}>
            <ThemedText type="defaultSemiBold" style={{ color: tint }}>
              Done
            </ThemedText>
          </Pressable>
        ) : null}
      </View>

      {loggedDates.has(selectedDate) ? (
        <ThemedText style={styles.selectedHint}>
          Selected: {FEEDING_RATING_LABELS[ratingFor(selectedDate)]} (
          {caloriesByDate[selectedDate] ?? 0} {valueUnit})
        </ThemedText>
      ) : null}
    </View>
  );
}

const CIRCLE = 36;

const styles = StyleSheet.create({
  wrap: {
    padding: 16,
    borderRadius: 14,
    backgroundColor: '#fff',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0,0,0,0.12)',
    marginBottom: 16,
    gap: 14,
  },
  wrapDark: {
    backgroundColor: '#1c1c1e',
    borderColor: 'rgba(255,255,255,0.12)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  arrow: { padding: 6 },
  titleBtn: { alignItems: 'center' },
  title: { fontSize: 17 },
  yearHint: { fontSize: 12, marginTop: 2 },
  calendar: {
    gap: 2,
  },
  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  gridCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    minHeight: 44,
  },
  weekday: {
    fontSize: 12,
    fontWeight: '600',
    opacity: 0.45,
  },
  dateCircle: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNum: {
    fontSize: 15,
    fontWeight: '600',
  },
  yearGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  monthCell: {
    width: '33.333%',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 8,
    borderRadius: 10,
  },
  monthName: {
    fontSize: 14,
    fontWeight: '600',
  },
  monthDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendRing: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2.5,
  },
  legendText: {
    fontSize: 11,
    opacity: 0.8,
  },
  legendNote: {
    fontSize: 12,
    opacity: 0.65,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  selectedHint: {
    fontSize: 13,
    opacity: 0.8,
    textAlign: 'center',
  },
});
