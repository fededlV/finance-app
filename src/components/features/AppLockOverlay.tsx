import React, { useEffect } from 'react';
import { BackHandler, Keyboard, StyleSheet, Text, View } from 'react-native';
import { useAuthStore } from '../../store/useAuthStore';
import { useSecurityStore } from '../../store/useSecurityStore';
import { useThemeColors } from '../../theme/useThemeColors';
import { Button } from '../ui/Button';
import { PajaritoLogo } from '../ui/PajaritoLogo';

/** Opaque gate shown over the mounted app while the biometric lock is active. */
export const AppLockOverlay: React.FC = () => {
  const colors = useThemeColors();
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
    <View
      testID="app-lock-overlay"
      accessibilityViewIsModal
      style={[styles.overlay, { backgroundColor: colors.canvas }]}
    >
      <PajaritoLogo height={44} />
      <Text className="mb-8 mt-4 text-center font-normal text-[15px] text-ink-secondary">
        La app está bloqueada. Confirmá tu identidad para continuar.
      </Text>
      <View className="w-full max-w-md gap-3">
        <Button
          testID="lock-unlock-button"
          label="Desbloquear"
          disabled={isPrompting}
          onPress={() => void unlock()}
        />
        <Button
          testID="lock-logout-button"
          label="Cerrar sesión"
          variant="secondary"
          onPress={() => void logout()}
        />
      </View>
    </View>
  );
};

// Inline styles: covering the content must not depend on className processing
const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
    elevation: 1000,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
});
