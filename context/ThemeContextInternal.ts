import { createContext } from 'react';

export type ColorScheme = 'light' | 'dark';

export interface ThemeContextValue {
  colorScheme: ColorScheme;
  setColorScheme: (scheme: ColorScheme) => void;
  toggleColorScheme: () => void;
  isReady: boolean;
}

/** Shared context object so hooks can read without a circular import. */
export const ThemeContext = createContext<ThemeContextValue | null>(null);
