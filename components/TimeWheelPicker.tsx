import { useEffect, useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import {
  from12h,
  hmTo12h,
  type DayPeriod,
} from '@/lib/dates';

const ITEM_H = 40;
const VISIBLE = 3;
const PAD = Math.floor(VISIBLE / 2) * ITEM_H;
const WEB_SETTLE_MS = 120;

const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);
const MINUTES = Array.from({ length: 60 }, (_, i) => i);
const PERIODS: DayPeriod[] = ['AM', 'PM'];

function indexFromOffset(y: number, length: number) {
  const next = Math.round(y / ITEM_H);
  return Math.max(0, Math.min(length - 1, next));
}

function WheelColumn<T extends string | number>({
  items,
  value,
  onChange,
  formatLabel,
  accent,
  textColor,
  mutedColor,
}: {
  items: readonly T[];
  value: T;
  onChange: (v: T) => void;
  formatLabel?: (v: T) => string;
  accent: string;
  textColor: string;
  mutedColor: string;
}) {
  const ref = useRef<ScrollView>(null);
  const lastY = useRef(0);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrolling = useRef(false);
  const valueIndex = Math.max(0, items.indexOf(value));
  const [centerIndex, setCenterIndex] = useState(valueIndex);

  useEffect(() => {
    setCenterIndex(valueIndex);
    if (scrolling.current) return;
    const id = requestAnimationFrame(() => {
      ref.current?.scrollTo({ y: valueIndex * ITEM_H, animated: false });
    });
    return () => cancelAnimationFrame(id);
  }, [valueIndex]);

  useEffect(
    () => () => {
      if (settleTimer.current) clearTimeout(settleTimer.current);
    },
    [],
  );

  const commitOffset = (y: number, snap: boolean) => {
    const clamped = indexFromOffset(y, items.length);
    const selected = items[clamped]!;
    setCenterIndex(clamped);
    if (selected !== value) onChange(selected);
    if (snap) {
      ref.current?.scrollTo({ y: clamped * ITEM_H, animated: true });
    }
  };

  const scheduleCommit = (y: number) => {
    lastY.current = y;
    scrolling.current = true;
    setCenterIndex(indexFromOffset(y, items.length));
    if (settleTimer.current) clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => {
      commitOffset(lastY.current, true);
      scrolling.current = false;
    }, WEB_SETTLE_MS);
  };

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrolling.current = false;
    commitOffset(e.nativeEvent.contentOffset.y, true);
  };

  return (
    <View style={styles.wheelCol}>
      <View pointerEvents="none" style={[styles.selectionBand, { borderColor: accent }]} />
      <ScrollView
        ref={ref}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_H}
        decelerationRate="fast"
        nestedScrollEnabled
        scrollEventThrottle={16}
        onScroll={(e) => {
          const y = e.nativeEvent.contentOffset.y;
          lastY.current = y;
          setCenterIndex(indexFromOffset(y, items.length));
          if (Platform.OS === 'web') scheduleCommit(y);
        }}
        onMomentumScrollEnd={onScrollEnd}
        onScrollEndDrag={onScrollEnd}
        contentContainerStyle={{ paddingVertical: PAD }}>
        {items.map((item, i) => {
          const selected = i === centerIndex;
          return (
            <View key={String(item)} style={styles.wheelItem}>
              <ThemedText
                style={[
                  styles.wheelLabel,
                  {
                    color: selected ? textColor : mutedColor,
                    fontWeight: selected ? '700' : '500',
                    fontSize: selected ? 20 : 16,
                  },
                ]}>
                {formatLabel ? formatLabel(item) : String(item)}
              </ThemedText>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

type TimeWheelPickerProps = {
  value: string; // HH:MM 24h
  onChange: (hm: string) => void;
};

export function TimeWheelPicker({ value, onChange }: TimeWheelPickerProps) {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const parts = hmTo12h(value);

  const setPart = (next: Partial<typeof parts>) => {
    const hour = next.hour ?? parts.hour;
    const minute = next.minute ?? parts.minute;
    const period = next.period ?? parts.period;
    onChange(from12h(hour, minute, period));
  };

  return (
    <View
      style={[
        styles.wrap,
        {
          backgroundColor: colors.input,
          borderColor: colors.cardBorder,
        },
      ]}>
      <WheelColumn
        items={HOURS}
        value={parts.hour}
        onChange={(hour) => setPart({ hour })}
        accent={colors.tint}
        textColor={colors.text}
        mutedColor={colors.textSecondary}
      />
      <ThemedText style={[styles.colon, { color: colors.text }]}>:</ThemedText>
      <WheelColumn
        items={MINUTES}
        value={parts.minute}
        onChange={(minute) => setPart({ minute })}
        formatLabel={(m) => String(m).padStart(2, '0')}
        accent={colors.tint}
        textColor={colors.text}
        mutedColor={colors.textSecondary}
      />
      <WheelColumn
        items={PERIODS}
        value={parts.period}
        onChange={(period) => setPart({ period })}
        accent={colors.tint}
        textColor={colors.text}
        mutedColor={colors.textSecondary}
      />
      {Platform.OS === 'web' ? (
        <ThemedText style={[styles.webHint, { color: colors.textSecondary }]}>
          Scroll to set
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderRadius: 14,
    height: ITEM_H * VISIBLE,
    overflow: 'hidden',
    position: 'relative',
    gap: 4,
    paddingHorizontal: 8,
  },
  wheelCol: {
    flex: 1,
    maxWidth: 88,
    height: ITEM_H * VISIBLE,
    position: 'relative',
  },
  selectionBand: {
    position: 'absolute',
    left: 4,
    right: 4,
    top: PAD,
    height: ITEM_H,
    borderRadius: 10,
    borderWidth: 1.5,
    zIndex: 1,
  },
  wheelItem: {
    height: ITEM_H,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wheelLabel: {
    textAlign: 'center',
  },
  colon: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 2,
  },
  webHint: {
    position: 'absolute',
    right: 10,
    bottom: 6,
    fontSize: 10,
  },
});
