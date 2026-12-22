import React from 'react';
import { AppState, BackHandler, Keyboard, Platform, type AppStateStatus } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import RootLayout from '../app/_layout';
import { useAuthStore } from '../src/store/useAuthStore';
import { useSecurityStore } from '../src/store/useSecurityStore';

// Runs in the commit that mounts Stack, so a test can inspect that exact frame
const mockOnStackMount = jest.fn();

jest.mock('../global.css', () => ({}));

jest.mock('expo-router', () => {
  const ReactMod = require('react') as typeof React;
  const Stack = () => {
    ReactMod.useEffect(() => mockOnStackMount(), []);
    return ReactMod.createElement('Stack', { testID: 'root-stack' });
  };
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
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

jest.mock('expo-local-authentication', () => ({
  authenticateAsync: jest.fn(),
  hasHardwareAsync: jest.fn(async () => true),
  isEnrolledAsync: jest.fn(async () => true),
}));

jest.mock('expo-screen-capture', () => ({
  preventScreenCaptureAsync: jest.fn(async () => undefined),
  allowScreenCaptureAsync: jest.fn(async () => undefined),
  enableAppSwitcherProtectionAsync: jest.fn(async () => undefined),
  disableAppSwitcherProtectionAsync: jest.fn(async () => undefined),
}));

type PromptResult = LocalAuthentication.LocalAuthenticationResult;

const LOCK_KEY = 'misfinanzas_biometric_lock';
const SUCCESS: PromptResult = { success: true };
const CANCEL: PromptResult = { success: false, error: 'user_cancel' };
const T0 = 1_000_000;

const getItem = jest.mocked(SecureStore.getItemAsync);
const authenticate = jest.mocked(LocalAuthentication.authenticateAsync);
const originalOS = Platform.OS;
const hydrateMock = jest.fn(async () => undefined);
const logoutMock = jest.fn(async () => undefined);
const removeAppStateListener = jest.fn();
const removeBackHandler = jest.fn();

let emitAppState: ((next: AppStateStatus) => void) | undefined;
let pressBack: (() => boolean | null | undefined) | undefined;
let dismissKeyboard: jest.SpyInstance;
let now: number;

const hidden = { includeHiddenElements: true };
const content = () => screen.getByTestId('app-content', hidden);
const overlayButton = () => screen.queryByTestId('lock-unlock-button');
const cover = () => screen.queryByTestId('app-switcher-cover', hidden);

const changeAppState = async (next: AppStateStatus, at: number) => {
  now = at;
  await act(async () => emitAppState?.(next));
};

const storeLock = (value: string | null) =>
  getItem.mockImplementation(async (key) => (key === LOCK_KEY ? value : null));

beforeEach(() => {
  jest.clearAllMocks();
  mockOnStackMount.mockReset();
  emitAppState = undefined;
  pressBack = undefined;
  now = T0;
  storeLock('1');
  authenticate.mockReset().mockResolvedValue(CANCEL);

  jest.spyOn(Date, 'now').mockImplementation(() => now);
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    emitAppState = listener as (next: AppStateStatus) => void;
    return { remove: removeAppStateListener };
  });
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_type, handler) => {
    pressBack = handler;
    return { remove: removeBackHandler };
  });
  dismissKeyboard = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => undefined);

  useSecurityStore.setState(useSecurityStore.getInitialState(), true);
  useAuthStore.setState({
    status: 'authenticated',
    error: null,
    hydrate: hydrateMock,
    logout: logoutMock,
  });
});

afterEach(() => {
  Platform.OS = originalOS;
  jest.restoreAllMocks();
});

describe('cold start (P1.3 S4)', () => {
  it.each([
    ['is enabled', (release: (v: string | null) => void) => release('1')],
    [
      'cannot be read',
      (_release: (v: string | null) => void, fail: (e: Error) => void) =>
        fail(new Error('keystore')),
    ],
  ])('never shows content before the overlay when the lock %s', async (_name, settle) => {
    let release!: (v: string | null) => void;
    let fail!: (e: Error) => void;
    const read = new Promise<string | null>((resolve, reject) => {
      release = resolve;
      fail = reject;
    });
    getItem.mockImplementation((key) => (key === LOCK_KEY ? read : Promise.resolve(null)));

    await render(<RootLayout />);
    expect(hydrateMock).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('auth-hydrating-view')).toBeTruthy();
    expect(screen.queryByTestId('root-stack', hidden)).toBeNull();

    let overlayInFirstFrame: boolean | undefined;
    mockOnStackMount.mockImplementation(() => {
      overlayInFirstFrame = overlayButton() !== null;
    });
    await act(async () => settle(release, fail));
    expect(screen.getByTestId('root-stack', hidden)).toBeTruthy();
    expect(overlayButton()).toBeTruthy();
    expect(overlayInFirstFrame).toBe(true);
  });

  it('shows content without overlay or prompt when the lock is off', async () => {
    storeLock(null);
    await render(<RootLayout />);

    expect(screen.getByTestId('root-stack')).toBeTruthy();
    expect(overlayButton()).toBeNull();
    expect(content().props.pointerEvents).toBe('auto');
    expect(authenticate).not.toHaveBeenCalled();
  });

  it('does not render the overlay on the login screen', async () => {
    useAuthStore.setState({ status: 'unauthenticated' });
    await render(<RootLayout />);

    expect(useSecurityStore.getState().isLocked).toBe(true);
    expect(overlayButton()).toBeNull();
    expect(authenticate).not.toHaveBeenCalled();
  });
});

