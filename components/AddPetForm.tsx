import { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Dropdown } from '@/components/ui/dropdown';
import { BREEDS_BY_TYPE } from '@/constants/breeds';
import { Colors } from '@/constants/theme';
import type { PetFormInput } from '@/context/PetContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { ActivityLevel, MealType, Pet, PetSex, PetType, WeightUnit } from '@/types';
import { MEAL_TYPES } from '@/types';

interface AddPetFormProps {
  initialPet?: Pet;
  submitLabel?: string;
  onSubmit: (input: PetFormInput) => void | Promise<void>;
  onCancel?: () => void;
}

const PET_TYPES: { value: PetType; label: string }[] = [
  { value: 'dog', label: 'Dog' },
  { value: 'cat', label: 'Cat' },
  { value: 'bird', label: 'Bird' },
  { value: 'fish', label: 'Fish' },
  { value: 'rabbit', label: 'Rabbit' },
  { value: 'hamster', label: 'Hamster' },
  { value: 'other', label: 'Other' },
];

const SEX_OPTIONS: { value: PetSex; label: string }[] = [
  { value: 'unknown', label: 'Unknown' },
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
];

const ACTIVITY_OPTIONS: { value: ActivityLevel; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'high', label: 'High' },
  { value: 'very_high', label: 'Very high' },
];

const NEUTERED_OPTIONS: { value: string; label: string }[] = [
  { value: 'unknown', label: 'Not sure' },
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
];

const MEAL_OPTIONS = MEAL_TYPES.map((m) => ({
  value: m,
  label: m.charAt(0).toUpperCase() + m.slice(1),
}));

function resolveBreedState(pet: Pet | undefined, species: PetType) {
  if (!pet) return { breed: BREEDS_BY_TYPE[species][0] ?? 'Mixed', customBreed: '' };
  const list = BREEDS_BY_TYPE[pet.species] ?? [];
  if (list.includes(pet.breed)) {
    return { breed: pet.breed, customBreed: '' };
  }
  return { breed: 'Other', customBreed: pet.breed };
}

