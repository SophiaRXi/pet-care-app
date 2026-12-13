import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';

import { AuthProvider } from '@/context/AuthContext';
import { CareLogsProvider } from '@/context/CareLogsContext';
import { PetProvider } from '@/context/PetContext';
import { useColorScheme } from '@/hooks/use-color-scheme';

export const unstable_settings = {
  anchor: 'index',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AuthProvider>
        <PetProvider>
          <CareLogsProvider>
            <Stack>
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Screen name="pet/[id]" options={{ headerShown: false }} />
              <Stack.Screen name="add-pet" options={{ title: 'Add Pet', presentation: 'modal' }} />
              <Stack.Screen
                name="edit-pet/[id]"
                options={{ title: 'Edit Pet', presentation: 'modal' }}
              />
              <Stack.Screen name="sign-in" options={{ title: 'Sign In', presentation: 'modal' }} />
              <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
              <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
            </Stack>
            <StatusBar style="auto" />
          </CareLogsProvider>
        </PetProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
