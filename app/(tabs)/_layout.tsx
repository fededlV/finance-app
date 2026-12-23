import React from 'react';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Tabs } from 'expo-router';
import { MobileTabBar } from '../../src/components/layout/MobileTabBar';
import { NAV_ITEMS } from '../../src/components/layout/navigation';
import { useIsDesktop } from '../../src/components/layout/useIsDesktop';
import { WebSidebar } from '../../src/components/layout/WebSidebar';

const renderSidebar = (props: BottomTabBarProps) => <WebSidebar {...props} />;
const renderTabBar = (props: BottomTabBarProps) => <MobileTabBar {...props} />;

export default function TabsLayout() {
  const isDesktop = useIsDesktop();

  return (
    <Tabs
      tabBar={isDesktop ? renderSidebar : renderTabBar}
      screenOptions={{ headerShown: false, tabBarPosition: isDesktop ? 'left' : 'bottom' }}
    >
      {NAV_ITEMS.map(({ route, label }) => (
        <Tabs.Screen key={route} name={route} options={{ title: label }} />
      ))}
    </Tabs>
  );
}
