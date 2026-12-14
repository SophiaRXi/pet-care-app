import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme as useSystemColorScheme } from 'react-native';

import { ThemeContext, type ThemeContextValue } from '@/context/ThemeContextInternal';
import { storageGetItem, storageSetItem } from '@/lib/storage';

export type ColorScheme = 'light' | 'dark';

const STORAGE_KEY = 'theme-preference';

export function ThemePreferenceProvider({ children }: { children: React.ReactNode }) {
  const system = useSystemColorScheme();
  const [colorScheme, setSchemeState] = useState<ColorScheme>(system === 'dark' ? 'dark' : 'light');
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void storageGetItem(STORAGE_KEY).then((stored) => {
      if (cancelled) return;
      if (stored === 'light' || stored === 'dark') {
        setSchemeState(stored);
      }
      setIsReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const setColorScheme = useCallback((scheme: ColorScheme) => {
    setSchemeState(scheme);
    void storageSetItem(STORAGE_KEY, scheme);
  }, []);

  const toggleColorScheme = useCallback(() => {
    setSchemeState((prev) => {
      const next: ColorScheme = prev === 'dark' ? 'light' : 'dark';
      void storageSetItem(STORAGE_KEY, next);
      return next;
    });
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({ colorScheme, setColorScheme, toggleColorScheme, isReady }),
    [colorScheme, setColorScheme, toggleColorScheme, isReady]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemePreference() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useThemePreference must be used within ThemePreferenceProvider');
  }
  return ctx;
}
