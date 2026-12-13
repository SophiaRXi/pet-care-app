import { router, Tabs, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Pressable } from 'react-native';

import { HapticTab } from '@/components/haptic-tab';
import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { usePets } from '@/context/PetContext';
import { useColorScheme } from '@/hooks/use-color-scheme';

function PetsBackButton() {
  const colorScheme = useColorScheme();
  const tint = Colors[colorScheme ?? 'light'].tint;

  return (
    <Pressable
      onPress={() => {
        if (router.canGoBack()) router.back();
        else router.replace('/');
      }}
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
  const { id } = useLocalSearchParams<{ id: string }>();
  const { pets } = usePets();
  const pet = pets.find((p) => p.id === id);
  const title = pet?.name ?? 'Pet';

  return (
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
        options={{
          title: 'Info',
          tabBarIcon: ({ color }) => (
            <IconSymbol size={24} name="info.circle.fill" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="feedings"
        options={{
          title: 'Feedings',
          tabBarIcon: ({ color }) => <IconSymbol size={24} name="fork.knife" color={color} />,
        }}
      />
      <Tabs.Screen
        name="vet"
        options={{
          title: 'Vet',
          tabBarIcon: ({ color }) => <IconSymbol size={24} name="stethoscope" color={color} />,
        }}
      />
      <Tabs.Screen
        name="budget"
        options={{
          title: 'Budget',
          tabBarIcon: ({ color }) => <IconSymbol size={24} name="dollarsign" color={color} />,
        }}
      />
      <Tabs.Screen
        name="suggestions"
        options={{
          title: 'Tips',
          tabBarIcon: ({ color }) => (
            <IconSymbol size={24} name="lightbulb.fill" color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
