import React from 'react';
import { Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function BilleterasScreen() {
  return (
    <SafeAreaView className="flex-1 bg-canvas p-5" edges={['top']}>
      <Text accessibilityRole="header" className="font-bold text-[28px] text-ink">
        Billeteras
      </Text>
    </SafeAreaView>
  );
}
