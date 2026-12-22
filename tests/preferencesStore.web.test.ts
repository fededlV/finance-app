/**
 * @jest-environment jsdom
 */

import {
  getBiometricLockEnabled,
  getPrivacyMode,
  setBiometricLockEnabled,
  setPrivacyMode,
} from '../src/services/preferencesStore.web';

const LOCK_KEY = 'misfinanzas_biometric_lock';
const PRIVACY_KEY = 'misfinanzas_privacy_mode';

describe('preferencesStore.web (S2)', () => {
  beforeEach(async () => {
    await setPrivacyMode(false);
    window.localStorage.clear();
  });

  it('never enables the biometric lock, even with tampered storage', async () => {
    await setBiometricLockEnabled(true);
    expect(window.localStorage.getItem(LOCK_KEY)).toBeNull();

    window.localStorage.setItem(LOCK_KEY, '1');
    await expect(getBiometricLockEnabled()).resolves.toBe(false);
  });

  it('round-trips privacy mode through localStorage', async () => {
    await expect(getPrivacyMode()).resolves.toBe(false);

    await setPrivacyMode(true);
    expect(window.localStorage.getItem(PRIVACY_KEY)).toBe('1');
    await expect(getPrivacyMode()).resolves.toBe(true);

    await setPrivacyMode(false);
    expect(window.localStorage.getItem(PRIVACY_KEY)).toBeNull();
    await expect(getPrivacyMode()).resolves.toBe(false);
  });

  it.each([
    { name: 'every method', methods: ['getItem', 'setItem', 'removeItem'] as const },
    { name: 'only writes', methods: ['setItem', 'removeItem'] as const },
  ])('falls back to memory when $name throws', async ({ methods }) => {
    const spies = methods.map((method) =>
      jest.spyOn(Storage.prototype, method).mockImplementation(() => {
        throw new Error('SecurityError');
      }),
    );

    try {
      await expect(getPrivacyMode()).resolves.toBe(false);
      await setPrivacyMode(true);
      await expect(getPrivacyMode()).resolves.toBe(true);
      await setPrivacyMode(false);
      await expect(getPrivacyMode()).resolves.toBe(false);
    } finally {
      spies.forEach((spy) => spy.mockRestore());
    }
  });
});
