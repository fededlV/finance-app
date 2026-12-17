import React from 'react';
import { Alert, Platform } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import ConfiguracionScreen from '../app/(tabs)/configuracion';
import { useSecurityStore } from '../src/store/useSecurityStore';

let mockFocus: (() => void) | undefined;

jest.mock('@react-navigation/native', () => {
  const ReactMod = require('react') as typeof React;
  return {
    useFocusEffect: (effect: () => void) => {
      mockFocus = effect;
      ReactMod.useEffect(effect, [effect]);
    },
  };
});

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

jest.mock('nativewind', () => ({
  useColorScheme: () => ({ colorScheme: 'dark', setColorScheme: jest.fn() }),
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

jest.mock('expo-local-authentication', () => ({
  authenticateAsync: jest.fn(),
  hasHardwareAsync: jest.fn(),
  isEnrolledAsync: jest.fn(),
}));

const ENROLL_HINT = 'Configurá una huella o rostro en los ajustes del dispositivo.';
const IOS_HINT = 'Face ID no está disponible o el permiso fue denegado. Revisalo en Ajustes.';

const hasHardware = jest.mocked(LocalAuthentication.hasHardwareAsync);
const isEnrolled = jest.mocked(LocalAuthentication.isEnrolledAsync);
const authenticate = jest.mocked(LocalAuthentication.authenticateAsync);
const originalOS = Platform.OS;
let alertSpy: jest.SpyInstance;

const lockSwitch = () => screen.queryByTestId('biometric-lock-switch');
// The Android host switch uses on/enabled instead of value/disabled
const lockState = () => {
  const props = lockSwitch()?.props ?? {};
  return {
    value: props.value ?? props.on,
    disabled: props.disabled === true || props.enabled === false,
  };
};
const toggleLock = (value: boolean) =>
  fireEvent(screen.getByTestId('biometric-lock-switch'), 'valueChange', value);

const setDevice = (hardware: boolean, enrolled: boolean) => {
  hasHardware.mockResolvedValue(hardware);
  isEnrolled.mockResolvedValue(enrolled);
};

beforeEach(() => {
  jest.clearAllMocks();
  mockFocus = undefined;
  Platform.OS = 'ios';
  setDevice(true, true);
  authenticate.mockResolvedValue({ success: true });
  jest.mocked(SecureStore.getItemAsync).mockResolvedValue(null);
  jest.mocked(SecureStore.setItemAsync).mockResolvedValue(undefined);
  jest.mocked(SecureStore.deleteItemAsync).mockResolvedValue(undefined);
  alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  useSecurityStore.setState(useSecurityStore.getInitialState(), true);
});

afterEach(() => {
  Platform.OS = originalOS;
  alertSpy.mockRestore();
});

describe('biometric lock row states (P1.3 S8)', () => {
  it.each([
    ['ios', true, true, false, 'enabled', null],
    ['android', true, true, false, 'enabled', null],
    ['ios', true, false, false, 'disabled', ENROLL_HINT],
    ['android', true, false, false, 'disabled', ENROLL_HINT],
    ['ios', false, false, false, 'disabled', IOS_HINT],
    ['android', false, false, false, 'absent', null],
    // An enabled lock must always be possible to turn off
    ['ios', false, false, true, 'enabled', null],
    ['android', false, false, true, 'enabled', null],
    ['android', true, false, true, 'enabled', null],
  ] as const)(
    '%s hardware=%s enrolled=%s lock=%s -> %s',
    async (os, hardware, enrolled, lockOn, expected, hint) => {
      Platform.OS = os;
      setDevice(hardware, enrolled);
      useSecurityStore.setState({ biometricLockEnabled: lockOn });
      await render(<ConfiguracionScreen />);

      if (expected === 'absent') {
        expect(lockSwitch()).toBeNull();
      } else {
        expect(lockState().disabled).toBe(expected === 'disabled');
        expect(lockState().value).toBe(lockOn);
      }
      for (const text of [ENROLL_HINT, IOS_HINT]) {
        expect(screen.queryAllByText(text)).toHaveLength(text === hint ? 1 : 0);
      }
      expect(screen.getByTestId('privacy-switch')).toBeTruthy();
    },
  );

  it('renders neither switch nor hint while availability is pending', async () => {
    hasHardware.mockReturnValue(new Promise(() => undefined));
    await render(<ConfiguracionScreen />);
    expect(lockSwitch()).toBeNull();
    expect(screen.queryByText(ENROLL_HINT)).toBeNull();
    expect(screen.queryByText(IOS_HINT)).toBeNull();
  });

  it('keeps the switch while availability is pending if the lock is on', async () => {
    hasHardware.mockReturnValue(new Promise(() => undefined));
    useSecurityStore.setState({ biometricLockEnabled: true });
    await render(<ConfiguracionScreen />);
    expect(lockState().value).toBe(true);
  });

  it('re-reads availability on focus', async () => {
    setDevice(true, false);
    await render(<ConfiguracionScreen />);
    expect(screen.getByText(ENROLL_HINT)).toBeTruthy();

    setDevice(true, true);
    await act(async () => mockFocus?.());
    expect(screen.queryByText(ENROLL_HINT)).toBeNull();
    expect(lockState().disabled).toBe(false);
  });

  it('ignores an older availability read that resolves last', async () => {
    let resolveFirst!: (value: boolean) => void;
    hasHardware.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveFirst = resolve;
      }),
    );
    await render(<ConfiguracionScreen />);
    await act(async () => mockFocus?.());
    expect(lockState().disabled).toBe(false);

    await act(async () => resolveFirst(false));
    expect(lockState().disabled).toBe(false);
    expect(screen.queryByText(IOS_HINT)).toBeNull();
  });
});

