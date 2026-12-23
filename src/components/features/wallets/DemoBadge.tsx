import React from 'react';
import { Text, View } from 'react-native';
import { useWalletsStore } from '../../../store/useWalletsStore';

export const DEMO_LABEL = 'Datos de demostración';

/** Required wherever wallet data appears while it is sample data (spec D4) */
export function DemoBadge() {
  const isDemo = useWalletsStore((state) => state.isDemo);
  if (!isDemo) {
    return null;
  }
  return (
    <View className="self-start rounded-full bg-savings-subtle px-3 py-1">
      <Text className="font-semibold text-xs text-savings-text">{DEMO_LABEL}</Text>
    </View>
  );
}
