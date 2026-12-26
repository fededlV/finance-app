import * as SecureStore from 'expo-secure-store';
import { parseThemePreference, type ThemePreference } from '../types/theme';

export const BIOMETRIC_LOCK_KEY = 'misfinanzas_biometric_lock';
export const PRIVACY_MODE_KEY = 'misfinanzas_privacy_mode';
export const THEME_KEY = 'misfinanzas_theme';

const ENABLED = '1';

const readFlag = async (key: string): Promise<boolean> => {
  try {
    return (await SecureStore.getItemAsync(key)) === ENABLED;
  } catch {
    // Fail closed: a storage fault must not remove the lock or reveal amounts
    return true;
  }
};

const writeFlag = async (key: string, enabled: boolean): Promise<void> => {
  if (enabled) {
    await SecureStore.setItemAsync(key, ENABLED);
  } else {
    await SecureStore.deleteItemAsync(key);
  }
};

export const getBiometricLockEnabled = (): Promise<boolean> => readFlag(BIOMETRIC_LOCK_KEY);

export const setBiometricLockEnabled = (enabled: boolean): Promise<void> =>
  writeFlag(BIOMETRIC_LOCK_KEY, enabled);

export const getPrivacyMode = (): Promise<boolean> => readFlag(PRIVACY_MODE_KEY);

export const setPrivacyMode = (enabled: boolean): Promise<void> =>
  writeFlag(PRIVACY_MODE_KEY, enabled);

export const getThemePreference = async (): Promise<ThemePreference> => {
  try {
    return parseThemePreference(await SecureStore.getItemAsync(THEME_KEY));
  } catch {
    return 'system';
  }
};

export const setThemePreference = (theme: ThemePreference): Promise<void> =>
  SecureStore.setItemAsync(THEME_KEY, theme);
