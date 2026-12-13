import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupportedStorage } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import 'react-native-url-polyfill/auto';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

function getSupabaseConfigError(): string | null {
  if (!supabaseUrl || !supabaseAnonKey) {
    return 'Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to your .env file.';
  }
  if (!supabaseUrl.includes('.supabase.co') || supabaseUrl.includes('/rest/')) {
    return 'EXPO_PUBLIC_SUPABASE_URL should look like https://YOUR_PROJECT.supabase.co (no /rest/v1).';
  }
  if (supabaseAnonKey.startsWith('sb_secret_') || supabaseAnonKey.startsWith('sb_service')) {
    return 'You pasted a secret key. Use the publishable/anon key instead (starts with sb_publishable_ or eyJ). Never put secret keys in the app.';
  }
  if (
    supabaseAnonKey.startsWith('http') ||
    supabaseAnonKey.includes('YOUR_PUBLIC') ||
    supabaseAnonKey.includes('PASTE_')
  ) {
    return 'EXPO_PUBLIC_SUPABASE_ANON_KEY looks invalid. Paste the anon or publishable key from Supabase → Project Settings → API Keys.';
  }
  if (
    !(
      supabaseAnonKey.startsWith('eyJ') ||
      supabaseAnonKey.startsWith('sb_publishable_') ||
      supabaseAnonKey.startsWith('sb_publi')
    )
  ) {
    return 'EXPO_PUBLIC_SUPABASE_ANON_KEY must be the anon/publishable key (starts with eyJ or sb_publishable_).';
  }
  return null;
}

export const supabaseConfigError = getSupabaseConfigError();
export const isSupabaseConfigured = supabaseConfigError == null;

const memoryStore = new Map<string, string>();

/** Safe storage for SSR (no window) + web/native. */
const authStorage: SupportedStorage = {
  getItem: async (key) => {
    if (typeof window === 'undefined') {
      return memoryStore.get(key) ?? null;
    }
    try {
      return await AsyncStorage.getItem(key);
    } catch {
      return memoryStore.get(key) ?? null;
    }
  },
  setItem: async (key, value) => {
    if (typeof window === 'undefined') {
      memoryStore.set(key, value);
      return;
    }
    try {
      await AsyncStorage.setItem(key, value);
    } catch {
      memoryStore.set(key, value);
    }
  },
  removeItem: async (key) => {
    if (typeof window === 'undefined') {
      memoryStore.delete(key);
      return;
    }
    try {
      await AsyncStorage.removeItem(key);
    } catch {
      memoryStore.delete(key);
    }
  },
};

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder',
  {
    auth: {
      storage: authStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: Platform.OS === 'web' && typeof window !== 'undefined',
      flowType: 'pkce',
    },
  }
);
