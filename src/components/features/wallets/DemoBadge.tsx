import React from 'react';
import { Text, View } from 'react-native';
import { useWalletsStore } from '../../../store/useWalletsStore';

/** Required wherever wallet data appears while it is sample data (spec D4) */
export function DemoBadge() {
  const isDemo = useWalletsStore((state) => state.isDemo);
  if (!isDemo) {
    return null;
  }
  return (
    <View className="self-start rounded-full bg-savings-subtle px-3 py-1">
      <Text className="font-semibold text-xs text-savings-text">Datos de demostración</Text>
    </View>
  );
}
