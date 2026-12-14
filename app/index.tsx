import { Href, Link, router } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddPetForm } from '@/components/AddPetForm';
import { AppHeader } from '@/components/AppHeader';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors, Fonts } from '@/constants/theme';
import { useCareLogs } from '@/context/CareLogsContext';
import { usePets } from '@/context/PetContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { Pet } from '@/types';

function standardMealFor(pet: Pet) {
  const hasStandard = pet.defaultServingCups != null && pet.defaultServingCups > 0;
  const calories =
    pet.defaultServingCalories ??
    (pet.defaultServingCups != null ? Math.round(pet.defaultServingCups * 350) : undefined);
  return { hasStandard, cups: pet.defaultServingCups, calories };
}

function notify(title: string, message: string) {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}

function PetCard({
  pet,
  todayCalories,
  onFeed,
  onDelete,
  feeding,
}: {
  pet: Pet;
  todayCalories: number;
  onFeed: () => void;
  onDelete: () => void;
  feeding: boolean;
}) {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const { hasStandard } = standardMealFor(pet);
  const progress =
    pet.dailyCalorieTarget > 0
      ? Math.min(1, todayCalories / pet.dailyCalorieTarget)
      : todayCalories > 0
        ? 1
        : 0;
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <View
      style={[
        styles.petCard,
        {
          backgroundColor: colors.card,
          borderColor: colors.cardBorder,
        },
      ]}>
      <Pressable
        onPress={() => router.push(`/pet/${pet.id}` as Href)}
        style={styles.petMain}
        accessibilityRole="button"
        accessibilityLabel={`Open ${pet.name}`}>
        <View style={[styles.petAvatar, { backgroundColor: colors.tintSoft }]}>
          <IconSymbol name="pawprint.fill" size={22} color={colors.tint} />
        </View>
        <View style={styles.petInfo}>
          <View style={styles.nameRow}>
            <ThemedText type="defaultSemiBold" style={styles.petName} numberOfLines={1}>
              {pet.name}
            </ThemedText>
            <Pressable
              onPress={(e) => {
                e.stopPropagation?.();
                onFeed();
              }}
              disabled={feeding}
              style={({ pressed }) => [
                styles.feedChip,
                {
                  backgroundColor: colors.tint,
                  opacity: feeding ? 0.65 : pressed ? 0.85 : 1,
                },
              ]}>
              <ThemedText style={styles.feedChipText}>
                {feeding ? '…' : hasStandard ? 'Feed' : 'Set meal'}
              </ThemedText>
            </Pressable>
          </View>
          <ThemedText style={[styles.petMeta, { color: colors.textSecondary }]}>
            {pet.species} · {pet.breed}
            {pet.weight != null ? ` · ${pet.weight} ${pet.weightUnit}` : ''}
          </ThemedText>
          <View style={styles.feedRow}>
            <View style={[styles.progressTrack, { backgroundColor: colors.overlay }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.round(progress * 100)}%`,
                    backgroundColor: colors.tint,
                  },
                ]}
              />
            </View>
            <ThemedText style={[styles.petFeed, { color: colors.textSecondary }]}>
              {todayCalories}
              {pet.dailyCalorieTarget > 0 ? ` / ${pet.dailyCalorieTarget}` : ''} kcal
            </ThemedText>
          </View>
        </View>
      </Pressable>

      <View style={styles.menuWrap}>
        <Pressable
          accessibilityLabel={`More options for ${pet.name}`}
          onPress={() => setMenuOpen((open) => !open)}
          style={[
            styles.menuBtn,
            {
              backgroundColor: colors.overlay,
              borderColor: colors.cardBorder,
            },
          ]}>
          <IconSymbol name="ellipsis" size={20} color={colors.icon} />
        </Pressable>

        <Modal
          visible={menuOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setMenuOpen(false)}>
          <Pressable style={styles.menuBackdrop} onPress={() => setMenuOpen(false)}>
            <View
              style={[
                styles.menuSheet,
                {
                  backgroundColor: colors.backgroundElevated,
                  borderColor: colors.cardBorder,
                },
              ]}>
              <ThemedText type="defaultSemiBold" style={styles.menuTitle}>
                {pet.name}
              </ThemedText>
              <Pressable
                onPress={() => {
                  setMenuOpen(false);
                  router.push(`/pet/${pet.id}` as Href);
                }}
                style={styles.menuItem}>
                <ThemedText>Open profile</ThemedText>
              </Pressable>
              <Pressable
                onPress={() => {
                  setMenuOpen(false);
                  router.push(`/edit-pet/${pet.id}` as Href);
                }}
                style={styles.menuItem}>
                <ThemedText>Edit details</ThemedText>
              </Pressable>
              <Pressable
                onPress={() => {
                  setMenuOpen(false);
                  onDelete();
                }}
                style={styles.menuItem}>
                <ThemedText style={{ color: colors.danger }}>Delete pet</ThemedText>
              </Pressable>
            </View>
          </Pressable>
        </Modal>
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const colorScheme = useColorScheme() ?? 'light';
  const colors = Colors[colorScheme];
  const insets = useSafeAreaInsets();
  const { pets, addPet, removePet, isLoading } = usePets();
  const { todayCaloriesForPet, addFeeding } = useCareLogs();
  const [feedingPetId, setFeedingPetId] = useState<string | null>(null);
  const [feedingAll, setFeedingAll] = useState(false);

  const feedPet = useCallback(
    async (pet: Pet) => {
      const { hasStandard, cups, calories } = standardMealFor(pet);
      if (!hasStandard) {
        router.push(`/pet/${pet.id}/feedings` as Href);
        return;
      }
      setFeedingPetId(pet.id);
      try {
        await addFeeding({
          petId: pet.id,
          mealType: 'standard',
          amountCups: cups,
          calories,
        });
      } finally {
        setFeedingPetId(null);
      }
    },
    [addFeeding]
  );

  const feedAll = useCallback(async () => {
    const ready = pets.filter((pet) => standardMealFor(pet).hasStandard);
    if (ready.length === 0) {
      notify(
        'No standard meals',
        'Set a standard serving on each pet’s Feedings tab before using Feed all.'
      );
      return;
    }
    setFeedingAll(true);
    try {
      for (const pet of ready) {
        const { cups, calories } = standardMealFor(pet);
        await addFeeding({
          petId: pet.id,
          mealType: 'standard',
          amountCups: cups,
          calories,
        });
      }
      const skipped = pets.length - ready.length;
      if (skipped > 0) {
        notify(
          'Fed ready pets',
          `Logged a standard meal for ${ready.length} pet${ready.length === 1 ? '' : 's'}. ${skipped} still need a standard serving set.`
        );
      }
    } finally {
      setFeedingAll(false);
    }
  }, [addFeeding, pets]);

  const confirmDelete = useCallback(
    (pet: Pet) => {
      const message = `Remove ${pet.name}? This can’t be undone.`;
      const doDelete = async () => {
        await removePet(pet.id);
      };

      if (Platform.OS === 'web') {
        if (window.confirm(message)) void doDelete();
        return;
      }

      Alert.alert('Delete pet', message, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => void doDelete() },
      ]);
    },
    [removePet]
  );

  if (isLoading) {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText style={{ color: colors.textSecondary }}>Loading...</ThemedText>
      </ThemedView>
    );
  }

  if (pets.length === 0) {
    return (
      <ThemedView style={[styles.screen, { backgroundColor: colors.background }]}>
        <AppHeader title="Haven" subtitle="Add your first pet to get started" />
        <View style={[styles.emptyContent, { paddingBottom: insets.bottom + 8 }]}>
          <View
            style={[
              styles.heroPanel,
              {
                backgroundColor: colors.card,
                borderColor: colors.cardBorder,
              },
            ]}>
            <View style={[styles.heroIcon, { backgroundColor: colors.tintSoft }]}>
              <IconSymbol name="pawprint.fill" size={28} color={colors.tint} />
            </View>
            <ThemedText style={[styles.heroTitle, { fontFamily: Fonts?.rounded }]}>
              Care, feeding, and health in one place
            </ThemedText>
            <ThemedText style={[styles.heroBody, { color: colors.textSecondary }]}>
              Track meals, vet visits, and budgets for every pet you care for.
            </ThemedText>
          </View>
          <View style={styles.emptyForm}>
            <AddPetForm
              onSubmit={async (input) => {
                const pet = await addPet(input);
                router.push(`/pet/${pet.id}`);
              }}
            />
          </View>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppHeader title="Haven" />
      <View style={styles.wrapper}>
        <ScrollView
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: insets.bottom + 100 },
          ]}
          showsVerticalScrollIndicator={false}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionLeft}>
              <ThemedText style={[styles.sectionTitle, { fontFamily: Fonts?.rounded }]}>
                Your pets
              </ThemedText>
              <ThemedText style={{ color: colors.textSecondary, fontSize: 13 }}>
                {pets.length} {pets.length === 1 ? 'profile' : 'profiles'}
              </ThemedText>
            </View>
            <Pressable
              onPress={() => void feedAll()}
              disabled={feedingAll}
              style={({ pressed }) => [
                styles.feedAllBtn,
                {
                  backgroundColor: colors.tint,
                  opacity: feedingAll ? 0.7 : pressed ? 0.88 : 1,
                },
              ]}>
              <IconSymbol name="fork.knife" size={16} color="#fff" />
              <ThemedText style={styles.feedAllText}>
                {feedingAll ? 'Feeding…' : 'Feed all'}
              </ThemedText>
            </Pressable>
          </View>

          {pets.map((pet) => (
            <PetCard
              key={pet.id}
              pet={pet}
              todayCalories={todayCaloriesForPet(pet.id)}
              feeding={feedingPetId === pet.id || feedingAll}
              onFeed={() => void feedPet(pet)}
              onDelete={() => confirmDelete(pet)}
            />
          ))}

          <Link href={'/add-pet' as Href} asChild>
            <Pressable
              style={({ pressed }) => [
                styles.addBtn,
                {
                  borderColor: colors.tint,
                  backgroundColor: pressed ? colors.tintSoft : 'transparent',
                },
              ]}>
              <IconSymbol name="plus" size={22} color={colors.tint} />
              <ThemedText type="defaultSemiBold" style={{ color: colors.tint }}>
                Add another pet
              </ThemedText>
            </Pressable>
          </Link>
        </ScrollView>

        <Link href={'/add-pet' as Href} asChild>
          <Pressable
            style={[
              styles.fab,
              {
                backgroundColor: colors.tint,
                bottom: insets.bottom + 20,
              },
            ]}>
            <IconSymbol name="plus" size={28} color="#fff" />
          </Pressable>
        </Link>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  wrapper: {
    flex: 1,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContent: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 16,
  },
  emptyForm: {
    flex: 1,
    minHeight: 0,
  },
  listContent: {
    padding: 20,
    gap: 12,
  },
  heroPanel: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    gap: 12,
    ...Platform.select({
      web: { boxShadow: '0 18px 40px rgba(15,23,42,0.08)' },
      default: {
        shadowColor: '#0F172A',
        shadowOpacity: 0.08,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 10 },
        elevation: 3,
      },
    }),
  },
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.4,
    lineHeight: 28,
  },
  heroBody: {
    fontSize: 15,
    lineHeight: 22,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 4,
  },
  sectionLeft: {
    flex: 1,
    gap: 2,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  feedAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
  },
  feedAllText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
  petCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    ...Platform.select({
      web: { boxShadow: '0 12px 28px rgba(15,23,42,0.06)' },
      default: {
        shadowColor: '#0F172A',
        shadowOpacity: 0.06,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 6 },
        elevation: 2,
      },
    }),
  },
  petMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minWidth: 0,
  },
  petAvatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  petInfo: {
    flex: 1,
    gap: 4,
    minWidth: 0,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  petName: {
    fontSize: 17,
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  feedChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  feedChipText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  petMeta: {
    fontSize: 13,
    textTransform: 'capitalize',
  },
  feedRow: {
    marginTop: 6,
    gap: 6,
  },
  progressTrack: {
    height: 5,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  petFeed: {
    fontSize: 12,
  },
  menuWrap: {
    position: 'relative',
  },
  menuBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  menuBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  menuSheet: {
    width: '100%',
    maxWidth: 320,
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 8,
    overflow: 'hidden',
  },
  menuTitle: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    opacity: 0.7,
  },
  menuItem: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 16,
    borderRadius: 18,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    marginTop: 4,
  },
  fab: {
    position: 'absolute',
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      web: { boxShadow: '0 10px 24px rgba(108,92,231,0.35)' },
      default: {
        elevation: 6,
        shadowColor: '#6C5CE7',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.35,
        shadowRadius: 10,
      },
    }),
  },
});
