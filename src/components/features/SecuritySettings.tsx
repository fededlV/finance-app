import React, { useCallback, useRef, useState } from 'react';
import { Platform, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { type BiometricAvailability, getBiometricAvailability } from '../../services/biometrics';
import { useSecurityStore } from '../../store/useSecurityStore';
import { notifyMessage } from '../../utils/platform';

interface SettingSwitchProps {
  testID: string;
  title: string;
  description: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  value: boolean;
  disabled?: boolean;
  onValueChange: (value: boolean) => void;
}

function SettingSwitch({
  testID,
  title,
  description,
  icon,
  value,
  disabled = false,
  onValueChange,
}: SettingSwitchProps) {
  return (
    <View className="flex-row items-center p-4 rounded-2xl mb-2 bg-gray-50 dark:bg-zinc-900">
      <View className="w-10 h-10 rounded-full items-center justify-center bg-gray-200 dark:bg-zinc-800">
        <Ionicons name={icon} size={20} color="#666" />
      </View>
      <View className="flex-1 mx-3">
        <Text className="font-semibold text-gray-700 dark:text-zinc-300">{title}</Text>
        <Text className="text-xs text-gray-500 dark:text-zinc-500 mt-0.5">{description}</Text>
      </View>
      <Switch
        testID={testID}
        accessibilityLabel={title}
        value={value}
        disabled={disabled}
        onValueChange={onValueChange}
        trackColor={{ true: '#2D6A4F' }}
      />
    </View>
  );
}

// null means usable; iOS reports a denied Face ID permission as missing hardware
const getUnavailableHint = ({ hasHardware, available }: BiometricAvailability): string | null => {
  if (available) {
    return null;
  }
  return hasHardware
    ? 'Configurá una huella o rostro en los ajustes del dispositivo.'
    : 'Face ID no está disponible o el permiso fue denegado. Revisalo en Ajustes.';
};

function BiometricLockSetting() {
  const lockEnabled = useSecurityStore((s) => s.biometricLockEnabled);
  const enableBiometricLock = useSecurityStore((s) => s.enableBiometricLock);
  const disableBiometricLock = useSecurityStore((s) => s.disableBiometricLock);
  const [availability, setAvailability] = useState<BiometricAvailability | null>(null);
  const latestRead = useRef(0);

  const refreshAvailability = useCallback(async () => {
    latestRead.current += 1;
    const read = latestRead.current;
    const next = await getBiometricAvailability();
    if (read === latestRead.current) {
      setAvailability(next);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refreshAvailability();
    }, [refreshAvailability]),
  );

  const handleChange = async (enable: boolean) => {
    const result = await (enable ? enableBiometricLock() : disableBiometricLock());
    if (result === 'error') {
      notifyMessage('Error', 'No se pudo guardar el cambio del bloqueo biométrico.');
    }
    if (enable && result !== 'enabled') {
      await refreshAvailability();
    }
  };

  // An enabled lock always stays switchable, so the user can turn it off
  if (!lockEnabled) {
    if (!availability || (!availability.hasHardware && Platform.OS === 'android')) {
      return null;
    }
  }
  const hint = lockEnabled || !availability ? null : getUnavailableHint(availability);

  return (
    <SettingSwitch
      testID="biometric-lock-switch"
      title="Bloqueo biométrico"
      description={hint ?? 'Pedí huella o rostro al abrir la app.'}
      icon="finger-print-outline"
      value={lockEnabled}
      disabled={hint !== null}
      onValueChange={(value) => void handleChange(value)}
    />
  );
}

export function SecuritySettings() {
  const privacyMode = useSecurityStore((s) => s.privacyMode);
  const togglePrivacyMode = useSecurityStore((s) => s.togglePrivacyMode);

  return (
    <View className="mb-6">
      <SettingSwitch
        testID="privacy-switch"
        title="Modo privacidad"
        description="Ocultá los montos en toda la app."
        icon="eye-off-outline"
        value={privacyMode}
        onValueChange={togglePrivacyMode}
      />
      {Platform.OS !== 'web' && <BiometricLockSetting />}
    </View>
  );
}
