import React from 'react';
import { Platform } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { useFonts } from 'expo-font';
import RootLayout from '../app/_layout';
import { useAuthStore } from '../src/store/useAuthStore';
import { useSecurityStore } from '../src/store/useSecurityStore';

jest.mock('expo-font', () => ({ useFonts: jest.fn() }));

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

const { theme } = require('../tailwind.config.js') as {
  theme: { fontFamily: Record<string, string[]> };
};
const originalOS = Platform.OS;

beforeEach(() => {
  Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
  useSecurityStore.setState({
    ...useSecurityStore.getInitialState(),
    preferencesHydrated: true,
    biometricLockEnabled: true,
    hydratePreferences: async () => undefined,
    unlock: jest.fn(async () => false),
  });
  useAuthStore.setState({
    status: 'authenticated',
    user: { id: 1, email: 'ana@example.com', nombre: 'Ana', creado_en: '2026-12-22 00:00:00' },
    hydrate: async () => undefined,
  });
});

afterAll(() => {
  Object.defineProperty(Platform, 'OS', { configurable: true, value: originalOS });
});

describe('fonts that are not available (S1.5)', () => {
  it.each<[string, ReturnType<typeof useFonts>]>([
    ['still loading', [false, null]],
    ['failed', [false, new Error('font')]],
  ])('keeps the content, the lock, and the cover when fonts are %s', async (_name, result) => {
    jest.mocked(useFonts).mockReturnValue(result);
    useSecurityStore.setState({ isLocked: true });
    const view = await render(<RootLayout />);
    expect(screen.getByTestId('root-stack', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByTestId('app-lock-overlay')).toBeTruthy();
    await view.unmount();

    useSecurityStore.setState({ isLocked: false, appState: 'inactive' });
    await render(<RootLayout />);
    expect(screen.getByTestId('root-stack')).toBeTruthy();
    expect(screen.getByTestId('app-switcher-cover')).toBeTruthy();
  });

  it('falls back to the system font on Web', () => {
    for (const family of Object.values(theme.fontFamily)) {
      expect(family[0]).toMatch(/^PlusJakartaSans_/);
      expect(family.slice(1)).toEqual(['system-ui', 'sans-serif']);
    }
  });
});
