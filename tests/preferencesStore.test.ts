import * as SecureStore from 'expo-secure-store';
import {
  BIOMETRIC_LOCK_KEY,
  PRIVACY_MODE_KEY,
  THEME_KEY,
  getBiometricLockEnabled,
  getPrivacyMode,
  getThemePreference,
  setBiometricLockEnabled,
  setPrivacyMode,
  setThemePreference,
} from '../src/services/preferencesStore';

const mockStore = new Map<string, string>();

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (k: string) => mockStore.get(k) ?? null),
  setItemAsync: jest.fn(async (k: string, v: string) => {
    mockStore.set(k, v);
  }),
  deleteItemAsync: jest.fn(async (k: string) => {
    mockStore.delete(k);
  }),
}));

const getItem = jest.mocked(SecureStore.getItemAsync);
const setItem = jest.mocked(SecureStore.setItemAsync);
const deleteItem = jest.mocked(SecureStore.deleteItemAsync);

describe.each([
  {
    name: 'biometric lock',
    key: 'misfinanzas_biometric_lock',
    exportedKey: BIOMETRIC_LOCK_KEY,
    get: getBiometricLockEnabled,
    set: setBiometricLockEnabled,
  },
  {
    name: 'privacy mode',
    key: 'misfinanzas_privacy_mode',
    exportedKey: PRIVACY_MODE_KEY,
    get: getPrivacyMode,
    set: setPrivacyMode,
  },
])('preferencesStore native: $name (S2)', ({ key, exportedKey, get, set }) => {
  beforeEach(() => {
    mockStore.clear();
  });

  it('round-trips true as "1" and deletes the key for false', async () => {
    expect(exportedKey).toBe(key);
    await expect(get()).resolves.toBe(false);

    await set(true);
    expect(setItem).toHaveBeenCalledWith(key, '1');
    expect([...mockStore.keys()]).toEqual([key]);
    await expect(get()).resolves.toBe(true);

    await set(false);
    expect(deleteItem).toHaveBeenCalledWith(key);
    await expect(get()).resolves.toBe(false);
  });

  it('only treats "1" as enabled', async () => {
    mockStore.set(key, '0');
    await expect(get()).resolves.toBe(false);
  });

  it('fails closed on read errors without deleting the key', async () => {
    getItem.mockRejectedValueOnce(new Error('Keystore failure'));
    await expect(get()).resolves.toBe(true);
    expect(deleteItem).not.toHaveBeenCalled();
  });

  it('propagates write and delete failures', async () => {
    setItem.mockRejectedValueOnce(new Error('write failed'));
    await expect(set(true)).rejects.toThrow('write failed');

    deleteItem.mockRejectedValueOnce(new Error('delete failed'));
    await expect(set(false)).rejects.toThrow('delete failed');
  });
});

describe('preferencesStore native: theme (S1.3)', () => {
  beforeEach(() => {
    mockStore.clear();
  });

  it.each(['light', 'dark', 'system'] as const)('round-trips %s', async (theme) => {
    await setThemePreference(theme);
    expect(setItem).toHaveBeenCalledWith(THEME_KEY, theme);
    await expect(getThemePreference()).resolves.toBe(theme);
  });

  it('falls back to system for missing, invalid, or unreadable values', async () => {
    await expect(getThemePreference()).resolves.toBe('system');
    mockStore.set(THEME_KEY, 'sepia');
    await expect(getThemePreference()).resolves.toBe('system');
    getItem.mockRejectedValueOnce(new Error('Keystore failure'));
    await expect(getThemePreference()).resolves.toBe('system');
  });
});
