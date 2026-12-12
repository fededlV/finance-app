/**
 * @jest-environment jsdom
 */

import {
  REFRESH_TOKEN_KEY,
  readRefreshToken,
  removeRefreshToken,
  writeRefreshToken,
} from '../src/services/refreshStore.web';

describe('refreshStore.web (Web / sessionStorage — S2)', () => {
  beforeEach(async () => {
    window.sessionStorage.clear();
    window.localStorage.clear();
    await removeRefreshToken();
  });

  it('persists refresh_token strictly in sessionStorage and never touches localStorage', async () => {
    await writeRefreshToken('rt-web-1');

    expect(window.sessionStorage.getItem(REFRESH_TOKEN_KEY)).toBe('rt-web-1');
    expect(window.localStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull();
    await expect(readRefreshToken()).resolves.toBe('rt-web-1');

    await removeRefreshToken();
    expect(window.sessionStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull();
    await expect(readRefreshToken()).resolves.toBeNull();
  });

  it('degrades gracefully to in-memory fallback when sessionStorage throws', async () => {
    const setSpy = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    const getSpy = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    const removeSpy = jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });

    try {
      await writeRefreshToken('rt-mem-fallback');
      await expect(readRefreshToken()).resolves.toBe('rt-mem-fallback');

      await removeRefreshToken();
      await expect(readRefreshToken()).resolves.toBeNull();
    } finally {
      setSpy.mockRestore();
      getSpy.mockRestore();
      removeSpy.mockRestore();
    }
  });
});
