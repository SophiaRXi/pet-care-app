import { router, Tabs, useLocalSearchParams } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable } from 'react-native';

import { HapticTab } from '@/components/haptic-tab';
import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { CurrentPetIdProvider } from '@/context/CurrentPetContext';
import { usePets } from '@/context/PetContext';
import { useColorScheme } from '@/hooks/use-color-scheme';

function PetsBackButton() {
  const colorScheme = useColorScheme();
  const tint = Colors[colorScheme ?? 'light'].tint;

  return (
    <Pressable
      onPress={() => router.replace('/')}
      hitSlop={10}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 2, paddingLeft: 4, paddingRight: 8 }}>
      <IconSymbol name="chevron.left" size={22} color={tint} />
      <ThemedText type="defaultSemiBold" style={{ color: tint }}>
        Pets
      </ThemedText>
    </Pressable>
  );
}

export default function PetTabsLayout() {
  const colorScheme = useColorScheme();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const petId = useMemo(() => {
    const raw = params.id;
    return Array.isArray(raw) ? raw[0] : raw;
  }, [params.id]);
  const { pets } = usePets();
  const pet = pets.find((p) => p.id === petId);
  const title = pet?.name ?? 'Pet';
  const tabParams = petId ? { id: petId } : undefined;

  return (
    <CurrentPetIdProvider petId={petId}>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
          headerShown: true,
          headerTitle: title,
          headerLeft: () => <PetsBackButton />,
          tabBarButton: HapticTab,
          tabBarLabelStyle: { fontSize: 11 },
        }}>
        <Tabs.Screen
          name="index"
          initialParams={tabParams}
          options={{
            title: 'Info',
            tabBarIcon: ({ color }) => (
              <IconSymbol size={24} name="info.circle.fill" color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="feedings"
          initialParams={tabParams}
          options={{
            title: 'Feedings',
            tabBarIcon: ({ color }) => <IconSymbol size={24} name="fork.knife" color={color} />,
          }}
        />
        <Tabs.Screen
          name="exercise"
          initialParams={tabParams}
          options={{
            title: 'Exercise',
            tabBarIcon: ({ color }) => <IconSymbol size={24} name="figure.walk" color={color} />,
          }}
        />
        <Tabs.Screen
          name="care"
          initialParams={tabParams}
          options={{
            title: 'Care',
            tabBarIcon: ({ color }) => <IconSymbol size={24} name="sparkles" color={color} />,
          }}
        />
        <Tabs.Screen
          name="vet"
          initialParams={tabParams}
          options={{
            title: 'Vet',
            tabBarIcon: ({ color }) => <IconSymbol size={24} name="stethoscope" color={color} />,
          }}
        />
        <Tabs.Screen
          name="budget"
          initialParams={tabParams}
          options={{
            title: 'Budget',
            tabBarIcon: ({ color }) => <IconSymbol size={24} name="dollarsign" color={color} />,
          }}
        />
        <Tabs.Screen
          name="suggestions"
          initialParams={tabParams}
          options={{
            title: 'Tips',
            tabBarIcon: ({ color }) => (
              <IconSymbol size={24} name="lightbulb.fill" color={color} />
            ),
          }}
        />
      </Tabs>
    </CurrentPetIdProvider>
  );
}
