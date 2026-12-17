import type { BiometricAvailability } from './biometrics';

export const getBiometricAvailability = async (): Promise<BiometricAvailability> => ({
  hasHardware: false,
  isEnrolled: false,
  available: false,
});

export const promptBiometric = async (_reason: string): Promise<boolean> => false;
