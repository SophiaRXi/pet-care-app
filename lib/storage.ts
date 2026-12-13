import AsyncStorage from '@react-native-async-storage/async-storage';

const memoryStore = new Map<string, string>();

export async function storageGetItem(key: string): Promise<string | null> {
  if (typeof window === 'undefined') {
    return memoryStore.get(key) ?? null;
  }
  try {
    return await AsyncStorage.getItem(key);
  } catch {
    return memoryStore.get(key) ?? null;
  }
}

export async function storageSetItem(key: string, value: string): Promise<void> {
  if (typeof window === 'undefined') {
    memoryStore.set(key, value);
    return;
  }
  try {
    await AsyncStorage.setItem(key, value);
  } catch {
    memoryStore.set(key, value);
  }
}

export async function storageRemoveItem(key: string): Promise<void> {
  if (typeof window === 'undefined') {
    memoryStore.delete(key);
    return;
  }
  try {
    await AsyncStorage.removeItem(key);
  } catch {
    memoryStore.delete(key);
  }
}
