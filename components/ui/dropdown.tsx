import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
  type NativeSyntheticEvent,
  type TextInputKeyPressEventData,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

interface DropdownOption {
  value: string;
  label: string;
}

interface DropdownProps {
  options: DropdownOption[];
  value: string;
  onSelect: (value: string) => void;
  placeholder?: string;
}

export function Dropdown({ options, value, onSelect, placeholder = 'Select...' }: DropdownProps) {
  const colorScheme = useColorScheme();
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightIndex, setHighlightIndex] = useState(0);
  const inputRef = useRef<TextInput>(null);

  const colors = Colors[colorScheme ?? 'light'];
  const isDark = (colorScheme ?? 'light') === 'dark';
  const selected = options.find((o) => o.value === value);
  const displayText = selected?.label ?? placeholder;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    const starts: DropdownOption[] = [];
    const contains: DropdownOption[] = [];
    for (const option of options) {
      const label = option.label.toLowerCase();
      if (label.startsWith(q) || option.value.toLowerCase().startsWith(q)) {
        starts.push(option);
      } else if (label.includes(q) || option.value.toLowerCase().includes(q)) {
        contains.push(option);
      }
    }
    return [...starts, ...contains];
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    const current = Math.max(
      0,
      options.findIndex((o) => o.value === value)
    );
    setHighlightIndex(current >= 0 ? current : 0);
    const focusId = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(focusId);
  }, [open, options, value]);

  useEffect(() => {
    if (!open) return;
    setHighlightIndex((prev) => {
      if (filtered.length === 0) return 0;
      return Math.min(prev, filtered.length - 1);
    });
  }, [filtered, open]);

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  const choose = (next: string) => {
    onSelect(next);
    close();
  };

  const chooseHighlighted = () => {
    const item = filtered[highlightIndex];
    if (item) choose(item.value);
  };

  const onSearchKeyPress = (e: NativeSyntheticEvent<TextInputKeyPressEventData>) => {
    const key = e.nativeEvent.key;
    if (key === 'ArrowDown') {
      e.preventDefault?.();
      if (filtered.length === 0) return;
      setHighlightIndex((i) => Math.min(filtered.length - 1, i + 1));
      return;
    }
    if (key === 'ArrowUp') {
      e.preventDefault?.();
      if (filtered.length === 0) return;
      setHighlightIndex((i) => Math.max(0, i - 1));
      return;
    }
    if (key === 'Enter') {
      e.preventDefault?.();
      chooseHighlighted();
      return;
    }
    if (key === 'Escape') {
      e.preventDefault?.();
      close();
    }
  };

  const onChangeQuery = (text: string) => {
    setQuery(text);
    const q = text.trim().toLowerCase();
    if (!q) {
      const current = options.findIndex((o) => o.value === value);
      setHighlightIndex(current >= 0 ? current : 0);
      return;
    }
    // Filtered list puts starts-with matches first; highlight the top hit.
    setHighlightIndex(0);
  };

  const highlightBg = isDark ? 'rgba(27, 161, 133, 0.3)' : 'rgba(22, 160, 133, 0.15)';

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={[
          styles.trigger,
          {
            backgroundColor: isDark ? '#252628' : '#f5f5f5',
            borderColor: isDark ? '#3d3d3d' : '#ddd',
          },
        ]}>
        <ThemedText style={styles.triggerText}>{displayText}</ThemedText>
        <ThemedText style={styles.chevron}>▼</ThemedText>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
        <Pressable style={styles.overlay} onPress={close}>
          <ThemedView
            style={[styles.modalContent, { width: Math.min(width - 48, 320) }]}
            onStartShouldSetResponder={() => true}>
            <ThemedText type="subtitle" style={styles.modalTitle}>
              Select option
            </ThemedText>
            <TextInput
              ref={inputRef}
              value={query}
              onChangeText={onChangeQuery}
              onKeyPress={onSearchKeyPress}
              placeholder="Type to find…"
              placeholderTextColor={colors.textSecondary}
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="done"
              blurOnSubmit={false}
              onSubmitEditing={chooseHighlighted}
              style={[
                styles.search,
                {
                  backgroundColor: isDark ? '#1a1a1c' : '#fff',
                  borderColor: isDark ? '#3d3d3d' : '#ddd',
                  color: colors.text,
                },
              ]}
            />
            {Platform.OS === 'web' ? (
              <ThemedText style={styles.keyboardHint}>
                Type to jump · ↑↓ to move · Enter to select
              </ThemedText>
            ) : null}
            <FlatList
              data={filtered}
              keyExtractor={(item) => item.value}
              style={styles.list}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                <View style={styles.empty}>
                  <ThemedText style={{ opacity: 0.7 }}>No matches</ThemedText>
                </View>
              }
              renderItem={({ item, index }) => {
                const isSelected = value === item.value;
                const isHighlighted = index === highlightIndex;
                return (
                  <Pressable
                    onPress={() => choose(item.value)}
                    onHoverIn={
                      Platform.OS === 'web' ? () => setHighlightIndex(index) : undefined
                    }
                    style={[
                      styles.option,
                      {
                        backgroundColor: isHighlighted
                          ? highlightBg
                          : isSelected
                            ? isDark
                              ? 'rgba(255,255,255,0.06)'
                              : 'rgba(0,0,0,0.04)'
                            : 'transparent',
                      },
                    ]}>
                    <ThemedText
                      style={[
                        styles.optionText,
                        (isHighlighted || isSelected) && {
                          fontWeight: '600',
                          color: colors.tint,
                        },
                      ]}>
                      {item.label}
                    </ThemedText>
                  </Pressable>
                );
              }}
            />
            <Pressable onPress={close} style={styles.cancelBtn}>
              <ThemedText style={{ color: colors.tint, fontWeight: '600' }}>Cancel</ThemedText>
            </Pressable>
          </ThemedView>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 2,
    minHeight: 52,
  },
  triggerText: {
    fontSize: 16,
  },
  chevron: {
    fontSize: 12,
    opacity: 0.6,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    maxHeight: 440,
    borderRadius: 16,
    padding: 16,
  },
  modalTitle: {
    marginBottom: 12,
  },
  search: {
    borderWidth: 2,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 6,
  },
  keyboardHint: {
    fontSize: 12,
    opacity: 0.65,
    marginBottom: 8,
  },
  list: {
    maxHeight: 260,
  },
  option: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginBottom: 4,
  },
  optionText: {
    fontSize: 16,
  },
  empty: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  cancelBtn: {
    padding: 14,
    alignItems: 'center',
    marginTop: 12,
  },
});
