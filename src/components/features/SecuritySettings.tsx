import React, { useCallback, useRef, useState } from 'react';
import { Platform, Switch, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { type BiometricAvailability, getBiometricAvailability } from '../../services/biometrics';
import { useSecurityStore } from '../../store/useSecurityStore';
import { useThemeColors } from '../../theme/useThemeColors';
import { Icon, type IconName } from '../ui/Icon';
import { notifyMessage } from '../../utils/platform';

interface SettingRowProps {
  title: string;
  description: string;
  icon: IconName;
  children: React.ReactNode;
}

function SettingRow({ title, description, icon, children }: SettingRowProps) {
  const colors = useThemeColors();
  return (
    <View className="flex-row items-center gap-3 rounded-2xl bg-raised p-4">
      <View className="h-10 w-10 items-center justify-center rounded-xl bg-brand-subtle">
        <Icon name={icon} size={20} color={colors.brand} />
      </View>
      <View className="flex-1">
        <Text className="font-medium text-[15px] text-ink">{title}</Text>
        <Text className="font-normal text-[13px] text-ink-secondary">{description}</Text>
      </View>
      {children}
    </View>
  );
}

interface SettingSwitchProps extends Omit<SettingRowProps, 'children'> {
  testID: string;
  value: boolean;
  disabled?: boolean;
  onValueChange: (value: boolean) => void;
}

function SettingSwitch({
  testID,
  value,
  disabled = false,
  onValueChange,
  ...row
}: SettingSwitchProps) {
  const colors = useThemeColors();
  return (
    <SettingRow {...row}>
      <Switch
        testID={testID}
        accessibilityLabel={row.title}
        value={value}
        disabled={disabled}
        onValueChange={onValueChange}
        trackColor={{ true: colors['brand-fill'], false: colors['ink-tertiary'] }}
        thumbColor={colors['on-brand']}
      />
    </SettingRow>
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
      icon="fingerprint"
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
    <View className="gap-2">
      <SettingSwitch
        testID="privacy-switch"
        title="Modo privacidad"
        description="Ocultá los montos en toda la app."
        icon="eye"
        value={privacyMode}
        onValueChange={togglePrivacyMode}
      />
      {Platform.OS === 'web' ? null : (
        <>
          <BiometricLockSetting />
          {/* ADR 0003: always on, so there is no control to switch it off */}
          <SettingRow
            title="Protección de capturas"
            description="Bloquea capturas de pantalla y la vista previa de la app."
            icon="lock"
          >
            <Text className="font-semibold text-xs text-income-text">Siempre activa</Text>
          </SettingRow>
        </>
      )}
    </View>
  );
}
