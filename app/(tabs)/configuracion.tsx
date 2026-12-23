/**
 * Propósito: Configuración adaptada a Expo Router.
 * Ubicación: app/(tabs)/configuracion.tsx
 */

import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import appConfig from '../../app.json';
import { SecuritySettings } from '../../src/components/features/SecuritySettings';
import { useIsDesktop } from '../../src/components/layout/useIsDesktop';
import { Button } from '../../src/components/ui/Button';
import { SegmentedControl } from '../../src/components/ui/SegmentedControl';
import { useAuthStore } from '../../src/store/useAuthStore';
import { useThemeStore } from '../../src/store/useThemeStore';
import { confirmAction } from '../../src/utils/platform';

const THEME_OPTIONS = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
  { value: 'system', label: 'Sistema' },
] as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-3 rounded-[20px] border border-line bg-surface p-5">
      <Text accessibilityRole="header" className="font-semibold text-[17px] text-ink">
        {title}
      </Text>
      {children}
    </View>
  );
}

export default function ConfiguracionScreen() {
  const preference = useThemeStore((s) => s.preference);
  const setPreference = useThemeStore((s) => s.setPreference);
  const isDesktop = useIsDesktop();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const logoutAll = useAuthStore((s) => s.logoutAll);

  const displayName = user?.nombre?.trim() || 'Usuario';
  const displayEmail = user?.email ?? '';
  const initial = displayName.charAt(0).toUpperCase();

  const handleLogout = () => {
    confirmAction('Cerrar Sesión', '¿Estás seguro de que deseas salir?', 'Cerrar Sesión', logout);
  };

  const handleLogoutAll = () => {
    confirmAction(
      'Cerrar en todos los dispositivos',
      'Se cerrará tu sesión activa en todos los dispositivos conectados.',
      'Cerrar todas',
      logoutAll,
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-canvas" edges={['top']}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: isDesktop ? 36 : 16, paddingVertical: 16 }}
      >
        <View className="w-full max-w-3xl gap-4">
          <Text accessibilityRole="header" className="font-bold text-[28px] text-ink">
            Ajustes
          </Text>

          <View className="flex-row items-center gap-4 rounded-[20px] border border-line bg-surface p-5">
            <View className="h-14 w-14 items-center justify-center rounded-full bg-brand-subtle">
              <Text className="font-bold text-xl text-brand-text">{initial}</Text>
            </View>
            <View className="flex-1">
              <Text numberOfLines={1} className="font-bold text-xl text-ink">
                {displayName}
              </Text>
              {displayEmail ? (
                <Text numberOfLines={1} className="font-normal text-[13px] text-ink-secondary">
                  {displayEmail}
                </Text>
              ) : null}
            </View>
          </View>

          <Section title="Apariencia">
            <SegmentedControl
              options={THEME_OPTIONS}
              value={preference}
              onChange={(value) => void setPreference(value)}
            />
          </Section>

          <Section title="Seguridad y privacidad">
            <SecuritySettings />
          </Section>

          <Section title="Sesión">
            <Button label="Cerrar sesión" variant="danger" onPress={handleLogout} />
            <Button
              label="Cerrar sesión en todos los dispositivos"
              variant="secondary"
              onPress={handleLogoutAll}
            />
          </Section>

          <Text className="py-4 text-center font-normal text-[13px] text-ink-tertiary">
            Pajarito v{appConfig.expo.version}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
