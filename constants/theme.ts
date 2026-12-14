/**
 * App palette for light and dark modes.
 */

import { Platform } from 'react-native';

const accentLight = '#6C5CE7';
const accentDark = '#A78BFA';

export const Colors = {
  light: {
    text: '#0F172A',
    textSecondary: '#64748B',
    background: '#F1F5F9',
    backgroundElevated: '#FFFFFF',
    card: 'rgba(255,255,255,0.92)',
    cardBorder: 'rgba(15,23,42,0.08)',
    input: '#F8FAFC',
    tint: accentLight,
    tintSoft: 'rgba(108,92,231,0.12)',
    icon: '#64748B',
    tabIconDefault: '#94A3B8',
    tabIconSelected: accentLight,
    danger: '#E11D48',
    success: '#059669',
    overlay: 'rgba(15,23,42,0.04)',
  },
  dark: {
    text: '#F8FAFC',
    textSecondary: '#94A3B8',
    background: '#0B0F19',
    backgroundElevated: '#121826',
    card: 'rgba(24,31,48,0.92)',
    cardBorder: 'rgba(255,255,255,0.08)',
    input: '#0F1524',
    tint: accentDark,
    tintSoft: 'rgba(167,139,250,0.16)',
    icon: '#94A3B8',
    tabIconDefault: '#64748B',
    tabIconSelected: accentDark,
    danger: '#FB7185',
    success: '#34D399',
    overlay: 'rgba(255,255,255,0.04)',
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "'Manrope', 'Segoe UI', system-ui, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'Manrope', 'SF Pro Rounded', system-ui, sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  },
});
