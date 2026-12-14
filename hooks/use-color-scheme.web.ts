import { useContext, useEffect, useState } from 'react';
import { useColorScheme as useSystemColorScheme } from 'react-native';

import { ThemeContext } from '@/context/ThemeContextInternal';

/**
 * Web needs a client hydration pass so SSR/static render stays stable.
 */
export function useColorScheme(): 'light' | 'dark' {
  const ctx = useContext(ThemeContext);
  const system = useSystemColorScheme();
  const [hasHydrated, setHasHydrated] = useState(false);

  useEffect(() => {
    setHasHydrated(true);
  }, []);

  if (ctx) return ctx.colorScheme;
  if (!hasHydrated) return 'light';
  return system === 'dark' ? 'dark' : 'light';
}
