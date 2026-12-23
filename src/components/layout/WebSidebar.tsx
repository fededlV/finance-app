import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/useAuthStore';
import { useThemeColors } from '../../theme/useThemeColors';
import { Icon } from '../ui/Icon';
import { PajaritoLogo } from '../ui/PajaritoLogo';
import {
  NAV_ITEMS,
  NEW_MOVEMENT_ROUTE,
  NEW_WALLET_ROUTE,
  getActiveRoute,
  pressTab,
} from './navigation';

function UserFooter() {
  const user = useAuthStore((state) => state.user);
  const name = user?.nombre.trim() || 'Usuario';

  return (
    <View className="flex-row items-center gap-3 rounded-[14px] bg-raised p-3">
      <View className="h-9 w-9 items-center justify-center rounded-full bg-brand-subtle">
        <Text className="font-semibold text-base text-brand-text">
          {name.charAt(0).toUpperCase()}
        </Text>
      </View>
      <View className="flex-1">
        <Text numberOfLines={1} className="font-medium text-[15px] text-ink">
          {name}
        </Text>
        <Text numberOfLines={1} className="font-normal text-[13px] text-ink-tertiary">
          {user?.email ?? ''}
        </Text>
      </View>
    </View>
  );
}

export function WebSidebar(props: BottomTabBarProps) {
  const router = useRouter();
  const colors = useThemeColors();
  const current = getActiveRoute(props);
  const activeRoute = current === NEW_WALLET_ROUTE ? 'billeteras' : current;

  return (
    <View
      testID="web-sidebar"
      className="h-full w-[248px] justify-between border-r border-line bg-surface px-4 pb-5 pt-6"
    >
      <View className="gap-6">
        <View className="py-1 pl-2">
          <PajaritoLogo />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Nuevo movimiento"
          onPress={() => router.push(NEW_MOVEMENT_ROUTE)}
          className="h-14 items-center justify-center rounded-2xl bg-brand-fill active:opacity-80"
        >
          <Text className="font-semibold text-base text-on-brand">+ Nuevo movimiento</Text>
        </Pressable>
        <View accessibilityRole="tablist" className="gap-1.5">
          {NAV_ITEMS.map(({ route, label, icon }) => {
            const isActive = route === activeRoute;
            return (
              <Pressable
                key={route}
                role="tab"
                aria-selected={isActive}
                accessibilityLabel={label}
                onPress={() => pressTab(props, route)}
                className={`h-12 flex-row items-center gap-3 rounded-xl px-3.5 ${
                  isActive ? 'bg-brand-subtle' : 'hover:bg-raised'
                }`}
              >
                <Icon name={icon} size={20} color={isActive ? colors.brand : colors.icon} />
                <Text
                  className={`flex-1 text-[15px] ${
                    isActive ? 'font-semibold text-brand-text' : 'font-medium text-ink-secondary'
                  }`}
                >
                  {label}
                </Text>
                {route === 'billeteras' ? (
                  <View className="rounded-full bg-income-subtle px-2 py-0.5">
                    <Text className="font-semibold text-[11px] text-income-text">TNA</Text>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>
      <UserFooter />
    </View>
  );
}
