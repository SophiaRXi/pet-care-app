import { PropsWithChildren, useState } from 'react';
import { Platform, StyleSheet, TouchableOpacity } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export function Collapsible({ children, title }: PropsWithChildren & { title: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const theme = useColorScheme() ?? 'light';
  const iconColor = theme === 'light' ? Colors.light.icon : Colors.dark.icon;

  return (
    <ThemedView>
      <TouchableOpacity
        style={styles.heading}
        onPress={() => setIsOpen((value) => !value)}
        activeOpacity={0.8}>
        {Platform.OS === 'web' ? (
          <ThemedText style={styles.chevronWeb}>{isOpen ? '▼' : '▶'}</ThemedText>
        ) : (
          <IconSymbol
            name="chevron.right"
            size={18}
            color={iconColor}
            style={StyleSheet.flatten([styles.chevronIcon, { transform: [{ rotate: isOpen ? '90deg' : '0deg' }] }])}
          />
        )}

        <ThemedText type="defaultSemiBold">{title}</ThemedText>
      </TouchableOpacity>
      {isOpen && <ThemedView style={styles.content}>{children}</ThemedView>}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  chevronIcon: {
    transform: [{ rotate: '0deg' }],
  },
  chevronWeb: {
    fontSize: 12,
    marginRight: 4,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  content: {
    marginTop: 6,
    marginLeft: 24,
  },
});