describe('overlay containment (P1.3 S4, S7)', () => {
  it('blocks touch, accessibility, Back and keyboard while locked', async () => {
    await render(<RootLayout />);

    expect(content().props).toMatchObject({
      pointerEvents: 'none',
      accessibilityElementsHidden: true,
      importantForAccessibility: 'no-hide-descendants',
    });
    expect(pressBack?.()).toBe(true);
    expect(dismissKeyboard).toHaveBeenCalled();
  });

  it('prompts once on mount, stays locked after a cancel and retries only on press', async () => {
    await render(<RootLayout />);
    expect(authenticate).toHaveBeenCalledTimes(1);
    expect(overlayButton()).toBeTruthy();

    authenticate.mockResolvedValue(SUCCESS);
    await fireEvent.press(screen.getByTestId('lock-unlock-button'));
    expect(authenticate).toHaveBeenCalledTimes(2);

    expect(overlayButton()).toBeNull();
    expect(removeBackHandler).toHaveBeenCalledTimes(1);
    expect(content().props).toMatchObject({
      pointerEvents: 'auto',
      accessibilityElementsHidden: false,
      importantForAccessibility: 'auto',
    });
    // Same Stack instance: navigation and typed values survive the lock
    expect(mockOnStackMount).toHaveBeenCalledTimes(1);
  });

  it('logs out once from the overlay', async () => {
    await render(<RootLayout />);
    await fireEvent.press(screen.getByTestId('lock-logout-button'));
    expect(logoutMock).toHaveBeenCalledTimes(1);
  });
});

describe('AppState wiring and app-switcher cover (P1.3 S6)', () => {
  const renderUnlocked = async () => {
    authenticate.mockResolvedValue(SUCCESS);
    await render(<RootLayout />);
    expect(overlayButton()).toBeNull();
    authenticate.mockClear().mockResolvedValue(CANCEL);
  };

  it.each([
    ['stays unlocked before the grace period ends', 29_999, false],
    ['locks and prompts once the grace period ends', 30_000, true],
  ])('%s', async (_name, elapsed, locked) => {
    await renderUnlocked();
    await changeAppState('background', T0);
    await changeAppState('active', T0 + elapsed);

    expect(overlayButton() !== null).toBe(locked);
    expect(authenticate).toHaveBeenCalledTimes(locked ? 1 : 0);
  });

  it.each<AppStateStatus>(['inactive', 'background'])('covers content while %s', async (state) => {
    await renderUnlocked();
    expect(cover()).toBeNull();
    await changeAppState(state, T0);
    expect(cover()).toBeTruthy();
    await changeAppState('active', T0 + 1);
    expect(cover()).toBeNull();
  });

  it.each([
    ['locked', () => useSecurityStore.setState({ isLocked: true })],
    ['prompting', () => useSecurityStore.setState({ isPrompting: true })],
    ['unauthenticated', () => useAuthStore.setState({ status: 'unauthenticated' })],
    ['the lock is disabled', () => useSecurityStore.setState({ biometricLockEnabled: false })],
  ])('does not render the cover when %s', async (_name, arrange) => {
    await renderUnlocked();
    await changeAppState('inactive', T0);
    expect(cover()).toBeTruthy();
    await act(async () => arrange());
    expect(cover()).toBeNull();
  });

  it('registers one listener and removes it on unmount', async () => {
    const view = await render(<RootLayout />);
    await changeAppState('inactive', T0);
    expect(AppState.addEventListener).toHaveBeenCalledTimes(1);
    await view.unmount();
    expect(removeAppStateListener).toHaveBeenCalledTimes(1);
  });
});

describe('Web (P1.3 S8)', () => {
  it('never locks, covers or listens, even with a stored lock and a forced locked state', async () => {
    Platform.OS = 'web';
    await render(<RootLayout />);
    expect(useSecurityStore.getState().biometricLockEnabled).toBe(false);
    expect(AppState.addEventListener).not.toHaveBeenCalled();

    const forced = { biometricLockEnabled: true, appState: 'background' as const };
    await act(async () => useSecurityStore.setState({ ...forced, isLocked: true }));
    expect(overlayButton()).toBeNull();
    expect(content().props.pointerEvents).toBe('auto');

    await act(async () => useSecurityStore.setState({ ...forced, isLocked: false }));
    expect(cover()).toBeNull();
    expect(authenticate).not.toHaveBeenCalled();
  });
});
