import * as LocalAuthentication from 'expo-local-authentication';

export interface BiometricAvailability {
  hasHardware: boolean;
  isEnrolled: boolean;
  available: boolean;
}

export const getBiometricAvailability = async (): Promise<BiometricAvailability> => {
  try {
    const [hasHardware, isEnrolled] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
    ]);
    return { hasHardware, isEnrolled, available: hasHardware && isEnrolled };
  } catch {
    return { hasHardware: false, isEnrolled: false, available: false };
  }
};

export const promptBiometric = async (reason: string): Promise<boolean> => {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: reason,
      cancelLabel: 'Cancelar',
      disableDeviceFallback: false,
    });
    return result.success === true;
  } catch {
    return false;
  }
};
