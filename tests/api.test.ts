import { api, ApiError, NetworkError, ParsingError } from '../src/services/api';
import { setAccessToken } from '../src/services/tokenStorage';

const originalEnv = process.env.EXPO_PUBLIC_API_URL;
const originalFetch = global.fetch;

describe('api service', () => {
  beforeEach(() => {
    process.env.EXPO_PUBLIC_API_URL = 'https://api.example.com/';
    global.fetch = jest.fn();
  });

  afterAll(() => {
    process.env.EXPO_PUBLIC_API_URL = originalEnv;
    global.fetch = originalFetch;
  });

  it('throws friendly error when EXPO_PUBLIC_API_URL is missing', async () => {
    delete process.env.EXPO_PUBLIC_API_URL;
    await expect(api.getPeriodos()).rejects.toThrow('EXPO_PUBLIC_API_URL');
  });

  it('unwraps standard { data } envelope and normalizes creado_en to created_at', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          data: {
            id: 3,
            mes: 12,
            anio: 2026,
            dinero_inicial: 500000,
            tipo_cambio_usd: 1200,
            creado_en: '2026-12-01T00:00:00Z',
          },
        }),
    });

    const periodo = await api.getPeriodoActual();

    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.example.com/periodos/actual',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(periodo).toEqual({
      id: 3,
      mes: 12,
      anio: 2026,
      dinero_inicial: 500000,
      tipo_cambio_usd: 1200,
      created_at: '2026-12-01T00:00:00Z',
    });
  });

  it('reads direct payload for /resumen/:id without requiring { data } wrapper', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          periodo: {
            id: 1,
            mes: 12,
            anio: 2026,
            dinero_inicial: 100000,
            tipo_cambio_usd: null,
            creado_en: '2026-12-01',
          },
          total_ingresado: 150000,
          total_gastado: 30000,
          total_ahorrado_ars: 20000,
          total_ahorrado_usd: 5000,
          saldo_disponible: 100000,
          porcentaje_ahorro: 13.33,
          gastos_por_categoria: [],
          presupuestos_estado: [],
        }),
    });

    const resumen = await api.getResumen(1);
    expect(resumen.saldo_disponible).toBe(100000);
    expect(resumen.total_ahorrado_usd).toBe(5000);
  });

  it('serializes only defined non-empty query params in getGastos', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ data: [] }),
    });

    await api.getGastos({ periodo_id: 2, categoria_id: undefined, fecha_desde: '2026-12-01' });

    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.example.com/gastos?periodo_id=2&fecha_desde=2026-12-01',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('maps HTTP errors to ApiError with status and message', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 422,
      text: async () => JSON.stringify({ error: 'Datos inválidos.' }),
    });

    await expect(api.getPeriodos()).rejects.toMatchObject({
      name: 'ApiError',
      status: 422,
      message: 'Datos inválidos.',
    });
  });

  it('maps fetch rejection to NetworkError', async () => {
    (global.fetch as jest.Mock).mockRejectedValue(new Error('offline'));
    await expect(api.getPeriodos()).rejects.toBeInstanceOf(NetworkError);
  });

  it('maps invalid JSON body to ParsingError', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => 'not-json',
    });

    await expect(api.getPeriodos()).rejects.toBeInstanceOf(ParsingError);
  });

  it('maps missing { data } property in standard mode to ParsingError', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ ok: true }),
    });

    await expect(api.getPeriodos()).rejects.toBeInstanceOf(ParsingError);
  });

  it('keeps ApiError status for unhandled HTTP codes', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 503,
      text: async () => JSON.stringify({ error: 'Unavailable' }),
    });

    await expect(api.getPeriodos()).rejects.toBeInstanceOf(ApiError);
  });

  it('fetches and normalizes dynamic categories from GET /categorias', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          data: [
            { id: 1, nombre: 'Alimentación', icono: 'cart', color: '#FF6B6B' },
            { id: 6, nombre: 'Indumentaria', icono: 'shirt', color: '#EC4899' },
            { id: 8, nombre: 'Otros', icono: 'ellipsis-horizontal', color: '#6B7280' },
          ],
        }),
    });

    const categorias = await api.getCategorias();

    expect(global.fetch).toHaveBeenCalledWith(
      'https://api.example.com/categorias',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(categorias).toEqual([
      { id: 1, nombre: 'Alimentación', icono: 'cart', color: '#FF6B6B' },
      { id: 6, nombre: 'Indumentaria', icono: 'shirt', color: '#EC4899' },
      { id: 8, nombre: 'Otros', icono: 'ellipsis-horizontal', color: '#6B7280' },
    ]);
  });

  it('throws ParsingError instead of fabricating id: 0 when periodo payload is null or invalid', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ data: null }),
    });

    await expect(api.getPeriodoActual()).rejects.toBeInstanceOf(ParsingError);

    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          data: {
            id: 0,
            mes: 12,
            anio: 2026,
            dinero_inicial: 0,
            tipo_cambio_usd: null,
            creado_en: '2026-12-01',
          },
        }),
    });

    await expect(api.getPeriodoActual()).rejects.toBeInstanceOf(ParsingError);
  });

  it('never sends ngrok-skip-browser-warning header even for ngrok URLs and attaches Bearer token', async () => {
    const prevUrl = process.env.EXPO_PUBLIC_API_URL;
    process.env.EXPO_PUBLIC_API_URL = 'https://demo.ngrok-free.dev';
    setAccessToken('jwt-test-token');

    try {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ data: [] }),
      });

      await api.getPeriodos();

      const [, options] = (global.fetch as jest.Mock).mock.calls[0] as [
        string,
        { headers: Record<string, string> },
      ];
      expect(options.headers['ngrok-skip-browser-warning']).toBeUndefined();
      expect(options.headers.Authorization).toBe('Bearer jwt-test-token');

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        status: 200,
        arrayBuffer: async () => new Uint8Array([80, 75, 3, 4]).buffer,
      });

      await api.exportarPeriodoExcel(1);

      const [, exportOptions] = (global.fetch as jest.Mock).mock.calls[1] as [
        string,
        { headers: Record<string, string> },
      ];
      expect(exportOptions.headers['ngrok-skip-browser-warning']).toBeUndefined();
      expect(exportOptions.headers.Authorization).toBe('Bearer jwt-test-token');

      // Public /auth/login does NOT attach Authorization header
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            data: {
              usuario: { id: 1, email: 'a@b.com', nombre: 'A', creado_en: '2026-12-11' },
              access_token: 'new-jwt',
              refresh_token: 'new-rt',
              expires_in: 900,
            },
          }),
      });
      await api.login({ email: 'a@b.com', password: 'Password123!' });
      const [, loginOptions] = (global.fetch as jest.Mock).mock.calls[2] as [
        string,
        { headers: Record<string, string> },
      ];
      expect(loginOptions.headers.Authorization).toBeUndefined();
    } finally {
      setAccessToken(null);
      process.env.EXPO_PUBLIC_API_URL = prevUrl;
    }
  });
});
