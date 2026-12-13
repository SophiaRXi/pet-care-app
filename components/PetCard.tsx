import { View, Text } from 'react-native'

export default function PetCard() {
  return (
    <View className="bg-white p-4 rounded-xl shadow">
      <Text className="text-xl font-semibold">
        Luna 🐾
      </Text>
      <Text className="text-gray-500">
        Last fed: 3 hours ago
      </Text>
    </View>
  )
}