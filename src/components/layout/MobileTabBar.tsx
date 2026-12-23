import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useRouter } from 'expo-router';
import { useThemeColors } from '../../theme/useThemeColors';
import { Icon } from '../ui/Icon';
import {
  NAV_ITEMS,
  NEW_MOVEMENT_ROUTE,
  NEW_WALLET_ROUTE,
  getActiveRoute,
  pressTab,
} from './navigation';

const MOBILE_ITEMS = NAV_ITEMS.filter(({ route }) => route !== 'billeteras');

export function MobileTabBar(props: BottomTabBarProps) {
  const router = useRouter();
  const colors = useThemeColors();
  const current = getActiveRoute(props);
  // Billeteras has no tab on narrow layouts: it opens from Inicio
  const activeRoute = current === 'billeteras' ? 'index' : current;

  if (current === NEW_WALLET_ROUTE) {
    return null;
  }

  const renderTab = ({ route, label, icon }: (typeof NAV_ITEMS)[number]) => {
    const isActive = route === activeRoute;
    return (
      <Pressable
        key={route}
        role="tab"
        aria-selected={isActive}
        accessibilityLabel={label}
        onPress={() => pressTab(props, route)}
        className="h-14 flex-1 items-center justify-center gap-1"
      >
        <Icon name={icon} color={isActive ? colors.brand : colors['ink-tertiary']} />
        <Text
          numberOfLines={1}
          className={`text-[11px] ${
            isActive ? 'font-semibold text-brand-text' : 'font-medium text-ink-tertiary'
          }`}
        >
          {label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View
      testID="mobile-tab-bar"
      className="border-t border-line bg-surface px-2 pt-2"
      style={{ paddingBottom: Math.max(props.insets.bottom, 8) }}
    >
      <View
        accessibilityRole="tablist"
        className="w-full max-w-[480px] flex-row items-center self-center"
      >
        {MOBILE_ITEMS.slice(0, 2).map(renderTab)}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Nuevo movimiento"
          onPress={() => router.push(NEW_MOVEMENT_ROUTE)}
          className="mx-1 h-14 w-14 items-center justify-center rounded-[18px] bg-brand-fill active:opacity-80"
        >
          <Icon name="plus" color={colors['on-brand']} />
        </Pressable>
        {MOBILE_ITEMS.slice(2).map(renderTab)}
      </View>
    </View>
  );
}
