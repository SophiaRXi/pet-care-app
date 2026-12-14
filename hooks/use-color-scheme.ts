import { useContext } from 'react';
import { useColorScheme as useSystemColorScheme } from 'react-native';

import { ThemeContext } from '@/context/ThemeContextInternal';

/**
 * App color scheme. Prefers the manual theme toggle when available;
 * falls back to the system scheme outside the provider.
 */
export function useColorScheme(): 'light' | 'dark' {
  const ctx = useContext(ThemeContext);
  const system = useSystemColorScheme();
  if (ctx) return ctx.colorScheme;
  return system === 'dark' ? 'dark' : 'light';
}
