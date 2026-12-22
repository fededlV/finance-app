import { Platform } from 'react-native';
import * as ScreenCapture from 'expo-screen-capture';
import {
  APP_SWITCHER_BLUR_INTENSITY,
  SCREEN_CAPTURE_KEY,
  disableScreenCaptureProtection,
  enableScreenCaptureProtection,
} from '../src/services/screenCapture';

jest.mock('expo-screen-capture', () => ({
  preventScreenCaptureAsync: jest.fn(async () => undefined),
  allowScreenCaptureAsync: jest.fn(async () => undefined),
  enableAppSwitcherProtectionAsync: jest.fn(async () => undefined),
  disableAppSwitcherProtectionAsync: jest.fn(async () => undefined),
}));

const prevent = jest.mocked(ScreenCapture.preventScreenCaptureAsync);
const allow = jest.mocked(ScreenCapture.allowScreenCaptureAsync);
const enableAppSwitcher = jest.mocked(ScreenCapture.enableAppSwitcherProtectionAsync);
const disableAppSwitcher = jest.mocked(ScreenCapture.disableAppSwitcherProtectionAsync);
const originalOS = Platform.OS;

const setPlatform = (os: 'android' | 'ios' | 'web') => {
  Object.defineProperty(Platform, 'OS', { configurable: true, value: os });
};

describe('screenCapture native adapter (S2)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setPlatform('android');
  });

  afterAll(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: originalOS });
  });

  it('exports expected key and maximum blur intensity constants', () => {
    expect(SCREEN_CAPTURE_KEY).toBe('misfinanzas-app-wide');
    expect(APP_SWITCHER_BLUR_INTENSITY).toBe(1);
  });

  it('enables and disables only FLAG_SECURE capture prevention on Android (S2.1)', async () => {
    setPlatform('android');

    await expect(enableScreenCaptureProtection()).resolves.toBeUndefined();
    expect(prevent).toHaveBeenCalledTimes(1);
    expect(prevent).toHaveBeenCalledWith('misfinanzas-app-wide');
    expect(enableAppSwitcher).not.toHaveBeenCalled();

    await expect(disableScreenCaptureProtection()).resolves.toBeUndefined();
    expect(allow).toHaveBeenCalledTimes(1);
    expect(allow).toHaveBeenCalledWith('misfinanzas-app-wide');
    expect(disableAppSwitcher).not.toHaveBeenCalled();
  });

  it('enables and disables capture prevention and app-switcher blur on iOS (S2.2)', async () => {
    setPlatform('ios');

    await expect(enableScreenCaptureProtection()).resolves.toBeUndefined();
    expect(prevent).toHaveBeenCalledTimes(1);
    expect(prevent).toHaveBeenCalledWith('misfinanzas-app-wide');
    expect(enableAppSwitcher).toHaveBeenCalledTimes(1);
    expect(enableAppSwitcher).toHaveBeenCalledWith(1);

    await expect(disableScreenCaptureProtection()).resolves.toBeUndefined();
    expect(allow).toHaveBeenCalledTimes(1);
    expect(allow).toHaveBeenCalledWith('misfinanzas-app-wide');
    expect(disableAppSwitcher).toHaveBeenCalledTimes(1);
  });

  it('is a runtime no-op when Platform.OS is web (S2.3)', async () => {
    setPlatform('web');

    await expect(enableScreenCaptureProtection()).resolves.toBeUndefined();
    await expect(disableScreenCaptureProtection()).resolves.toBeUndefined();

    expect(prevent).not.toHaveBeenCalled();
    expect(allow).not.toHaveBeenCalled();
    expect(enableAppSwitcher).not.toHaveBeenCalled();
    expect(disableAppSwitcher).not.toHaveBeenCalled();
  });

  it('handles native errors independently without rejecting on iOS (S2.4)', async () => {
    setPlatform('ios');

    prevent.mockRejectedValueOnce(new Error('prevent failed'));
    await expect(enableScreenCaptureProtection()).resolves.toBeUndefined();
    expect(enableAppSwitcher).toHaveBeenCalledTimes(1);
    expect(enableAppSwitcher).toHaveBeenCalledWith(1);

    enableAppSwitcher.mockRejectedValueOnce(new Error('blur failed'));
    await expect(enableScreenCaptureProtection()).resolves.toBeUndefined();
    expect(prevent).toHaveBeenCalledTimes(2);

    allow.mockRejectedValueOnce(new Error('allow failed'));
    await expect(disableScreenCaptureProtection()).resolves.toBeUndefined();
    expect(disableAppSwitcher).toHaveBeenCalledTimes(1);

    disableAppSwitcher.mockRejectedValueOnce(new Error('disable blur failed'));
    await expect(disableScreenCaptureProtection()).resolves.toBeUndefined();
    expect(allow).toHaveBeenCalledTimes(2);
  });
});
