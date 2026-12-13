import { useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  useWindowDimensions,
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

  const colors = Colors[colorScheme ?? 'light'];
  const selected = options.find((o) => o.value === value);
  const displayText = selected?.label ?? placeholder;

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={[
          styles.trigger,
          {
            backgroundColor: (colorScheme ?? 'light') === 'dark' ? '#252628' : '#f5f5f5',
            borderColor: (colorScheme ?? 'light') === 'dark' ? '#3d3d3d' : '#ddd',
          },
        ]}>
        <ThemedText style={styles.triggerText}>{displayText}</ThemedText>
        <ThemedText style={styles.chevron}>▼</ThemedText>
      </Pressable>

      <Modal visible={open} transparent animationType="fade">
        <Pressable style={styles.overlay} onPress={() => setOpen(false)}>
          <ThemedView
            style={[styles.modalContent, { width: Math.min(width - 48, 320) }]}
            onStartShouldSetResponder={() => true}>
            <ThemedText type="subtitle" style={styles.modalTitle}>Select option</ThemedText>
            <FlatList
              data={options}
              keyExtractor={(item) => item.value}
              style={styles.list}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => {
                    onSelect(item.value);
                    setOpen(false);
                  }}
                  style={[
                    styles.option,
                    {
                      backgroundColor: value === item.value
                        ? ((colorScheme ?? 'light') === 'dark' ? 'rgba(27, 161, 133, 0.3)' : 'rgba(22, 160, 133, 0.15)')
                        : 'transparent',
                    },
                  ]}>
                  <ThemedText
                    style={[
                      styles.optionText,
                      value === item.value && { fontWeight: '600', color: colors.tint },
                    ]}>
                    {item.label}
                  </ThemedText>
                </Pressable>
              )}
            />
            <Pressable onPress={() => setOpen(false)} style={styles.cancelBtn}>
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
    maxHeight: 400,
    borderRadius: 16,
    padding: 16,
  },
  modalTitle: {
    marginBottom: 12,
  },
  list: {
    maxHeight: 280,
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
  cancelBtn: {
    padding: 14,
    alignItems: 'center',
    marginTop: 12,
  },
});
