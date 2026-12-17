import * as SecureStore from 'expo-secure-store';
import { api, ApiError, NetworkError } from '../src/services/api';
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setAccessToken,
  setRefreshToken,
} from '../src/services/tokenStorage';
import { useAuthStore } from '../src/store/useAuthStore';
import { INITIAL_FINANCE_STATE, useFinanceStore } from '../src/store/useFinanceStore';
import { useSecurityStore } from '../src/store/useSecurityStore';

jest.mock('expo-local-authentication', () => ({}));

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

const SAMPLE_USER = {
  id: 1,
  email: 'fede@example.com',
  nombre: 'Fede',
  creado_en: '2026-12-11',
};

const flushAsync = () => new Promise<void>((resolve) => setImmediate(resolve));

const getFinanceDataSnapshot = () => {
  const s = useFinanceStore.getState();
  return {
    transacciones: s.transacciones,
    categorias: s.categorias,
    balance: s.balance,
    periodo: s.periodo,
    periodos: s.periodos,
    isLoading: s.isLoading,
    error: s.error,
    comparativa: s.comparativa,
    resumen: s.resumen,
    categoriaFrecuencia: s.categoriaFrecuencia,
  };
};

describe('useAuthStore lifecycle & useFinanceStore isolation (S4)', () => {
  const originalFetch = global.fetch;

  beforeEach(async () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://api.example.com';
    global.fetch = jest.fn();
    await clearTokens();
    await useSecurityStore.getState().resetSessionScoped();
    useFinanceStore.getState().reset();
    useAuthStore.setState({ status: 'hydrating', user: null, error: null, submitting: false });
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it('deduplicates concurrent hydrate() calls and authenticates when refresh + /auth/me succeed', async () => {
    await setRefreshToken('rt-valid');
    let refreshCalls = 0;

    (global.fetch as jest.Mock).mockImplementation(async (url: string) => {
      if (url.endsWith('/auth/refresh')) {
        refreshCalls += 1;
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              data: { access_token: 'jwt-new', refresh_token: 'rt-2', expires_in: 900 },
            }),
        };
      }
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ data: SAMPLE_USER }),
      };
    });

    await Promise.all([useAuthStore.getState().hydrate(), useAuthStore.getState().hydrate()]);

    expect(refreshCalls).toBe(1);
    expect(useAuthStore.getState().status).toBe('authenticated');
    expect(useAuthStore.getState().user).toEqual(SAMPLE_USER);
    expect(getAccessToken()).toBe('jwt-new');
  });

  it('transitions to offline (keeping token) on NetworkError and unauthenticated (clearing token) on 401', async () => {
    await setRefreshToken('rt-offline');
    (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('No internet'));

    await useAuthStore.getState().hydrate();
    expect(useAuthStore.getState().status).toBe('offline');
    await expect(getRefreshToken()).resolves.toBe('rt-offline');

    // Now 401 -> clears token, resets finance store, unauthenticated
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 401,
      text: async () => JSON.stringify({ error: 'Token invalido' }),
    });

    await useAuthStore.getState().hydrate();
    expect(useAuthStore.getState().status).toBe('unauthenticated');
    await expect(getRefreshToken()).resolves.toBeNull();
  });

  it('wipes useFinanceStore to INITIAL_FINANCE_STATE on logout, logoutAll, and session expiry', async () => {
    const populateStore = () => {
      useFinanceStore.setState({
        transacciones: [
          {
            id: 'g-1',
            tipo: 'gasto',
            categoria: 'alimentacion',
            descripcion: 'Privado',
            monto: 9999,
            fecha: '2026-12-01',
          },
        ],
        balance: { total: 500, ingresos: 1000, egresos: 500, ahorros: 0 },
        periodo: {
          id: 1,
          mes: 12,
          anio: 2026,
          dinero_inicial: 1000,
          tipo_cambio_usd: null,
          created_at: '2026-12-01',
          updated_at: '2026-12-01',
        },
        periodos: [
          {
            id: 1,
            mes: 12,
            anio: 2026,
            dinero_inicial: 1000,
            tipo_cambio_usd: null,
            created_at: '2026-12-01',
            updated_at: '2026-12-01',
          },
        ],
        categoriaFrecuencia: { alimentacion: 3 },
        isLoading: true,
        error: new Error('stale'),
      });
    };

    // logout()
    populateStore();
    setAccessToken('jwt-a');
    await setRefreshToken('rt-a');
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ data: { ok: true } }),
    });
    await useAuthStore.getState().logout();
    expect(useAuthStore.getState().status).toBe('unauthenticated');
    expect(getFinanceDataSnapshot()).toEqual(INITIAL_FINANCE_STATE);
    await expect(getRefreshToken()).resolves.toBeNull();

    // logoutAll()
    populateStore();
    setAccessToken('jwt-b');
    await setRefreshToken('rt-b');
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ data: { ok: true } }),
    });
    await useAuthStore.getState().logoutAll();
    expect(useAuthStore.getState().status).toBe('unauthenticated');
    expect(getFinanceDataSnapshot()).toEqual(INITIAL_FINANCE_STATE);

    // handleSessionExpired()
    populateStore();
    useAuthStore.getState().handleSessionExpired();
    expect(useAuthStore.getState().status).toBe('unauthenticated');
    expect(getFinanceDataSnapshot()).toEqual(INITIAL_FINANCE_STATE);
  });

  it('logoutAll() revokes all sessions even when the in-memory access token has expired (R3)', async () => {
    const jsonResponse = (status: number, body: unknown) => ({
      ok: status >= 200 && status < 300,
      status,
      text: async () => JSON.stringify(body),
    });
    useAuthStore.setState({ status: 'authenticated', user: SAMPLE_USER, error: null });
    setAccessToken('jwt-expired');
    await setRefreshToken('rt-c');
    const fetchMock = global.fetch as jest.Mock;
    fetchMock
      .mockResolvedValueOnce(jsonResponse(401, { error: 'Token expirado' }))
      .mockResolvedValueOnce(
        jsonResponse(200, { data: { access_token: 'jwt-fresh', refresh_token: 'rt-rotated' } }),
      )
      .mockResolvedValueOnce(jsonResponse(200, { data: { ok: true } }));

    await useAuthStore.getState().logoutAll();

    const calls = fetchMock.mock.calls.map(([url, init]) => ({
      url: String(url),
      auth: (init?.headers as Record<string, string> | undefined)?.Authorization,
      body: init?.body,
    }));
    expect(calls).toEqual([
      expect.objectContaining({
        url: 'https://api.example.com/auth/logout-all',
        auth: 'Bearer jwt-expired',
      }),
      expect.objectContaining({
        url: 'https://api.example.com/auth/refresh',
        body: JSON.stringify({ refresh_token: 'rt-c' }),
      }),
      expect.objectContaining({
        url: 'https://api.example.com/auth/logout-all',
        auth: 'Bearer jwt-fresh',
      }),
    ]);
    // Intentional logout: no "session expired" error, and rotated tokens are never persisted.
    expect(useAuthStore.getState()).toMatchObject({ status: 'unauthenticated', error: null });
    expect(getAccessToken()).toBeNull();
    await expect(getRefreshToken()).resolves.toBeNull();
  });

  it('logoutAll() clears the local session immediately and swallows remote failures (M2)', async () => {
    useAuthStore.setState({ status: 'authenticated', user: SAMPLE_USER, error: null });
    setAccessToken('jwt-d');
    await setRefreshToken('rt-d');
    (global.fetch as jest.Mock).mockRejectedValue(new TypeError('Network request failed'));

    await expect(useAuthStore.getState().logoutAll()).resolves.toBeUndefined();

    expect(useAuthStore.getState()).toMatchObject({ status: 'unauthenticated', error: null });
    expect(getAccessToken()).toBeNull();
    await expect(getRefreshToken()).resolves.toBeNull();
  });

  it('discards in-flight fetchDatos (try & catch), aborts follow-up calls, and skips chained mutation fetchDatos after logout (B3, I-1, M1)', async () => {
    // 1a. fetchDatos success path aborts before firing follow-up getPeriodoActual after logout (M1)
    let resolvePeriodos!: (val: unknown) => void;
    const getPeriodosSpy1 = jest.spyOn(api, 'getPeriodos').mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolvePeriodos = resolve as (val: unknown) => void;
        }) as ReturnType<typeof api.getPeriodos>,
    );
    const getCategoriasSpy1 = jest.spyOn(api, 'getCategorias').mockResolvedValueOnce([]);
    const getPeriodoActualSpy = jest.spyOn(api, 'getPeriodoActual');

    const pendingSuccessFetch = useFinanceStore.getState().fetchDatos();
    await useAuthStore.getState().logout();
    resolvePeriodos([]);
    await pendingSuccessFetch;
    expect(getPeriodoActualSpy).not.toHaveBeenCalled();
    expect(getFinanceDataSnapshot()).toEqual(INITIAL_FINANCE_STATE);
    getPeriodosSpy1.mockRestore();
    getCategoriasSpy1.mockRestore();
    getPeriodoActualSpy.mockRestore();

    // 1b. fetchDatos catch path discarded after logout
    let rejectPeriodos!: (err: Error) => void;
    const getPeriodosSpy = jest.spyOn(api, 'getPeriodos').mockImplementationOnce(
      () =>
        new Promise((_, reject) => {
          rejectPeriodos = reject;
        }),
    );
    const getCategoriasSpy = jest.spyOn(api, 'getCategorias').mockResolvedValueOnce([]);

    const pendingFetch = useFinanceStore.getState().fetchDatos();
    await useAuthStore.getState().logout();
    rejectPeriodos(new NetworkError('network boom'));
    await pendingFetch;
    expect(getFinanceDataSnapshot()).toEqual(INITIAL_FINANCE_STATE);

    // 2. fetchComparativa discarded after logout
    let resolveComp!: (val: unknown) => void;
    const getCompSpy = jest.spyOn(api, 'getComparativa').mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveComp = resolve as (val: unknown) => void;
        }) as ReturnType<typeof api.getComparativa>,
    );

    const pendingComp = useFinanceStore.getState().fetchComparativa(1);
    await useAuthStore.getState().logout();
    resolveComp({
      periodo_actual: { id: 1, mes: 5, anio: 2026, total_gastado: 100, total_ahorrado_ars: 0 },
      periodo_anterior: { id: 0, mes: 4, anio: 2026, total_gastado: 0, total_ahorrado_ars: 0 },
      variacion_gastos_pct: 0,
      variacion_ahorros_pct: 0,
    });
    await pendingComp;
    expect(useFinanceStore.getState().comparativa).toBeNull();

    // 3. Chained fetchDatos inside addTransaccion skipped after logout
    useFinanceStore.setState({
      periodo: {
        id: 5,
        mes: 5,
        anio: 2026,
        dinero_inicial: 0,
        tipo_cambio_usd: null,
        created_at: '2026-05-01',
        updated_at: '2026-05-01',
      },
    });
    let resolveCreate!: (val: unknown) => void;
    const crearGastoSpy = jest.spyOn(api, 'crearGasto').mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveCreate = resolve as (val: unknown) => void;
        }) as ReturnType<typeof api.crearGasto>,
    );
    const fetchDatosSpy = jest.spyOn(useFinanceStore.getState(), 'fetchDatos');

    const pendingAdd = useFinanceStore.getState().addTransaccion('gasto', {
      categoria_id: 1,
      descripcion: 'Test',
      monto: 100,
      fecha: '2026-05-01',
    });
    await useAuthStore.getState().logout();
    resolveCreate({ id: 99 });
    await pendingAdd;
    expect(fetchDatosSpy).not.toHaveBeenCalled();

    // Keep ApiError import referenced
    expect(new ApiError('x', 401).status).toBe(401);

    getPeriodosSpy.mockRestore();
    getCategoriasSpy.mockRestore();
    getCompSpy.mockRestore();
    crearGastoSpy.mockRestore();
    fetchDatosSpy.mockRestore();
  });
});