export function AddPetForm({
  initialPet,
  submitLabel = 'Create Pet',
  onSubmit,
  onCancel,
}: AddPetFormProps) {
  const colorScheme = useColorScheme();
  const tint = Colors[colorScheme ?? 'light'].tint;
  const isDark = (colorScheme ?? 'light') === 'dark';

  const initialBreed = useMemo(
    () => resolveBreedState(initialPet, initialPet?.species ?? 'dog'),
    [initialPet]
  );

  const [name, setName] = useState(initialPet?.name ?? '');
  const [species, setSpecies] = useState<PetType>(initialPet?.species ?? 'dog');
  const [breed, setBreed] = useState(initialBreed.breed);
  const [customBreed, setCustomBreed] = useState(initialBreed.customBreed);
  const [weight, setWeight] = useState(
    initialPet?.weight != null ? String(initialPet.weight) : ''
  );
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(initialPet?.weightUnit ?? 'lbs');
  const [ageYears, setAgeYears] = useState(
    initialPet?.ageYears != null ? String(initialPet.ageYears) : ''
  );
  const [sex, setSex] = useState<PetSex>(initialPet?.sex ?? 'unknown');
  const [neutered, setNeutered] = useState(
    initialPet?.isNeutered === true ? 'yes' : initialPet?.isNeutered === false ? 'no' : 'unknown'
  );
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    initialPet?.activityLevel ?? 'moderate'
  );
  const [allergies, setAllergies] = useState(initialPet?.allergies ?? '');
  const [medicalConditions, setMedicalConditions] = useState(
    initialPet?.medicalConditions ?? ''
  );
  const [medications, setMedications] = useState(initialPet?.medications ?? '');
  const [microchipId, setMicrochipId] = useState(initialPet?.microchipId ?? '');
  const [vetName, setVetName] = useState(initialPet?.vetName ?? '');
  const [vetPhone, setVetPhone] = useState(initialPet?.vetPhone ?? '');
  const [lastVetVisit, setLastVetVisit] = useState(initialPet?.lastVetVisit ?? '');
  const [notes, setNotes] = useState(initialPet?.notes ?? '');
  const [defaultServingCups, setDefaultServingCups] = useState(
    initialPet?.defaultServingCups != null ? String(initialPet.defaultServingCups) : ''
  );
  const [defaultMealType, setDefaultMealType] = useState<MealType>(
    initialPet?.defaultMealType ?? 'breakfast'
  );
  const [defaultServingCalories, setDefaultServingCalories] = useState(
    initialPet?.defaultServingCalories != null ? String(initialPet.defaultServingCalories) : ''
  );
  const [saving, setSaving] = useState(false);

  const breeds = BREEDS_BY_TYPE[species];
  const breedOptions = breeds.map((b) => ({ value: b, label: b }));
  const isCustomBreed = breed === 'Other' || (species === 'other' && breed === 'Other');
  const displayBreed = isCustomBreed ? customBreed.trim() : breed;

  const handleSpeciesChange = (s: string) => {
    setSpecies(s as PetType);
    setBreed(BREEDS_BY_TYPE[s as PetType][0] ?? 'Other');
    setCustomBreed('');
  };

  const handleBreedChange = (b: string) => {
    setBreed(b);
    if (b !== 'Other') setCustomBreed('');
  };

  const notify = (title: string, message: string) => {
    if (Platform.OS === 'web') {
      window.alert(`${title}\n\n${message}`);
      return;
    }
    Alert.alert(title, message);
  };

  const handleSubmit = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      notify('Missing info', "Please enter your pet's name.");
      return;
    }
    const finalBreed = displayBreed || 'Mixed';
    if (isCustomBreed && !customBreed.trim()) {
      notify('Missing info', 'Please enter a breed, or pick one from the list.');
      return;
    }
    const weightNum = weight.trim() ? parseFloat(weight) : undefined;
    if (weight.trim() && (isNaN(weightNum!) || weightNum! <= 0)) {
      notify('Invalid weight', 'Please enter a valid weight or leave it blank.');
      return;
    }
    const ageNum = ageYears.trim() ? parseFloat(ageYears) : undefined;
    if (ageYears.trim() && (isNaN(ageNum!) || ageNum! < 0 || ageNum! > 50)) {
      notify('Invalid age', 'Please enter a valid age in years, or leave it blank.');
      return;
    }
    const visit = lastVetVisit.trim();
    if (visit && !/^\d{4}-\d{2}-\d{2}$/.test(visit)) {
      notify('Invalid date', 'Use YYYY-MM-DD for the last vet visit, or leave it blank.');
      return;
    }
    const servingCups = defaultServingCups.trim()
      ? parseFloat(defaultServingCups)
      : undefined;
    if (defaultServingCups.trim() && (isNaN(servingCups!) || servingCups! <= 0)) {
      notify('Invalid serving', 'Enter a valid cup amount for the standard serving, or leave blank.');
      return;
    }
    const servingCals = defaultServingCalories.trim()
      ? parseInt(defaultServingCalories, 10)
      : undefined;
    if (
      defaultServingCalories.trim() &&
      (isNaN(servingCals!) || servingCals! < 0)
    ) {
      notify('Invalid calories', 'Enter valid calories for the standard serving, or leave blank.');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        name: trimmedName,
        species,
        breed: finalBreed,
        weight: weightNum,
        weightUnit,
        ageYears: ageNum,
        sex,
        isNeutered: neutered === 'yes' ? true : neutered === 'no' ? false : undefined,
        activityLevel,
        allergies: allergies.trim() || undefined,
        medicalConditions: medicalConditions.trim() || undefined,
        medications: medications.trim() || undefined,
        microchipId: microchipId.trim() || undefined,
        vetName: vetName.trim() || undefined,
        vetPhone: vetPhone.trim() || undefined,
        lastVetVisit: visit || undefined,
        notes: notes.trim() || undefined,
        defaultServingCups: servingCups,
        defaultMealType,
        defaultServingCalories: servingCals,
      });
    } finally {
      setSaving(false);
    }
  };

  const canSubmit =
    name.trim().length > 0 && (displayBreed.length > 0 || !isCustomBreed) && !saving;

  const inputBg = isDark ? '#252628' : '#f8f9fa';
  const inputBorder = isDark ? '#3d3d3d' : '#ccc';
  const inputColor = isDark ? '#ECEDEE' : '#11181C';
  const placeholderColor = isDark ? '#9BA1A6' : '#687076';

  const fieldStyle = [
    styles.input,
    { backgroundColor: inputBg, color: inputColor, borderColor: inputBorder },
  ];

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <ThemedText type="subtitle" style={styles.label}>
          Name
        </ThemedText>
        <TextInput
          style={fieldStyle}
          placeholder="Pet's name"
          placeholderTextColor={placeholderColor}
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
        />

        <ThemedText type="subtitle" style={styles.label}>
          Type
        </ThemedText>
        <Dropdown
          options={PET_TYPES}
          value={species}
          onSelect={handleSpeciesChange}
          placeholder="Select pet type"
        />

        <ThemedText type="subtitle" style={styles.label}>
          Breed
        </ThemedText>
        <Dropdown
          options={breedOptions}
          value={breed}
          onSelect={handleBreedChange}
          placeholder="Select breed"
        />
        {isCustomBreed && (
          <TextInput
            style={[...fieldStyle, styles.customBreedInput]}
            placeholder="Enter breed"
            placeholderTextColor={placeholderColor}
            value={customBreed}
            onChangeText={setCustomBreed}
          />
        )}

        <ThemedText type="subtitle" style={styles.label}>
          Weight <ThemedText style={styles.optional}>(optional)</ThemedText>
        </ThemedText>
        <View style={styles.weightRow}>
          <TextInput
            style={[...fieldStyle, styles.weightInput]}
            placeholder="0"
            placeholderTextColor={placeholderColor}
            value={weight}
            onChangeText={setWeight}
            keyboardType="decimal-pad"
          />
          <View style={[styles.unitToggle, { borderColor: inputBorder }]}>
            <Pressable
              onPress={() => setWeightUnit('lbs')}
              style={[styles.unitBtn, weightUnit === 'lbs' && { backgroundColor: tint }]}>
              <ThemedText
                style={[
                  styles.unitText,
                  { color: weightUnit === 'lbs' ? '#fff' : inputColor },
                ]}>
                lbs
              </ThemedText>
            </Pressable>
            <Pressable
              onPress={() => setWeightUnit('kg')}
              style={[styles.unitBtn, weightUnit === 'kg' && { backgroundColor: tint }]}>
              <ThemedText
                style={[
                  styles.unitText,
                  { color: weightUnit === 'kg' ? '#fff' : inputColor },
                ]}>
                kg
              </ThemedText>
            </Pressable>
          </View>
        </View>

        <ThemedText type="subtitle" style={styles.sectionHeading}>
          Standard serving
        </ThemedText>
        <ThemedText style={styles.sectionHint}>
          Used for one-tap feeding — set the usual meal you give.
        </ThemedText>

        <ThemedText type="subtitle" style={styles.label}>
          Usual meal
        </ThemedText>
        <Dropdown
          options={MEAL_OPTIONS}
          value={defaultMealType}
          onSelect={(v) => setDefaultMealType(v as MealType)}
          placeholder="Meal type"
        />

        <ThemedText type="subtitle" style={styles.label}>
          Amount (cups)
        </ThemedText>
        <TextInput
          style={fieldStyle}
          placeholder="e.g. 1.5"
          placeholderTextColor={placeholderColor}
          value={defaultServingCups}
          onChangeText={setDefaultServingCups}
          keyboardType="decimal-pad"
        />

        <ThemedText type="subtitle" style={styles.label}>
          Calories for that serving <ThemedText style={styles.optional}>(optional)</ThemedText>
        </ThemedText>
        <TextInput
          style={fieldStyle}
          placeholder="Leave blank to estimate from cups"
          placeholderTextColor={placeholderColor}
          value={defaultServingCalories}
          onChangeText={setDefaultServingCalories}
          keyboardType="number-pad"
        />

        <ThemedText type="subtitle" style={styles.sectionHeading}>
          Health details
        </ThemedText>
        <ThemedText style={styles.sectionHint}>
          Optional info that helps with feeding, care, and vet visits.
        </ThemedText>

        <ThemedText type="subtitle" style={styles.label}>
          Age (years)
        </ThemedText>
        <TextInput
          style={fieldStyle}
          placeholder="e.g. 3.5"
          placeholderTextColor={placeholderColor}
          value={ageYears}
          onChangeText={setAgeYears}
          keyboardType="decimal-pad"
        />

        <ThemedText type="subtitle" style={styles.label}>
          Sex
        </ThemedText>
        <Dropdown
          options={SEX_OPTIONS}
          value={sex}
          onSelect={(v) => setSex(v as PetSex)}
          placeholder="Select sex"
        />

        <ThemedText type="subtitle" style={styles.label}>
          Spayed / neutered
        </ThemedText>
        <Dropdown
          options={NEUTERED_OPTIONS}
          value={neutered}
          onSelect={setNeutered}
          placeholder="Select"
        />

        <ThemedText type="subtitle" style={styles.label}>
          Activity level
        </ThemedText>
        <Dropdown
          options={ACTIVITY_OPTIONS}
          value={activityLevel}
          onSelect={(v) => setActivityLevel(v as ActivityLevel)}
          placeholder="Select activity"
        />

        <ThemedText type="subtitle" style={styles.label}>
          Allergies
        </ThemedText>
        <TextInput
          style={[...fieldStyle, styles.multiline]}
          placeholder="Food, flea meds, environmental…"
          placeholderTextColor={placeholderColor}
          value={allergies}
          onChangeText={setAllergies}
          multiline
        />

        <ThemedText type="subtitle" style={styles.label}>
          Medical conditions
        </ThemedText>
        <TextInput
          style={[...fieldStyle, styles.multiline]}
          placeholder="Diabetes, arthritis, heart murmur…"
          placeholderTextColor={placeholderColor}
          value={medicalConditions}
          onChangeText={setMedicalConditions}
          multiline
        />

        <ThemedText type="subtitle" style={styles.label}>
          Medications / supplements
        </ThemedText>
        <TextInput
          style={[...fieldStyle, styles.multiline]}
          placeholder="Name, dose, schedule…"
          placeholderTextColor={placeholderColor}
          value={medications}
          onChangeText={setMedications}
          multiline
        />

        <ThemedText type="subtitle" style={styles.label}>
          Microchip ID
        </ThemedText>
        <TextInput
          style={fieldStyle}
          placeholder="Chip number"
          placeholderTextColor={placeholderColor}
          value={microchipId}
          onChangeText={setMicrochipId}
          autoCapitalize="characters"
        />

        <ThemedText type="subtitle" style={styles.label}>
          Vet clinic / doctor
        </ThemedText>
        <TextInput
          style={fieldStyle}
          placeholder="Clinic or vet name"
          placeholderTextColor={placeholderColor}
          value={vetName}
          onChangeText={setVetName}
        />

        <ThemedText type="subtitle" style={styles.label}>
          Vet phone
        </ThemedText>
        <TextInput
          style={fieldStyle}
          placeholder="Phone number"
          placeholderTextColor={placeholderColor}
          value={vetPhone}
          onChangeText={setVetPhone}
          keyboardType="phone-pad"
        />

        <ThemedText type="subtitle" style={styles.label}>
          Last vet visit
        </ThemedText>
        <TextInput
          style={fieldStyle}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={placeholderColor}
          value={lastVetVisit}
          onChangeText={setLastVetVisit}
          autoCapitalize="none"
        />

        <ThemedText type="subtitle" style={styles.label}>
          Notes
        </ThemedText>
        <TextInput
          style={[...fieldStyle, styles.multiline]}
          placeholder="Anything else important for health or care"
          placeholderTextColor={placeholderColor}
          value={notes}
          onChangeText={setNotes}
          multiline
        />

        <View style={styles.actions}>
          {onCancel && (
            <Pressable
              onPress={onCancel}
              style={[styles.cancelBtn, { borderColor: inputBorder, borderWidth: 2 }]}>
              <ThemedText type="defaultSemiBold">Cancel</ThemedText>
            </Pressable>
          )}
          <Pressable
            onPress={() => void handleSubmit()}
            disabled={!canSubmit}
            style={[
              styles.createBtn,
              {
                backgroundColor: canSubmit ? tint : isDark ? '#3d3d3d' : '#b0b0b0',
                opacity: canSubmit ? 1 : 0.7,
              },
            ]}>
            <ThemedText style={[styles.createBtnText, { color: '#fff' }]}>
              {saving ? 'Saving…' : submitLabel}
            </ThemedText>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 48,
  },
  label: {
    marginTop: 20,
    marginBottom: 10,
  },
  sectionHeading: {
    marginTop: 32,
    marginBottom: 6,
  },
  sectionHint: {
    opacity: 0.7,
    marginBottom: 4,
    fontSize: 14,
  },
  optional: {
    fontSize: 14,
    fontWeight: '400',
    opacity: 0.7,
  },
  input: {
    borderWidth: 2,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    minHeight: 52,
  },
  multiline: {
    minHeight: 88,
    textAlignVertical: 'top',
  },
  customBreedInput: {
    marginTop: 12,
  },
  weightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  weightInput: {
    flex: 1,
  },
  unitToggle: {
    flexDirection: 'row',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 2,
  },
  unitBtn: {
    paddingHorizontal: 22,
    paddingVertical: 16,
    minWidth: 56,
    alignItems: 'center',
  },
  unitText: {
    fontSize: 16,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 36,
  },
  cancelBtn: {
    padding: 16,
    minWidth: 110,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  createBtn: {
    flex: 1,
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 54,
  },
  createBtnText: {
    fontSize: 17,
    fontWeight: '700',
  },
});
