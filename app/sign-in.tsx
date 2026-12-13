import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { supabaseConfigError } from '@/lib/supabase';

export default function SignInScreen() {
  const colorScheme = useColorScheme();
  const tint = Colors[colorScheme ?? 'light'].tint;
  const { signInWithGoogle, isConfigured, isLoading } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onGooglePress = async () => {
    setError(null);
    setBusy(true);
    const result = await signInWithGoogle();
    setBusy(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    router.replace('/');
  };

  return (
    <ThemedView style={styles.container}>
      <View style={styles.hero}>
        <ThemedText type="title" style={styles.brand}>
          Pet Care
        </ThemedText>
        <ThemedText style={styles.subtitle}>
          Track feeding, care reminders, and budgets for every pet — signed in and synced.
        </ThemedText>
      </View>

      <View style={styles.card}>
        {!isConfigured && (
          <ThemedView style={styles.warning}>
            <ThemedText style={styles.warningTitle}>Setup needed</ThemedText>
            <ThemedText style={styles.warningBody}>
              {supabaseConfigError ??
                'Add your Supabase URL and anon key to a `.env` file, then enable Google in Supabase Auth.'}{' '}
              You can still continue without signing in for now.
            </ThemedText>
          </ThemedView>
        )}

        <Pressable
          onPress={onGooglePress}
          disabled={busy || isLoading}
          style={[styles.googleBtn, { opacity: busy ? 0.7 : 1 }]}>
          {busy ? (
            <ActivityIndicator color="#111" />
          ) : (
            <ThemedText style={styles.googleText}>Continue with Google</ThemedText>
          )}
        </Pressable>

        {error && <ThemedText style={styles.error}>{error}</ThemedText>}

        <Pressable
          onPress={() => router.replace('/')}
          style={[styles.skipBtn, { borderColor: tint }]}>
          <ThemedText type="defaultSemiBold" style={{ color: tint }}>
            Continue without account
          </ThemedText>
        </Pressable>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  hero: {
    marginBottom: 32,
  },
  brand: {
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 17,
    lineHeight: 26,
    opacity: 0.85,
  },
  card: {
    gap: 14,
  },
  warning: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: 'rgba(243, 156, 18, 0.15)',
    gap: 6,
    marginBottom: 8,
  },
  warningTitle: {
    fontWeight: '700',
  },
  warningBody: {
    fontSize: 14,
    lineHeight: 20,
  },
  googleBtn: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#dadce0',
    borderRadius: 12,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleText: {
    color: '#111',
    fontSize: 16,
    fontWeight: '700',
  },
  skipBtn: {
    minHeight: 52,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: {
    color: '#c0392b',
    fontSize: 14,
  },
});
