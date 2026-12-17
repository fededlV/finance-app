import React, { useEffect } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { ThemeProvider, DarkTheme } from '@react-navigation/native';
import '../global.css';
import { AppLockOverlay } from '../src/components/features/AppLockOverlay';
import { useAuthStore } from '../src/store/useAuthStore';
import { useSecurityStore } from '../src/store/useSecurityStore';

const AMOLEDTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: '#000000',
    card: '#000000',
    border: '#27272a',
    text: '#ffffff',
  },
};

export default function RootLayout() {
  const status = useAuthStore((s) => s.status);
  const error = useAuthStore((s) => s.error);
  const hydrate = useAuthStore((s) => s.hydrate);
  const logout = useAuthStore((s) => s.logout);
  const preferencesHydrated = useSecurityStore((s) => s.preferencesHydrated);
  const isLocked = useSecurityStore((s) => s.isLocked);
  const hydratePreferences = useSecurityStore((s) => s.hydratePreferences);

  useEffect(() => {
    void hydratePreferences();
  }, [hydratePreferences]);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const isAuthenticated = status === 'authenticated';
  const isUnauthenticated = status === 'unauthenticated';
  const locked = Platform.OS !== 'web' && isAuthenticated && isLocked;
  // Content must wait for the lock and privacy preferences, or it would flash unprotected
  const isPreparing = status === 'hydrating' || (isAuthenticated && !preferencesHydrated);

  return (
    <ThemeProvider value={AMOLEDTheme}>
      <SafeAreaProvider style={{ flex: 1, backgroundColor: '#000000' }}>
        {isPreparing ? (
          <View
            testID="auth-hydrating-view"
            className="flex-1 bg-black items-center justify-center px-6"
          >
            <ActivityIndicator size="large" color="#2D6A4F" />
            <Text className="text-zinc-400 text-sm mt-4">Verificando sesión...</Text>
          </View>
        ) : status === 'offline' ? (
          <View
            testID="auth-offline-view"
            className="flex-1 bg-black items-center justify-center px-6"
          >
            <View className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-3xl p-6 items-center">
              <Text className="text-white text-xl font-bold text-center">Sin conexión</Text>
              <Text className="text-zinc-400 text-sm text-center mt-2 mb-6">
                {error ??
                  'No se pudo verificar tu sesión. Revisá tu conexión e intentá nuevamente.'}
              </Text>
              <Pressable
                testID="offline-retry-button"
                onPress={() => void hydrate()}
                className="w-full h-12 rounded-2xl bg-[#2D6A4F] items-center justify-center mb-3"
              >
                <Text className="text-white font-bold">Reintentar</Text>
              </Pressable>
              <Pressable
                testID="offline-login-button"
                onPress={() => void logout()}
                className="w-full h-12 rounded-2xl bg-zinc-900 border border-zinc-800 items-center justify-center"
              >
                <Text className="text-zinc-300 font-semibold">Ir a iniciar sesión</Text>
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
                  contentStyle: { backgroundColor: '#000000' },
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
          </>
        )}
        <StatusBar style="light" />
      </SafeAreaProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1 },
});
