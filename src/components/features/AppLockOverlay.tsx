import React, { useEffect } from 'react';
import { BackHandler, Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuthStore } from '../../store/useAuthStore';
import { useSecurityStore } from '../../store/useSecurityStore';

/** Opaque gate shown over the mounted app while the biometric lock is active. */
export const AppLockOverlay: React.FC = () => {
  const unlock = useSecurityStore((s) => s.unlock);
  const isPrompting = useSecurityStore((s) => s.isPrompting);
  const logout = useAuthStore((s) => s.logout);

  useEffect(() => {
    Keyboard.dismiss();
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => subscription.remove();
  }, []);

  // Prompts once per mount; after a cancel only the button prompts again
  useEffect(() => {
    void unlock();
  }, [unlock]);

  return (
    <View testID="app-lock-overlay" accessibilityViewIsModal style={styles.overlay}>
      <Text className="text-white text-3xl font-extrabold tracking-tight">MisFinanzas</Text>
      <Text className="text-zinc-400 text-sm text-center mt-2 mb-8">
        La app está bloqueada. Confirmá tu identidad para continuar.
      </Text>
      <Pressable
        testID="lock-unlock-button"
        accessibilityRole="button"
        disabled={isPrompting}
        onPress={() => void unlock()}
        className="w-full max-w-md h-12 rounded-2xl bg-[#2D6A4F] items-center justify-center mb-3"
      >
        <Text className="text-white font-bold">Desbloquear</Text>
      </Pressable>
      <Pressable
        testID="lock-logout-button"
        accessibilityRole="button"
        onPress={() => void logout()}
        className="w-full max-w-md h-12 rounded-2xl bg-zinc-900 border border-zinc-800 items-center justify-center"
      >
        <Text className="text-zinc-300 font-semibold">Cerrar sesión</Text>
      </Pressable>
    </View>
  );
};

// Inline styles: covering the content must not depend on className processing
const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
    elevation: 1000,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
});