describe('session boundaries reset the biometric lock (P1.3 S7)', () => {
  const LOCK_KEY = 'misfinanzas_biometric_lock';
  const SESSION = {
    access_token: 'jwt-next',
    refresh_token: 'rt-next',
    expires_in: 900,
    usuario: SAMPLE_USER,
  };
  const auth = () => useAuthStore.getState();
  const security = () => useSecurityStore.getState();

  const mockDelete = jest.mocked(SecureStore.deleteItemAsync);
  const originalDelete = mockDelete.getMockImplementation()!;
  const originalFetch = global.fetch;

  beforeEach(async () => {
    await clearTokens();
    await setRefreshToken('rt-prev');
    setAccessToken('jwt-prev');
    await SecureStore.setItemAsync(LOCK_KEY, '1');
    useSecurityStore.setState({ biometricLockEnabled: true, isLocked: true, privacyMode: true });
    useAuthStore.setState({ status: 'authenticated', user: SAMPLE_USER, error: null });
    jest.spyOn(api, 'logout').mockResolvedValue(undefined as never);
    jest.spyOn(api, 'logoutAll').mockResolvedValue(undefined as never);
    jest.spyOn(api, 'login').mockResolvedValue(SESSION);
    jest.spyOn(api, 'register').mockResolvedValue(SESSION);
    global.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ data: SESSION }),
    })) as unknown as typeof fetch;
    jest.spyOn(api, 'getMe').mockResolvedValue(SAMPLE_USER);
  });

  afterEach(() => {
    mockDelete.mockImplementation(originalDelete);
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  const credentials = { email: SAMPLE_USER.email, password: 'secret-123' };
  const boundaries: Array<{ name: string; run: () => Promise<void> | void; status: string }> = [
    { name: 'logout()', run: () => auth().logout(), status: 'unauthenticated' },
    { name: 'logoutAll()', run: () => auth().logoutAll(), status: 'unauthenticated' },
    {
      name: 'handleSessionExpired()',
      run: () => auth().handleSessionExpired(),
      status: 'unauthenticated',
    },
    {
      name: 'hydrate() without a refresh token',
      run: async () => {
        await clearTokens();
        await auth().hydrate();
      },
      status: 'unauthenticated',
    },
    {
      name: 'hydrate() with auth rejection',
      run: async () => {
        jest.mocked(api.getMe).mockRejectedValueOnce(new ApiError('Prohibido', 403));
        await auth().hydrate();
      },
      status: 'unauthenticated',
    },
    { name: 'login()', run: () => auth().login(credentials), status: 'authenticated' },
    {
      name: 'register()',
      run: () => auth().register({ ...credentials, nombre: 'Fede' }),
      status: 'authenticated',
    },
  ];

  it.each(boundaries)('$name clears the lock and keeps privacy mode', async ({ run, status }) => {
    await run();
    await flushAsync();
    expect(auth().status).toBe(status);
    expect(security()).toMatchObject({
      biometricLockEnabled: false,
      isLocked: false,
      privacyMode: true,
    });
    await expect(SecureStore.getItemAsync(LOCK_KEY)).resolves.toBeNull();
  });

  it.each(boundaries)('$name clears the lock state when the delete fails', async ({ run }) => {
    mockDelete.mockImplementation(async (key) => {
      if (key === LOCK_KEY) throw new Error('Keystore failure');
      return originalDelete(key);
    });
    await run();
    await flushAsync();
    expect(security()).toMatchObject({ biometricLockEnabled: false, isLocked: false });
  });

  it.each(boundaries.slice(0, 2))(
    '$name never exposes an unlocked authenticated session while deleting',
    async ({ run }) => {
      let finishDelete!: () => void;
      const pendingDelete = new Promise<void>((resolve) => {
        finishDelete = resolve;
      });
      mockDelete.mockImplementation((key) =>
        key === LOCK_KEY ? pendingDelete : originalDelete(key),
      );

      const running = run();
      await flushAsync();
      expect(security().isLocked).toBe(false);
      expect(auth().status).toBe('unauthenticated');

      finishDelete();
      await running;
    },
  );

  it('keeps the lock when hydrate() ends offline', async () => {
    jest.mocked(api.getMe).mockRejectedValueOnce(new NetworkError('Sin red'));
    await auth().hydrate();
    expect(api.getMe).toHaveBeenCalledTimes(1);
    expect(auth().status).toBe('offline');
    expect(security()).toMatchObject({ biometricLockEnabled: true, isLocked: true });
    await expect(SecureStore.getItemAsync(LOCK_KEY)).resolves.toBe('1');
  });

  it('keeps the lock when login() is rejected', async () => {
    jest.mocked(api.login).mockRejectedValueOnce(new ApiError('Credenciales inválidas', 401));
    await expect(auth().login(credentials)).rejects.toThrow('Credenciales inválidas');
    expect(security()).toMatchObject({ biometricLockEnabled: true, isLocked: true });
  });
});
