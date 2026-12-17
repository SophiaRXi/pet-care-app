// Fallback for using MaterialIcons on Android and web.

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SymbolWeight, SymbolViewProps } from 'expo-symbols';
import { ComponentProps } from 'react';
import { OpaqueColorValue, StyleSheet, type StyleProp, type TextStyle } from 'react-native';

type IconSymbolName = keyof typeof MAPPING;

/**
 * Add your SF Symbols to Material Icons mappings here.
 * - see Material Icons in the [Icons Directory](https://icons.expo.fyi).
 * - see SF Symbols in the [SF Symbols](https://developer.apple.com/sf-symbols/) app.
 */
const MAPPING: Partial<Record<string, ComponentProps<typeof MaterialIcons>['name']>> = {
  'house.fill': 'home',
  'paperplane.fill': 'send',
  'chevron.left.forwardslash.chevron.right': 'code',
  'chevron.right': 'chevron-right',
  'fork.knife': 'restaurant',
  'heart.fill': 'favorite',
  'calendar': 'event',
  'dollarsign': 'attach-money',
  'plus': 'add',
  'info.circle.fill': 'info',
  'stethoscope': 'medical-services',
  'lightbulb.fill': 'lightbulb',
  'trash': 'delete',
  'chevron.left': 'chevron-left',
  'moon.fill': 'dark-mode',
  'sun.max.fill': 'light-mode',
  'person.fill': 'person',
  'pawprint.fill': 'pets',
  'ellipsis': 'more-horiz',
  'figure.walk': 'directions-walk',
  'pencil': 'edit',
  sparkles: 'auto-awesome',
};

/**
 * An icon component that uses native SF Symbols on iOS, and Material Icons on Android and web.
 * This ensures a consistent look across platforms, and optimal resource usage.
 * Icon `name`s are based on SF Symbols and require manual mapping to Material Icons.
 */
export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
  weight?: SymbolWeight;
}) {
  const flatStyle = style ? StyleSheet.flatten(style) : undefined;
  return <MaterialIcons color={color} size={size} name={MAPPING[name] ?? 'help-outline'} style={flatStyle} />;
}
