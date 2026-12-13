import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import {
  formatDayLabel,
  localDateIso,
  shiftDateIso,
} from '@/lib/dates';
import {
  FEEDING_RATING_COLORS,
  feedingRatingForDay,
} from '@/lib/feeding-rating';

const CIRCLE = 36;

export function DayNavigator({
  selectedDate,
  onChange,
  caloriesByDate,
  loggedDates,
  dailyTarget,
  onOpenCalendar,
}: {
  selectedDate: string;
  onChange: (dateIso: string) => void;
  caloriesByDate?: Record<string, number>;
  loggedDates?: Set<string>;
  dailyTarget?: number;
  onOpenCalendar?: () => void;
}) {
  const colorScheme = useColorScheme();
  const tint = Colors[colorScheme ?? 'light'].tint;
  const isDark = (colorScheme ?? 'light') === 'dark';
  const today = localDateIso();
  const canGoForward = selectedDate < today;
  const textColor = isDark ? '#ECEDEE' : '#11181C';

  const weekStart = shiftDateIso(selectedDate, -3);
  const weekDays = Array.from({ length: 7 }, (_, i) => shiftDateIso(weekStart, i));

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Pressable
          onPress={() => onChange(shiftDateIso(selectedDate, -1))}
          hitSlop={10}
          style={styles.arrow}>
          <IconSymbol name="chevron.left" size={22} color={tint} />
        </Pressable>
        <View style={styles.center}>
          <ThemedText type="defaultSemiBold" style={styles.title}>
            {formatDayLabel(selectedDate)}
          </ThemedText>
          <ThemedText style={styles.sub}>{selectedDate}</ThemedText>
        </View>
        <Pressable
          onPress={() => canGoForward && onChange(shiftDateIso(selectedDate, 1))}
          hitSlop={10}
          style={[styles.arrow, { opacity: canGoForward ? 1 : 0.3 }]}
          disabled={!canGoForward}>
          <IconSymbol name="chevron.right" size={22} color={tint} />
        </Pressable>
      </View>

      <View style={styles.week}>
        {weekDays.map((day) => {
          const selected = day === selectedDate;
          const isToday = day === today;
          const future = day > today;
          const hasLog = loggedDates?.has(day) ?? false;
          const rating = feedingRatingForDay(
            caloriesByDate?.[day] ?? 0,
            dailyTarget ?? 0,
            hasLog
          );
          const ratingColor =
            rating === 'none' ? null : FEEDING_RATING_COLORS[rating];

          return (
            <Pressable
              key={day}
              disabled={future}
              onPress={() => onChange(day)}
              style={[styles.dayCell, future && { opacity: 0.35 }]}>
              <View
                style={[
                  styles.dateCircle,
                  ratingColor
                    ? { borderColor: ratingColor, borderWidth: 2.5 }
                    : isToday
                      ? { borderColor: tint, borderWidth: 1.5 }
                      : { borderColor: 'transparent', borderWidth: 2.5 },
                  selected && {
                    backgroundColor: tint,
                    borderColor: ratingColor ?? tint,
                  },
                ]}>
                <ThemedText
                  style={[
                    styles.dayNum,
                    { color: selected ? '#fff' : textColor },
                  ]}>
                  {Number(day.slice(8))}
                </ThemedText>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.actions}>
        {selectedDate !== today ? (
          <Pressable onPress={() => onChange(today)} style={styles.todayBtn}>
            <ThemedText type="defaultSemiBold" style={{ color: tint }}>
              Jump to today
            </ThemedText>
          </Pressable>
        ) : (
          <View />
        )}
        {onOpenCalendar ? (
          <Pressable onPress={onOpenCalendar} style={styles.calBtn}>
            <IconSymbol name="calendar" size={18} color={tint} />
            <ThemedText type="defaultSemiBold" style={{ color: tint }}>
              Full calendar
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: 16,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  arrow: {
    padding: 8,
  },
  center: {
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
  },
  sub: {
    fontSize: 13,
    opacity: 0.65,
    marginTop: 2,
  },
  week: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dayCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  dateCircle: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNum: {
    fontSize: 14,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  todayBtn: {
    paddingVertical: 6,
  },
  calBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
  },
});
