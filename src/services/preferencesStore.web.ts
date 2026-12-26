import { parseThemePreference, type ThemePreference } from '../types/theme';

export const PRIVACY_MODE_KEY = 'misfinanzas_privacy_mode';
export const THEME_KEY = 'misfinanzas_theme';

const ENABLED = '1';

// Holds the last value that localStorage refused to store
let memoryFallback: boolean | null = null;

// The biometric lock does not exist on Web
export const getBiometricLockEnabled = async (): Promise<boolean> => false;

export const setBiometricLockEnabled = async (_enabled: boolean): Promise<void> => undefined;

export const getPrivacyMode = async (): Promise<boolean> => {
  if (memoryFallback !== null) {
    return memoryFallback;
  }
  try {
    return window.localStorage.getItem(PRIVACY_MODE_KEY) === ENABLED;
  } catch {
    return false;
  }
};

export const setPrivacyMode = async (enabled: boolean): Promise<void> => {
  try {
    if (enabled) {
      window.localStorage.setItem(PRIVACY_MODE_KEY, ENABLED);
    } else {
      window.localStorage.removeItem(PRIVACY_MODE_KEY);
    }
    memoryFallback = null;
  } catch {
    memoryFallback = enabled;
  }
};

export const getThemePreference = async (): Promise<ThemePreference> => {
  try {
    return parseThemePreference(window.localStorage.getItem(THEME_KEY));
  } catch {
    return 'system';
  }
};

export const setThemePreference = async (theme: ThemePreference): Promise<void> => {
  window.localStorage.setItem(THEME_KEY, theme);
};
