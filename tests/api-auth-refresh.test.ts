import {
  api,
  ApiError,
  NetworkError,
  refreshAccessTokenSingleFlight,
  setUnauthorizedHandler,
} from '../src/services/api';
import {
  bumpAuthEpoch,
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setAccessToken,
  setRefreshToken,
} from '../src/services/tokenStorage';

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    getItemAsync: jest.fn(async (k: string) => store.get(k) ?? null),
    setItemAsync: jest.fn(async (k: string, v: string) => {
      store.set(k, v);
    }),
    deleteItemAsync: jest.fn(async (k: string) => {
      store.delete(k);
    }),
  };
});

describe('API single-flight 401 refresh & authEpoch guard (S3)', () => {
  const originalFetch = global.fetch;

  beforeEach(async () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://api.example.com';
    global.fetch = jest.fn();
    setUnauthorizedHandler(null);
    await clearTokens();
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it('deduplicates 3 concurrent 401s into a single /auth/refresh and retries all 3', async () => {
    setAccessToken('expired-jwt');
    await setRefreshToken('rt-1');

    let refreshCount = 0;
    (global.fetch as jest.Mock).mockImplementation(async (url: string, init?: RequestInit) => {
      const headers = (init?.headers ?? {}) as Record<string, string>;
      if (url.endsWith('/auth/refresh')) {
        refreshCount += 1;
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              data: { access_token: 'fresh-jwt', refresh_token: 'rt-2', expires_in: 900 },
            }),
        };
      }
      if (headers.Authorization === 'Bearer expired-jwt') {
        return {
          ok: false,
          status: 401,
          text: async () => JSON.stringify({ error: 'No autorizado.' }),
        };
      }
      if (headers.Authorization !== 'Bearer fresh-jwt') {
        return {
          ok: false,
          status: 401,
          text: async () => JSON.stringify({ error: 'Missing fresh Bearer token' }),
        };
      }
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ data: [] }),
      };
    });

    const [p, g, i] = await Promise.all([api.getPeriodos(), api.getGastos(), api.getIngresos()]);

    expect(refreshCount).toBe(1);
    expect(p).toEqual([]);
    expect(g).toEqual([]);
    expect(i).toEqual([]);
    expect(getAccessToken()).toBe('fresh-jwt');
    await expect(getRefreshToken()).resolves.toBe('rt-2');
  });

  it('retries with already-refreshed token without triggering a second /auth/refresh (I1)', async () => {
    setAccessToken('old-jwt');
    await setRefreshToken('rt-1');
    let refreshCount = 0;

    (global.fetch as jest.Mock).mockImplementation(async (url: string, init?: RequestInit) => {
      const headers = (init?.headers ?? {}) as Record<string, string>;
      if (url.endsWith('/auth/refresh')) {
        refreshCount += 1;
        return {
          ok: false,
          status: 500,
          text: async () => JSON.stringify({ error: 'unexpected' }),
        };
      }
      if (headers.Authorization === 'Bearer old-jwt') {
        // Simulate another request finishing refresh while this request was in flight
        setAccessToken('already-fresh-jwt');
        return {
          ok: false,
          status: 401,
          text: async () => JSON.stringify({ error: 'No autorizado.' }),
        };
      }
      return { ok: true, status: 200, text: async () => JSON.stringify({ data: [] }) };
    });

    await expect(api.getPeriodos()).resolves.toEqual([]);
    expect(refreshCount).toBe(0);
  });

  it('discards rotated tokens when logout (bumpAuthEpoch) happens while refresh is in flight (B3)', async () => {
    setAccessToken('expired-jwt');
    await setRefreshToken('rt-1');

    (global.fetch as jest.Mock).mockImplementationOnce(async () => {
      // Simulate user tapping logout while /auth/refresh is pending
      bumpAuthEpoch();
      await clearTokens();
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            data: { access_token: 'zombie-jwt', refresh_token: 'zombie-rt', expires_in: 900 },
          }),
      };
    });

    await expect(refreshAccessTokenSingleFlight()).rejects.toMatchObject({ status: 401 });
    expect(getAccessToken()).toBeNull();
    await expect(getRefreshToken()).resolves.toBeNull();

    // M3: If user A's refresh fails with 401 AFTER user B logged in, user B's tokens are NOT wiped
    const onUnauthorized = jest.fn();
    setUnauthorizedHandler(onUnauthorized);
    await setRefreshToken('rt-user-a');
    (global.fetch as jest.Mock).mockImplementationOnce(async () => {
      bumpAuthEpoch();
      await setRefreshToken('rt-user-b');
      setAccessToken('jwt-user-b');
      return {
        ok: false,
        status: 401,
        text: async () => JSON.stringify({ error: 'Revoked A' }),
      };
    });

    await expect(refreshAccessTokenSingleFlight()).rejects.toMatchObject({ status: 401 });
    expect(getAccessToken()).toBe('jwt-user-b');
    await expect(getRefreshToken()).resolves.toBe('rt-user-b');
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('clears tokens and fires onUnauthorized on 400/401/403 refresh failure, preserves token on 429/5xx/NetworkError, and prevents retry loop (I1)', async () => {
    const onUnauthorized = jest.fn();
    setUnauthorizedHandler(onUnauthorized);

    // 429 from /auth/refresh -> preserves refresh token, does NOT call onUnauthorized
    await setRefreshToken('rt-keep');
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 429,
      text: async () => JSON.stringify({ error: 'Rate limited' }),
    });
    await expect(refreshAccessTokenSingleFlight()).rejects.toMatchObject({ status: 429 });
    await expect(getRefreshToken()).resolves.toBe('rt-keep');
    expect(onUnauthorized).not.toHaveBeenCalled();

    // NetworkError from /auth/refresh -> preserves refresh token, does NOT call onUnauthorized
    (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('offline'));
    await expect(refreshAccessTokenSingleFlight()).rejects.toBeInstanceOf(NetworkError);
    await expect(getRefreshToken()).resolves.toBe('rt-keep');
    expect(onUnauthorized).not.toHaveBeenCalled();

    // 500 from /auth/refresh -> preserves refresh token, does NOT call onUnauthorized
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 500,
      text: async () => JSON.stringify({ error: 'Server error' }),
    });
    await expect(refreshAccessTokenSingleFlight()).rejects.toMatchObject({ status: 500 });
    await expect(getRefreshToken()).resolves.toBe('rt-keep');
    expect(onUnauthorized).not.toHaveBeenCalled();

    // 400 and 403 from /auth/refresh -> clear tokens and fire onUnauthorized
    for (const status of [400, 403]) {
      onUnauthorized.mockClear();
      await setRefreshToken('rt-clear-me');
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status,
        text: async () => JSON.stringify({ error: `HTTP ${status}` }),
      });
      await expect(refreshAccessTokenSingleFlight()).rejects.toBeInstanceOf(ApiError);
      await expect(getRefreshToken()).resolves.toBeNull();
      expect(onUnauthorized).toHaveBeenCalledTimes(1);
    }

    // 401 from /auth/refresh -> clears tokens and fires onUnauthorized once
    onUnauthorized.mockClear();
    await setRefreshToken('rt-keep');
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 401,
      text: async () => JSON.stringify({ error: 'Token revocado' }),
    });
    await expect(refreshAccessTokenSingleFlight()).rejects.toBeInstanceOf(ApiError);
    await expect(getRefreshToken()).resolves.toBeNull();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);

    // Retried request still returning 401 -> no infinite loop, fires onUnauthorized once
    onUnauthorized.mockClear();
    setAccessToken('jwt-1');
    await setRefreshToken('rt-2');
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        text: async () => JSON.stringify({ error: '401' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            data: { access_token: 'jwt-2', refresh_token: 'rt-3', expires_in: 900 },
          }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        text: async () => JSON.stringify({ error: 'still 401' }),
      });

    await expect(api.getPeriodos()).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('retries exportarPeriodoExcel once after single-flight 401 refresh (I2)', async () => {
    setAccessToken('expired-jwt');
    await setRefreshToken('rt-1');

    (global.fetch as jest.Mock)
      .mockResolvedValueOnce({
        ok: false,
        status: 401,
        text: async () => JSON.stringify({ error: '401' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            data: { access_token: 'fresh-jwt', refresh_token: 'rt-2', expires_in: 900 },
          }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        arrayBuffer: async () => new Uint8Array([80, 75, 3, 4]).buffer,
      });

    const b64 = await api.exportarPeriodoExcel(7);
    expect(b64).toBe('UEsDBA==');
    expect(getAccessToken()).toBe('fresh-jwt');
  });
});
