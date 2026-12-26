import React, { useEffect, useMemo } from 'react';
import {
  ActivityIndicator,
  AppState,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { ThemeProvider, DarkTheme } from '@react-navigation/native';
import '../global.css';
import { AppLockOverlay } from '../src/components/features/AppLockOverlay';
import {
  disableScreenCaptureProtection,
  enableScreenCaptureProtection,
} from '../src/services/screenCapture';
import { useAuthStore } from '../src/store/useAuthStore';
import { useSecurityStore } from '../src/store/useSecurityStore';
import { useThemeStore } from '../src/store/useThemeStore';
import { APP_FONTS } from '../src/theme/fonts';
import { useThemeColors } from '../src/theme/useThemeColors';

export default function RootLayout() {
  // Not awaited: text falls back to the system font while loading or after an error
  useFonts(APP_FONTS);
  const colors = useThemeColors();
  const scheme = useThemeStore((s) => s.scheme);
  const hydrateTheme = useThemeStore((s) => s.hydrateTheme);
  const watchSystemTheme = useThemeStore((s) => s.watchSystemTheme);
  const status = useAuthStore((s) => s.status);
  const error = useAuthStore((s) => s.error);
  const hydrate = useAuthStore((s) => s.hydrate);
  const logout = useAuthStore((s) => s.logout);
  const preferencesHydrated = useSecurityStore((s) => s.preferencesHydrated);
  const biometricLockEnabled = useSecurityStore((s) => s.biometricLockEnabled);
  const isLocked = useSecurityStore((s) => s.isLocked);
  const isPrompting = useSecurityStore((s) => s.isPrompting);
  const appState = useSecurityStore((s) => s.appState);
  const hydratePreferences = useSecurityStore((s) => s.hydratePreferences);
  const onAppStateChange = useSecurityStore((s) => s.onAppStateChange);

  useEffect(() => {
    void hydrateTheme();
    return watchSystemTheme();
  }, [hydrateTheme, watchSystemTheme]);

  useEffect(() => {
    void hydratePreferences();
  }, [hydratePreferences]);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (Platform.OS === 'web') {
      return undefined;
    }
    void enableScreenCaptureProtection();
    return () => {
      void disableScreenCaptureProtection();
    };
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') {
      return undefined;
    }
    const subscription = AppState.addEventListener('change', (next) =>
      onAppStateChange(next, Date.now()),
    );
    return () => subscription.remove();
  }, [onAppStateChange]);

  const isAuthenticated = status === 'authenticated';
  const isUnauthenticated = status === 'unauthenticated';
  const canLock = Platform.OS !== 'web' && isAuthenticated;
  const locked = canLock && isLocked;
  const showCover =
    canLock && biometricLockEnabled && !isLocked && !isPrompting && appState !== 'active';
  // Content must wait for the lock and privacy preferences, or it would flash unprotected
  const isPreparing = status === 'hydrating' || (isAuthenticated && !preferencesHydrated);

  const navigationTheme = useMemo(
    () => ({
      ...DarkTheme,
      dark: scheme === 'dark',
      colors: {
        ...DarkTheme.colors,
        primary: colors.brand,
        background: colors.canvas,
        card: colors.surface,
        border: colors.line,
        text: colors.ink,
      },
    }),
    [colors, scheme],
  );

  return (
    <ThemeProvider value={navigationTheme}>
      <SafeAreaProvider style={{ flex: 1, backgroundColor: colors.canvas }}>
        {isPreparing ? (
          <View
            testID="auth-hydrating-view"
            className="flex-1 bg-canvas items-center justify-center px-6"
          >
            <ActivityIndicator size="large" color={colors.brand} />
            <Text className="font-normal text-ink-secondary text-sm mt-4">
              Verificando sesión...
            </Text>
          </View>
        ) : status === 'offline' ? (
          <View
            testID="auth-offline-view"
            className="flex-1 bg-canvas items-center justify-center px-6"
          >
            <View className="w-full max-w-md bg-surface border border-line rounded-3xl p-6 items-center">
              <Text className="text-ink text-xl font-bold text-center">Sin conexión</Text>
              <Text className="font-normal text-ink-secondary text-sm text-center mt-2 mb-6">
                {error ??
                  'No se pudo verificar tu sesión. Revisá tu conexión e intentá nuevamente.'}
              </Text>
              <Pressable
                testID="offline-retry-button"
                onPress={() => void hydrate()}
                className="w-full h-12 rounded-2xl bg-brand-fill items-center justify-center mb-3"
              >
                <Text className="text-on-brand font-bold">Reintentar</Text>
              </Pressable>
              <Pressable
                testID="offline-login-button"
                onPress={() => void logout()}
                className="w-full h-12 rounded-2xl bg-raised border border-line items-center justify-center"
              >
                <Text className="text-ink font-semibold">Ir a iniciar sesión</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <>
            <View
              testID="app-content"
              style={styles.content}
              pointerEvents={locked ? 'none' : 'auto'}
              accessibilityElementsHidden={locked}
              importantForAccessibility={locked ? 'no-hide-descendants' : 'auto'}
            >
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: colors.canvas },
                }}
              >
                <Stack.Screen name="index" />
                <Stack.Protected guard={isAuthenticated}>
                  <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                  <Stack.Screen name="agregar-transaccion" />
                  <Stack.Screen name="editar-transaccion" />
                </Stack.Protected>
                <Stack.Protected guard={isUnauthenticated}>
                  <Stack.Screen name="(auth)" options={{ headerShown: false }} />
                </Stack.Protected>
              </Stack>
            </View>
            {locked ? <AppLockOverlay /> : null}
            {showCover ? (
              <View
                testID="app-switcher-cover"
                style={[styles.cover, { backgroundColor: colors.canvas }]}
              />
            ) : null}
          </>
        )}
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      </SafeAreaProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1 },
  cover: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
    elevation: 1000,
  },
});
