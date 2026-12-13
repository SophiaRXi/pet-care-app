import { Href, Link, router } from 'expo-router';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { AddPetForm } from '@/components/AddPetForm';
import ParallaxScrollView from '@/components/parallax-scroll-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useCareLogs } from '@/context/CareLogsContext';
import { usePets } from '@/context/PetContext';
import { useColorScheme } from '@/hooks/use-color-scheme';

function PetCard({
  id,
  name,
  species,
  breed,
  weight,
  weightUnit,
  todayCalories,
  calorieTarget,
}: {
  id: string;
  name: string;
  species: string;
  breed: string;
  weight?: number;
  weightUnit: string;
  todayCalories: number;
  calorieTarget: number;
}) {
  const colorScheme = useColorScheme();
  const tint = Colors[colorScheme ?? 'light'].tint;
  const borderColor =
    (colorScheme ?? 'light') === 'dark' ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.15)';

  return (
    <Link href={`/pet/${id}` as Href}>
      <ThemedView style={[styles.petCard, { borderColor }]}>
        <View style={styles.petCardHeader}>
          <IconSymbol name="info.circle.fill" size={28} color={tint} />
          <View style={styles.petInfo}>
            <ThemedText type="subtitle" style={styles.petName}>
              {name}
            </ThemedText>
            <ThemedText style={styles.petMeta}>
              {species} • {breed}
              {weight != null && ` • ${weight} ${weightUnit}`}
            </ThemedText>
            <ThemedText style={styles.petFeed}>
              Today: {todayCalories}
              {calorieTarget > 0 ? ` / ${calorieTarget}` : ''} kcal
            </ThemedText>
          </View>
          <IconSymbol name="chevron.right" size={22} color={Colors[colorScheme ?? 'light'].icon} />
        </View>
      </ThemedView>
    </Link>
  );
}

export default function InfoScreen() {
  const colorScheme = useColorScheme();
  const { pets, addPet, isLoading } = usePets();
  const { todayCaloriesForPet } = useCareLogs();
  const { user, signOut, isConfigured } = useAuth();
  const headerBg = colorScheme === 'dark' ? '#1a4d3e' : '#a8e6cf';
  const tint = Colors[colorScheme ?? 'light'].tint;

  if (isLoading) {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText>Loading...</ThemedText>
      </ThemedView>
    );
  }

  if (pets.length === 0) {
    return (
      <ThemedView style={styles.container}>
        <ThemedView style={[styles.header, { backgroundColor: headerBg }]}>
          <View style={styles.headerTop}>
            <View style={{ flex: 1 }}>
              <ThemedText type="title" style={styles.headerTitle}>
                Pet Care
              </ThemedText>
              <ThemedText style={styles.headerSub}>Add your first pet to get started</ThemedText>
            </View>
            <Pressable
              onPress={() => (user ? void signOut() : router.push('/sign-in'))}
              style={styles.authChip}>
              <ThemedText type="defaultSemiBold" style={{ color: tint }}>
                {user ? 'Sign out' : 'Sign in'}
              </ThemedText>
            </Pressable>
          </View>
        </ThemedView>
        <AddPetForm
          onSubmit={async (input) => {
            const pet = await addPet(input);
            router.push(`/pet/${pet.id}`);
          }}
        />
      </ThemedView>
    );
  }

  return (
    <View style={styles.wrapper}>
      <ParallaxScrollView
        headerBackgroundColor={{ light: headerBg, dark: '#1a4d3e' }}
        headerImage={
          <IconSymbol
            size={100}
            color={colorScheme === 'dark' ? '#2d8b6e' : '#2ecc71'}
            name="info.circle.fill"
            style={styles.headerIcon}
          />
        }>
        <ThemedView style={styles.titleContainer}>
          <View style={styles.headerTop}>
            <View style={{ flex: 1 }}>
              <ThemedText type="title">Your pets</ThemedText>
              <ThemedText>
                {user
                  ? `Signed in as ${user.email ?? 'your account'}`
                  : isConfigured
                    ? 'Tap a pet to feed, log vet visits, and more'
                    : 'Tap a pet to feed, log vet visits, and more (local)'}
              </ThemedText>
            </View>
            <Pressable
              onPress={() => (user ? void signOut() : router.push('/sign-in'))}
              style={styles.authChip}>
              <ThemedText type="defaultSemiBold" style={{ color: tint }}>
                {user ? 'Sign out' : 'Sign in'}
              </ThemedText>
            </Pressable>
          </View>
        </ThemedView>

        <ThemedText type="subtitle" style={styles.sectionTitle}>
          Your pets
        </ThemedText>
        {pets.map((pet) => (
          <PetCard
            key={pet.id}
            id={pet.id}
            name={pet.name}
            species={pet.species}
            breed={pet.breed}
            weight={pet.weight}
            weightUnit={pet.weightUnit}
            todayCalories={todayCaloriesForPet(pet.id)}
            calorieTarget={pet.dailyCalorieTarget}
          />
        ))}

        <Link href={'/add-pet' as Href}>
          <ThemedView style={[styles.addBtn, { borderColor: tint }]}>
            <IconSymbol name="plus" size={24} color={tint} />
            <ThemedText type="defaultSemiBold">Add another pet</ThemedText>
          </ThemedView>
        </Link>

        <ThemedText style={styles.tapHint}>
          Open a pet to use Info, Feedings, Vet, Budget, and Tips for that animal.
        </ThemedText>
      </ParallaxScrollView>

      <Link href={'/add-pet' as Href} asChild>
        <Pressable style={[styles.fab, { backgroundColor: tint }]}>
          <IconSymbol name="plus" size={28} color="#fff" />
        </Pressable>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web'
      ? { boxShadow: '0 3px 5px rgba(0,0,0,0.35)' }
      : {
          elevation: 6,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 3 },
          shadowOpacity: 0.35,
          shadowRadius: 5,
        }),
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    flex: 1,
  },
  header: {
    padding: 24,
    paddingTop: 48,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  headerTitle: {
    marginBottom: 4,
  },
  headerSub: {
    opacity: 0.9,
  },
  authChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.12)',
  },
  headerIcon: {
    bottom: -30,
    left: '50%',
    marginLeft: -50,
    position: 'absolute',
  },
  titleContainer: {
    marginBottom: 20,
  },
  sectionTitle: {
    marginBottom: 12,
  },
  petCard: {
    padding: 18,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 2,
  },
  petCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  petInfo: {
    flex: 1,
  },
  petName: {
    marginBottom: 2,
  },
  petMeta: {
    fontSize: 14,
    opacity: 0.8,
    textTransform: 'capitalize',
  },
  petFeed: {
    fontSize: 13,
    opacity: 0.7,
    marginTop: 4,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 18,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    marginTop: 16,
    minHeight: 56,
  },
  tapHint: {
    marginTop: 24,
    textAlign: 'center',
    opacity: 0.7,
    fontSize: 14,
  },
});
