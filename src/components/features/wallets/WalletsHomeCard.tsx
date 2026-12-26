import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useWalletsStore } from '../../../store/useWalletsStore';
import { useThemeColors } from '../../../theme/useThemeColors';
import { formatTna, summarizeWallets } from '../../../utils/yield';
import { Icon } from '../../ui/Icon';
import { DEMO_LABEL, DemoBadge } from './DemoBadge';
import { useLoadedWallets } from './useLoadedWallets';

/** Shows no amounts, so sample money never sits next to real balances */
export function WalletsHomeCard() {
  const router = useRouter();
  const colors = useThemeColors();
  const { wallets, status } = useLoadedWallets();
  const isDemo = useWalletsStore((state) => state.isDemo);
  const summary =
    status === 'ready' && wallets.length > 0
      ? `${wallets.length} billeteras · ${formatTna(summarizeWallets(wallets).tnaPromedioBps)} TNA prom.`
      : 'Seguí el rendimiento de tu dinero';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Billeteras. ${summary}${isDemo ? `. ${DEMO_LABEL}` : ''}`}
      onPress={() => router.push('/billeteras')}
      className="flex-row items-center gap-3 rounded-[20px] border border-line bg-surface p-3.5 active:opacity-80"
    >
      <View className="h-11 w-11 items-center justify-center rounded-[14px] bg-income-subtle">
        <Icon name="trending-up" size={20} color={colors.income} />
      </View>
      <View className="flex-1 gap-1">
        <Text className="font-medium text-[15px] text-ink">Billeteras</Text>
        <Text className="font-normal text-[13px] text-ink-secondary">{summary}</Text>
        <DemoBadge />
      </View>
      <Icon name="chevron" size={20} color={colors['ink-tertiary']} />
    </Pressable>
  );
}
