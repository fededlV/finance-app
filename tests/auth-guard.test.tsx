import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import IndexScreen from '../app/index';
import RootLayout from '../app/_layout';
import { useAuthStore } from '../src/store/useAuthStore';
import { useSecurityStore } from '../src/store/useSecurityStore';

const capturedProtected: Array<{ guard: boolean; screens: string[] }> = [];
const capturedRedirects: string[] = [];

jest.mock('../global.css', () => ({}));

jest.mock('expo-router', () => {
  const ReactMod = require('react') as typeof React;
  const StackScreen = ({ name }: { name: string }) =>
    ReactMod.createElement('Screen', { testID: `screen-${name}` });
  const StackProtected = ({ guard, children }: { guard: boolean; children: React.ReactNode }) => {
    const names = ReactMod.Children.toArray(children)
      .map((child) => (ReactMod.isValidElement<{ name?: string }>(child) ? child.props.name : null))
      .filter((n): n is string => Boolean(n));
    capturedProtected.push({ guard, screens: names });
    return guard ? ReactMod.createElement(ReactMod.Fragment, null, children) : null;
  };
  const Stack = ({ children }: { children: React.ReactNode }) =>
    ReactMod.createElement('Stack', { testID: 'root-stack' }, children);
  Stack.Screen = StackScreen;
  Stack.Protected = StackProtected;

  const Redirect = ({ href }: { href: string }) => {
    capturedRedirects.push(href);
    return ReactMod.createElement('Redirect', { testID: `redirect-${href}` });
  };

  return { Stack, Redirect };
});

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('@react-navigation/native', () => ({
  ThemeProvider: ({ children }: { children: React.ReactNode }) => children,
  DarkTheme: { colors: {} },
}));

jest.mock('expo-status-bar', () => ({
  StatusBar: () => null,
}));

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

jest.mock('expo-screen-capture', () => ({
  preventScreenCaptureAsync: jest.fn(async () => undefined),
  allowScreenCaptureAsync: jest.fn(async () => undefined),
  enableAppSwitcherProtectionAsync: jest.fn(async () => undefined),
  disableAppSwitcherProtectionAsync: jest.fn(async () => undefined),
}));

describe('RootLayout Stack.Protected guard & IndexScreen redirect (S5)', () => {
  const hydrateMock = jest.fn(async () => undefined);
  const logoutMock = jest.fn(async () => undefined);

  beforeEach(() => {
    capturedProtected.length = 0;
    capturedRedirects.length = 0;
    jest.clearAllMocks();
    useSecurityStore.setState({
      ...useSecurityStore.getInitialState(),
      preferencesHydrated: true,
      hydratePreferences: async () => undefined,
    });
    useAuthStore.setState({
      status: 'hydrating',
      user: null,
      error: null,
      submitting: false,
      hydrate: hydrateMock,
      logout: logoutMock,
    });
  });

  it('does not mount Stack while hydrating or offline, and wires offline retry + logout', async () => {
    const hydratingView = await render(<RootLayout />);
    expect(hydrateMock).toHaveBeenCalledTimes(1);
    expect(hydratingView.getByTestId('auth-hydrating-view')).toBeTruthy();
    expect(hydratingView.queryByTestId('root-stack')).toBeNull();
    await hydratingView.unmount();

    useAuthStore.setState({ status: 'offline', error: 'Sin red' });
    const offlineView = await render(<RootLayout />);
    expect(offlineView.getByTestId('auth-offline-view')).toBeTruthy();
    expect(offlineView.queryByTestId('root-stack')).toBeNull();

    await fireEvent.press(offlineView.getByTestId('offline-retry-button'));
    expect(hydrateMock).toHaveBeenCalledTimes(3);

    await fireEvent.press(offlineView.getByTestId('offline-login-button'));
    expect(logoutMock).toHaveBeenCalledTimes(1);
    await offlineView.unmount();
  });

  it('gates (tabs), agregar-transaccion, and editar-transaccion behind authenticated guard and redirects index', async () => {
    // Unauthenticated
    useAuthStore.setState({ status: 'unauthenticated' });
    const unauthLayout = await render(<RootLayout />);
    expect(capturedProtected).toEqual([
      { guard: false, screens: ['(tabs)', 'agregar-transaccion', 'editar-transaccion'] },
      { guard: true, screens: ['(auth)'] },
    ]);
    await unauthLayout.unmount();

    const unauthIndex = await render(<IndexScreen />);
    expect(capturedRedirects).toEqual(['/(auth)/login']);
    await unauthIndex.unmount();

    // Authenticated
    capturedProtected.length = 0;
    capturedRedirects.length = 0;
    useAuthStore.setState({ status: 'authenticated' });
    const authLayout = await render(<RootLayout />);
    expect(capturedProtected).toEqual([
      { guard: true, screens: ['(tabs)', 'agregar-transaccion', 'editar-transaccion'] },
      { guard: false, screens: ['(auth)'] },
    ]);
    await authLayout.unmount();

    const authIndex = await render(<IndexScreen />);
    expect(capturedRedirects).toEqual(['/(tabs)']);
    await authIndex.unmount();
  });
});
