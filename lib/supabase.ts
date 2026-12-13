import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupportedStorage } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import 'react-native-url-polyfill/auto';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const isSupabaseConfigured =
  Boolean(supabaseUrl) &&
  Boolean(supabaseAnonKey) &&
  supabaseUrl.includes('.supabase.co') &&
  !supabaseUrl.includes('YOUR_PROJECT') &&
  !supabaseUrl.includes('/rest/') &&
  !supabaseAnonKey.includes('YOUR_PUBLIC') &&
  !supabaseAnonKey.includes('PASTE_') &&
  !supabaseAnonKey.startsWith('http') &&
  (supabaseAnonKey.startsWith('eyJ') ||
    supabaseAnonKey.startsWith('sb_publishable_') ||
    supabaseAnonKey.startsWith('sb_publi'));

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
