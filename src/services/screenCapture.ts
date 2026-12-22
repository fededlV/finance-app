import { Platform } from 'react-native';

type ScreenCaptureModule = typeof import('expo-screen-capture');

export const SCREEN_CAPTURE_KEY = 'misfinanzas-app-wide';
export const APP_SWITCHER_BLUR_INTENSITY = 1;

const warnInDev = (context: string): void => {
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    console.warn(`[screenCapture] ${context}`);
  }
};

const loadScreenCaptureModule = (): ScreenCaptureModule | null => {
  try {
    return require('expo-screen-capture') as ScreenCaptureModule;
  } catch {
    warnInDev('expo-screen-capture native module unavailable; skipping screen capture guard.');
    return null;
  }
};

export const enableScreenCaptureProtection = async (): Promise<void> => {
  if (Platform.OS === 'web') {
    return;
  }

  const ScreenCapture = loadScreenCaptureModule();
  if (!ScreenCapture) {
    return;
  }

  try {
    await ScreenCapture.preventScreenCaptureAsync(SCREEN_CAPTURE_KEY);
  } catch {
    warnInDev('preventScreenCaptureAsync failed; continuing without FLAG_SECURE.');
  }

  if (Platform.OS === 'ios') {
    try {
      await ScreenCapture.enableAppSwitcherProtectionAsync(APP_SWITCHER_BLUR_INTENSITY);
    } catch {
      warnInDev('enableAppSwitcherProtectionAsync failed; continuing without iOS blur.');
    }
  }
};

export const disableScreenCaptureProtection = async (): Promise<void> => {
  if (Platform.OS === 'web') {
    return;
  }

  const ScreenCapture = loadScreenCaptureModule();
  if (!ScreenCapture) {
    return;
  }

  try {
    await ScreenCapture.allowScreenCaptureAsync(SCREEN_CAPTURE_KEY);
  } catch {
    warnInDev('allowScreenCaptureAsync failed during cleanup.');
  }

  if (Platform.OS === 'ios') {
    try {
      await ScreenCapture.disableAppSwitcherProtectionAsync();
    } catch {
      warnInDev('disableAppSwitcherProtectionAsync failed during cleanup.');
    }
  }
};
