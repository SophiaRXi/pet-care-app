import { ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Collapsible } from '@/components/ui/collapsible';
import { MOCK_BRANDS } from '@/data/mock';
import type { BrandRating, PetFoodBrand } from '@/types';

const RATING_COLORS: Record<BrandRating, string> = {
  recommended: '#27ae60',
  good: '#3498db',
  caution: '#f39c12',
  avoid: '#e74c3c',
};

const RATING_LABELS: Record<BrandRating, string> = {
  recommended: 'Recommended',
  good: 'Good',
  caution: 'Caution',
  avoid: 'Avoid',
};

function BrandCard({ brand }: { brand: PetFoodBrand }) {
  const ratingColor = RATING_COLORS[brand.rating];
  return (
    <ThemedView style={styles.brandCard}>
      <View style={styles.brandHeader}>
        <ThemedText type="defaultSemiBold">{brand.name}</ThemedText>
        <View style={[styles.ratingBadge, { backgroundColor: ratingColor }]}>
          <ThemedText style={styles.ratingText}>{RATING_LABELS[brand.rating]}</ThemedText>
        </View>
      </View>
      {brand.ratingNote ? (
        <ThemedText style={styles.ratingNote}>{brand.ratingNote}</ThemedText>
      ) : null}
      <View style={styles.brandMeta}>
        {brand.caloriesPerCup != null && (
          <ThemedText style={styles.metaText}>{brand.caloriesPerCup} kcal/cup</ThemedText>
        )}
        {brand.caloriesPerTreat != null && (
          <ThemedText style={styles.metaText}>~{brand.caloriesPerTreat} kcal/treat</ThemedText>
        )}
        {brand.unitSize ? <ThemedText style={styles.metaText}>{brand.unitSize}</ThemedText> : null}
      </View>
    </ThemedView>
  );
}

export default function SuggestionsScreen() {
  const foodBrands = MOCK_BRANDS.filter((b) => b.type !== 'treat');
  const treatBrands = MOCK_BRANDS.filter((b) => b.type === 'treat');

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <ThemedText type="title">Suggestions</ThemedText>
      <ThemedText style={styles.subtitle}>
        Tips and brand ideas for this pet.
      </ThemedText>

      <ThemedView style={styles.tipCard}>
        <ThemedText type="defaultSemiBold">Feeding tips</ThemedText>
        <ThemedText>• Stick to measured portions — treats count toward daily calories</ThemedText>
        <ThemedText>• Split meals (morning + evening) for most dogs and cats</ThemedText>
        <ThemedText>• Change food gradually over 5–7 days to avoid stomach upset</ThemedText>
      </ThemedView>

      <ThemedView style={styles.tipCard}>
        <ThemedText type="defaultSemiBold">Care tips</ThemedText>
        <ThemedText>• Dogs: brush weekly; bath every 2–4 weeks</ThemedText>
        <ThemedText>• Cats: brush 2–3×/week; most don’t need frequent baths</ThemedText>
        <ThemedText>• Keep vaccines and parasite prevention on a calendar</ThemedText>
      </ThemedView>

      <Collapsible title="Pet food brands">
        <ThemedText style={styles.collapseDesc}>
          Sample ratings — swap in your research when ready.
        </ThemedText>
        {foodBrands.map((b) => (
          <BrandCard key={b.id} brand={b} />
        ))}
      </Collapsible>

      <Collapsible title="Treat brands">
        <ThemedText style={styles.collapseDesc}>
          Prefer recommended options; avoid brands flagged for quality or recalls.
        </ThemedText>
        {treatBrands.map((b) => (
          <BrandCard key={b.id} brand={b} />
        ))}
      </Collapsible>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { padding: 24, paddingBottom: 48 },
  subtitle: { opacity: 0.75, marginTop: 6, marginBottom: 20 },
  tipCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.03)',
    gap: 8,
    marginBottom: 14,
  },
  collapseDesc: { marginBottom: 12 },
  brandCard: {
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.03)',
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  ratingBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  ratingText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  ratingNote: { fontSize: 14, opacity: 0.85 },
  brandMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  metaText: { fontSize: 13, opacity: 0.8 },
});