describe('biometric lock toggle (P1.3 S8)', () => {
  it('enables after a successful prompt and disables without another one', async () => {
    await render(<ConfiguracionScreen />);
    await toggleLock(true);
    expect(lockState().value).toBe(true);
    expect(alertSpy).not.toHaveBeenCalled();

    await toggleLock(false);
    expect(lockState().value).toBe(false);
    expect(authenticate).toHaveBeenCalledTimes(1);
    expect(alertSpy).not.toHaveBeenCalled();
  });

  it('shows the iOS hint right after a Face ID denial, without refocusing', async () => {
    authenticate.mockImplementation(async () => {
      setDevice(false, false);
      return { success: false, error: 'not_available' };
    });
    await render(<ConfiguracionScreen />);
    await toggleLock(true);
    expect(lockState().value).toBe(false);
    expect(screen.getByText(IOS_HINT)).toBeTruthy();
    expect(alertSpy).not.toHaveBeenCalled();
  });

  it('notifies and stays off when enabling cannot be stored', async () => {
    jest.mocked(SecureStore.setItemAsync).mockRejectedValue(new Error('keystore'));
    await render(<ConfiguracionScreen />);
    hasHardware.mockClear();
    await toggleLock(true);
    expect(lockState().value).toBe(false);
    expect(alertSpy).toHaveBeenCalledTimes(1);
    expect(hasHardware).toHaveBeenCalledTimes(1);
  });

  it('notifies and stays on when disabling cannot be stored', async () => {
    jest.mocked(SecureStore.deleteItemAsync).mockRejectedValue(new Error('keystore'));
    useSecurityStore.setState({ biometricLockEnabled: true });
    await render(<ConfiguracionScreen />);
    await toggleLock(false);
    expect(lockState().value).toBe(true);
    expect(alertSpy).toHaveBeenCalledTimes(1);
  });
});

describe('privacy switch and Web (P1.3 S8)', () => {
  it.each(['ios', 'web'] as const)('toggles Privacy Mode on %s', async (os) => {
    Platform.OS = os;
    await render(<ConfiguracionScreen />);
    await fireEvent(screen.getByTestId('privacy-switch'), 'valueChange', true);
    expect(useSecurityStore.getState().privacyMode).toBe(true);
    expect(screen.getByTestId('privacy-switch').props.value).toBe(true);
  });

  it('never offers the lock on Web, even with a stored lock preference', async () => {
    Platform.OS = 'web';
    jest.mocked(SecureStore.getItemAsync).mockResolvedValue('1');
    await useSecurityStore.getState().hydratePreferences();
    await render(<ConfiguracionScreen />);
    expect(useSecurityStore.getState().biometricLockEnabled).toBe(false);
    expect(lockSwitch()).toBeNull();
    expect(screen.queryByText(IOS_HINT)).toBeNull();
    expect(hasHardware).not.toHaveBeenCalled();
  });
});
