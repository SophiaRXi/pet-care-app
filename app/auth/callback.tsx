import { Redirect } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export default function AuthCallbackScreen() {
  useEffect(() => {
    if (!isSupabaseConfigured) return;

    // Web PKCE: exchange code from URL if present
    const url = typeof window !== 'undefined' ? window.location.href : '';
    if (!url) return;

    const parsed = new URL(url);
    const code = parsed.searchParams.get('code');
    if (code) {
      void supabase.auth.exchangeCodeForSession(code);
    }
  }, []);

  return (
    <ThemedView style={styles.container}>
      <ActivityIndicator size="large" />
      <ThemedText style={styles.text}>Finishing sign-in…</ThemedText>
      <Redirect href="/" />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  text: {
    opacity: 0.8,
  },
});
