import { useMemo, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import {
  formatWeekRangeLabel,
  localDateIso,
  parseLocalDate,
  shiftWeekIso,
  startOfWeekIso,
} from '@/lib/dates';
import type { DayBucket, WeekSeries } from '@/lib/week-stats';
import { weekOverWeekChange } from '@/lib/week-stats';

const CHART_HEIGHT = 148;
const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

type WeeklyStatChartProps = {
  title: string;
  unit: string;
  /** Format the large average number */
  formatAverage?: (value: number) => string;
  buildWeek: (weekStartIso: string) => WeekSeries;
  accentColor?: string;
  emptyHint?: string;
};

function formatDefaultAverage(value: number) {
  if (value >= 100) return `${Math.round(value)}`;
  if (value >= 10) return value.toFixed(1).replace(/\.0$/, '');
  return value.toFixed(1).replace(/\.0$/, '');
}

function DashedAverageLine({
  top,
  color,
  width,
}: {
  top: number;
  color: string;
  width: number;
}) {
  const dashCount = Math.max(8, Math.floor(width / 10));
  return (
    <View pointerEvents="none" style={[styles.avgLineRow, { top, width }]}>
      {Array.from({ length: dashCount }).map((_, i) => (
        <View
          key={i}
          style={[
            styles.avgDash,
            {
              backgroundColor: color,
              opacity: i % 2 === 0 ? 0.95 : 0,
            },
          ]}
        />
      ))}
    </View>
  );
}

function StackedBar({
  day,
  maxValue,
  isFuture,
  isToday,
  barWidth,
}: {
  day: DayBucket;
  maxValue: number;
  isFuture: boolean;
  isToday: boolean;
  barWidth: number;
}) {
  const height =
    maxValue > 0 ? Math.max(day.total > 0 ? 4 : 0, (day.total / maxValue) * CHART_HEIGHT) : 0;

  return (
    <View style={[styles.barColumn, { width: barWidth }]}>
      <View style={styles.barTrack}>
        {day.total > 0 ? (
          <View style={[styles.barStack, { height, opacity: isFuture ? 0.35 : 1 }]}>
            {day.segments.map((seg) => {
              const segH = (seg.value / day.total) * height;
              return (
                <View
                  key={seg.key}
                  style={{
                    height: Math.max(segH, seg.value > 0 ? 2 : 0),
                    width: '100%',
                    backgroundColor: seg.color,
                  }}
                />
              );
            })}
          </View>
        ) : (
          <View
            style={[
              styles.emptyTick,
              {
                backgroundColor: isToday ? 'rgba(94,92,230,0.45)' : 'rgba(142,142,147,0.35)',
              },
            ]}
          />
        )}
      </View>
    </View>
  );
}

export function WeeklyStatChart({
  title,
  unit,
  formatAverage = formatDefaultAverage,
  buildWeek,
  accentColor = '#5E5CE6',
  emptyHint = 'Log activity this week to see your chart.',
}: WeeklyStatChartProps) {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const today = localDateIso();
  const thisWeekStart = startOfWeekIso(today);
  const [weekStart, setWeekStart] = useState(thisWeekStart);
  const [chartWidth, setChartWidth] = useState(0);

  const series = useMemo(() => buildWeek(weekStart), [buildWeek, weekStart]);
  const prevSeries = useMemo(
    () => buildWeek(shiftWeekIso(weekStart, -1)),
    [buildWeek, weekStart]
  );

  const delta = weekOverWeekChange(series.dailyAverage, prevSeries.dailyAverage);
  const canGoNext = weekStart < thisWeekStart;
  const isCurrentWeek = weekStart === thisWeekStart;

  const maxBar = Math.max(
    series.dailyAverage,
    ...series.days.map((d) => d.total),
    1
  );
  // Give headroom so average line isn't at the very top
  const chartMax = maxBar * 1.15;

  const avgTop =
    chartMax > 0
      ? CHART_HEIGHT - (series.dailyAverage / chartMax) * CHART_HEIGHT
      : CHART_HEIGHT;

  const onChartLayout = (e: LayoutChangeEvent) => {
    setChartWidth(e.nativeEvent.layout.width);
  };

  const barGap = 8;
  const barWidth =
    chartWidth > 0 ? Math.max(10, (chartWidth - barGap * 6) / 7) : 28;

  const legendKeys = useMemo(() => {
    const map = new Map<string, { label: string; color: string }>();
    for (const day of series.days) {
      for (const seg of day.segments) {
        if (!map.has(seg.key)) map.set(seg.key, { label: seg.label, color: seg.color });
      }
    }
    return [...map.entries()].map(([key, v]) => ({ key, ...v }));
  }, [series.days]);

  const weekLabel = isCurrentWeek
    ? 'This Week'
    : formatWeekRangeLabel(weekStart);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.cardBorder,
        },
      ]}>
      <View style={styles.headerRow}>
        <ThemedText style={[styles.kicker, { color: colors.textSecondary }]}>{title}</ThemedText>
        <View style={styles.weekNav}>
          <Pressable
            hitSlop={8}
            onPress={() => setWeekStart((w) => shiftWeekIso(w, -1))}
            style={styles.navBtn}>
            <IconSymbol name="chevron.left" size={18} color={colors.icon} />
          </Pressable>
          <ThemedText style={[styles.weekLabel, { color: colors.textSecondary }]}>
            {weekLabel}
          </ThemedText>
          <Pressable
            hitSlop={8}
            disabled={!canGoNext}
            onPress={() => setWeekStart((w) => shiftWeekIso(w, 1))}
            style={[styles.navBtn, !canGoNext && { opacity: 0.3 }]}>
            <IconSymbol name="chevron.right" size={18} color={colors.icon} />
          </Pressable>
        </View>
      </View>

      <ThemedText style={[styles.avgLabel, { color: colors.textSecondary }]}>
        Daily Average
      </ThemedText>
      <View style={styles.avgRow}>
        <ThemedText style={styles.avgValue}>
          {formatAverage(series.dailyAverage)}
          <ThemedText style={[styles.avgUnit, { color: colors.textSecondary }]}>
            {' '}
            {unit}
          </ThemedText>
        </ThemedText>
        {delta != null ? (
          <View
            style={[
              styles.deltaPill,
              {
                backgroundColor:
                  delta > 0
                    ? 'rgba(255,55,95,0.12)'
                    : delta < 0
                      ? 'rgba(48,209,88,0.12)'
                      : colors.overlay,
              },
            ]}>
            <ThemedText
              style={[
                styles.deltaText,
                {
                  color:
                    delta > 0 ? '#FF375F' : delta < 0 ? '#30D158' : colors.textSecondary,
                },
              ]}>
              {delta > 0 ? '↑' : delta < 0 ? '↓' : '→'} {Math.abs(Math.round(delta))}%
            </ThemedText>
          </View>
        ) : null}
      </View>
      <ThemedText style={[styles.deltaHint, { color: colors.textSecondary }]}>
        vs previous week
        {series.weekTotal > 0
          ? ` · ${formatAverage(series.weekTotal)} ${unit} total`
          : ''}
      </ThemedText>

      <View style={styles.chartBlock} onLayout={onChartLayout}>
        <View style={[styles.chartArea, { height: CHART_HEIGHT }]}>
          {series.dailyAverage > 0 && chartWidth > 0 ? (
            <DashedAverageLine top={avgTop} color={accentColor} width={chartWidth} />
          ) : null}
          <View style={styles.barsRow}>
            {series.days.map((day, i) => (
              <StackedBar
                key={day.dateIso}
                day={day}
                maxValue={chartMax}
                isFuture={day.dateIso > today}
                isToday={day.dateIso === today}
                barWidth={barWidth}
              />
            ))}
          </View>
        </View>
        <View style={styles.dayLabels}>
          {series.days.map((day, i) => {
            const isToday = day.dateIso === today;
            return (
              <View key={day.dateIso} style={{ width: barWidth, alignItems: 'center' }}>
                <ThemedText
                  style={[
                    styles.dayLabel,
                    {
                      color: isToday ? accentColor : colors.textSecondary,
                      fontWeight: isToday ? '700' : '500',
                    },
                  ]}>
                  {DAY_LABELS[parseLocalDate(day.dateIso).getDay()] ?? DAY_LABELS[i]}
                </ThemedText>
              </View>
            );
          })}
        </View>
      </View>

      {series.weekTotal === 0 ? (
        <ThemedText style={[styles.empty, { color: colors.textSecondary }]}>
          {emptyHint}
        </ThemedText>
      ) : legendKeys.length > 0 ? (
        <View style={styles.legend}>
          {legendKeys.map((item) => (
            <View key={item.key} style={styles.legendItem}>
              <View style={[styles.legendSwatch, { backgroundColor: item.color }]} />
              <ThemedText style={[styles.legendText, { color: colors.textSecondary }]}>
                {item.label}
              </ThemedText>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    gap: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  kicker: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  weekNav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  navBtn: {
    padding: 4,
  },
  weekLabel: {
    fontSize: 13,
    fontWeight: '600',
    minWidth: 72,
    textAlign: 'center',
  },
  avgLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  avgRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  avgValue: {
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -1,
    lineHeight: 40,
  },
  avgUnit: {
    fontSize: 17,
    fontWeight: '600',
  },
  deltaPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  deltaText: {
    fontSize: 13,
    fontWeight: '700',
  },
  deltaHint: {
    fontSize: 12,
    marginBottom: 14,
  },
  chartBlock: {
    width: '100%',
  },
  chartArea: {
    width: '100%',
    justifyContent: 'flex-end',
    position: 'relative',
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: '100%',
  },
  barColumn: {
    height: '100%',
    justifyContent: 'flex-end',
  },
  barTrack: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  barStack: {
    width: '70%',
    borderRadius: 6,
    overflow: 'hidden',
    flexDirection: 'column-reverse',
  },
  emptyTick: {
    width: '70%',
    height: 3,
    borderRadius: 2,
    marginBottom: 0,
  },
  avgLineRow: {
    position: 'absolute',
    left: 0,
    height: 2,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 2,
  },
  avgDash: {
    flex: 1,
    height: 2,
    borderRadius: 1,
  },
  dayLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  dayLabel: {
    fontSize: 12,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 14,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendSwatch: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  legendText: {
    fontSize: 12,
    fontWeight: '600',
  },
  empty: {
    marginTop: 12,
    fontSize: 13,
  },
});
