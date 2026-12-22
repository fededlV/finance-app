import React from 'react';
import { Platform } from 'react-native';
import { render } from '@testing-library/react-native';
import RootLayout from '../app/_layout';
import {
  disableScreenCaptureProtection,
  enableScreenCaptureProtection,
} from '../src/services/screenCapture';
import { useAuthStore, type AuthStatus } from '../src/store/useAuthStore';
import { useSecurityStore } from '../src/store/useSecurityStore';

jest.mock('../global.css', () => ({}));

jest.mock('expo-router', () => {
  const ReactMod = require('react') as typeof React;
  const Stack = () => ReactMod.createElement('Stack', { testID: 'root-stack' });
  Stack.Screen = () => null;
  Stack.Protected = () => null;
  return { Stack };
});

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('@react-navigation/native', () => ({
  ThemeProvider: ({ children }: { children: React.ReactNode }) => children,
  DarkTheme: { colors: {} },
}));

jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

jest.mock('expo-local-authentication', () => ({
  authenticateAsync: jest.fn(async () => ({ success: false, error: 'user_cancel' })),
  hasHardwareAsync: jest.fn(async () => false),
  isEnrolledAsync: jest.fn(async () => false),
}));

jest.mock('../src/services/screenCapture', () => ({
  SCREEN_CAPTURE_KEY: 'misfinanzas-app-wide',
  APP_SWITCHER_BLUR_INTENSITY: 1,
  enableScreenCaptureProtection: jest.fn(async () => undefined),
  disableScreenCaptureProtection: jest.fn(async () => undefined),
}));

const enableMock = jest.mocked(enableScreenCaptureProtection);
const disableMock = jest.mocked(disableScreenCaptureProtection);
const originalOS = Platform.OS;

const setPlatform = (os: 'android' | 'ios' | 'web') => {
  Object.defineProperty(Platform, 'OS', { configurable: true, value: os });
};

const setupStores = (status: AuthStatus) => {
  useSecurityStore.setState({
    ...useSecurityStore.getInitialState(),
    preferencesHydrated: true,
    biometricLockEnabled: false,
    isLocked: false,
    privacyMode: false,
    hydratePreferences: async () => undefined,
  });
  useAuthStore.setState({
    status,
    user:
      status === 'authenticated'
        ? { id: 1, email: 'test@example.com', nombre: 'Test', creado_en: '2026-12-22 00:00:00' }
        : null,
    error: status === 'offline' ? 'Sin conexión' : null,
    submitting: false,
    hydrate: async () => undefined,
    logout: async () => undefined,
  });
};

describe('RootLayout screen capture lifecycle (S3)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setPlatform('android');
  });

  afterAll(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: originalOS });
  });

  it.each<['android' | 'ios', AuthStatus]>([
    ['android', 'hydrating'],
    ['android', 'unauthenticated'],
    ['android', 'offline'],
    ['android', 'authenticated'],
    ['ios', 'hydrating'],
    ['ios', 'unauthenticated'],
    ['ios', 'offline'],
    ['ios', 'authenticated'],
  ])(
    'enables protection on mount and disables on unmount on %s during %s state (S3.1)',
    async (os, status) => {
      setPlatform(os);
      setupStores(status);

      const view = await render(<RootLayout />);

      expect(enableMock).toHaveBeenCalledTimes(1);
      expect(disableMock).not.toHaveBeenCalled();

      await view.unmount();

      expect(disableMock).toHaveBeenCalledTimes(1);
    },
  );

  it('does not invoke screen capture protection on Web (S3.2)', async () => {
    setPlatform('web');
    setupStores('authenticated');

    const view = await render(<RootLayout />);
    await view.unmount();

    expect(enableMock).not.toHaveBeenCalled();
    expect(disableMock).not.toHaveBeenCalled();
  });
});
