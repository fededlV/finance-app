import {
  getCategoriaIdByKey,
  getCategoriaKeyById,
  isOtrosCategory,
  parseUiId,
  resolveGastoNota,
  selectBalance,
  selectGastosPorCategoria,
  selectMostFrequentCategory,
  selectUltimas5,
  useFinanceStore,
} from '../src/store/useFinanceStore';
import { api, ApiError } from '../src/services/api';

jest.mock('../src/services/api', () => {
  const actual = jest.requireActual('../src/services/api');
  return {
    ...actual,
    api: {
      getCategorias: jest.fn(),
      getPeriodos: jest.fn(),
      getPeriodoActual: jest.fn(),
      getResumen: jest.fn(),
      getComparativa: jest.fn(),
      getGastos: jest.fn(),
      getAhorros: jest.fn(),
      getIngresos: jest.fn(),
      crearGasto: jest.fn(),
      crearAhorro: jest.fn(),
      crearIngreso: jest.fn(),
      actualizarGasto: jest.fn(),
      actualizarAhorro: jest.fn(),
      actualizarIngreso: jest.fn(),
      actualizarPeriodo: jest.fn(),
      eliminarGasto: jest.fn(),
      eliminarAhorro: jest.fn(),
      eliminarIngreso: jest.fn(),
    },
  };
});

const MOCK_CATEGORIAS = [
  { id: 1, nombre: 'Alimentación', icono: 'cart', color: '#FF6B6B' },
  { id: 2, nombre: 'Transporte', icono: 'car', color: '#4ECDC4' },
  { id: 3, nombre: 'Salud', icono: 'heart', color: '#FF8C42' },
  { id: 4, nombre: 'Entretenimiento', icono: 'game-controller', color: '#A855F7' },
  { id: 5, nombre: 'Servicios', icono: 'flash', color: '#3B82F6' },
  { id: 6, nombre: 'Indumentaria', icono: 'shirt', color: '#EC4899' },
  { id: 7, nombre: 'Educación', icono: 'book', color: '#F59E0B' },
  { id: 8, nombre: 'Otros', icono: 'ellipsis-horizontal', color: '#6B7280' },
];

const mockedApi = api as jest.Mocked<typeof api>;

describe('useFinanceStore helpers & selectors', () => {
  it('parses UI prefixed IDs accurately', () => {
    expect(parseUiId('g-42')).toEqual({ dbId: 42, tipo: 'gasto' });
    expect(parseUiId('a-7')).toEqual({ dbId: 7, tipo: 'ahorro' });
    expect(parseUiId('i-db-15')).toEqual({ dbId: 15, tipo: 'ingreso' });
    expect(parseUiId('i-3')).toEqual({ dbId: 3, tipo: 'virtual_inicial' });
    expect(parseUiId('unknown')).toEqual({ dbId: 0, tipo: 'gasto' });
  });

  it('maps dynamic category keys and IDs including ID 6 (Indumentaria) with fallback to otros (8)', () => {
    expect(getCategoriaIdByKey('alimentacion', MOCK_CATEGORIAS)).toBe(1);
    expect(getCategoriaIdByKey('comida', MOCK_CATEGORIAS)).toBe(1);
    expect(getCategoriaIdByKey('indumentaria', MOCK_CATEGORIAS)).toBe(6);
    expect(getCategoriaIdByKey('educacion', MOCK_CATEGORIAS)).toBe(7);
    expect(getCategoriaIdByKey('desconocida', MOCK_CATEGORIAS)).toBe(8);
    expect(getCategoriaKeyById(1, MOCK_CATEGORIAS)).toBe('alimentacion');
    expect(getCategoriaKeyById(6, MOCK_CATEGORIAS)).toBe('indumentaria');
    expect(getCategoriaKeyById(999, MOCK_CATEGORIAS)).toBe('otros');
    expect(isOtrosCategory('otros')).toBe(true);
    expect(isOtrosCategory('otro')).toBe(true);
    expect(isOtrosCategory('indumentaria')).toBe(false);
  });

  it('requires non-empty custom category nota for Otros, clears on switch away, and preserves existing nota on non-Otros edits', () => {
    expect(resolveGastoNota('otros', '')).toMatchObject({ ok: false });
    expect(resolveGastoNota('otros', '   ')).toMatchObject({ ok: false });
    expect(resolveGastoNota('otros', '  Mascotas  ')).toEqual({ ok: true, nota: 'Mascotas' });
    expect(resolveGastoNota('transporte', 'Mascotas', 'otros', 'Mascotas')).toEqual({
      ok: true,
      nota: null,
    });
    expect(resolveGastoNota('transporte', '', 'transporte', 'Viaje al trabajo')).toEqual({
      ok: true,
      nota: 'Viaje al trabajo',
    });
  });

  it('selects latest 5 transactions, category sums, and most frequent category', () => {
    useFinanceStore.setState({
      balance: { total: 50000, ingresos: 100000, egresos: 40000, ahorros: 10000 },
      categoriaFrecuencia: { transporte: 1, comida: 4, salud: 2 },
      transacciones: [
        {
          id: 'g-1',
          tipo: 'gasto',
          categoria: 'comida',
          descripcion: 'A',
          monto: 1000,
          fecha: '2026-12-01',
        },
        {
          id: 'g-2',
          tipo: 'gasto',
          categoria: 'comida',
          descripcion: 'B',
          monto: 2000,
          fecha: '2026-12-02',
        },
        {
          id: 'g-3',
          tipo: 'gasto',
          categoria: 'salud',
          descripcion: 'C',
          monto: 3000,
          fecha: '2026-12-03',
        },
        {
          id: 'g-4',
          tipo: 'gasto',
          categoria: 'salud',
          descripcion: 'D',
          monto: 4000,
          fecha: '2026-12-04',
        },
        {
          id: 'g-5',
          tipo: 'gasto',
          categoria: 'ocio',
          descripcion: 'E',
          monto: 5000,
          fecha: '2026-12-05',
        },
        {
          id: 'g-6',
          tipo: 'gasto',
          categoria: 'ocio',
          descripcion: 'F',
          monto: 6000,
          fecha: '2026-12-06',
        },
      ],
    });

    const state = useFinanceStore.getState();
    expect(selectBalance(state).total).toBe(50000);
    expect(selectUltimas5(state).map((t) => t.id)).toEqual(['g-6', 'g-5', 'g-4', 'g-3', 'g-2']);
    expect(selectMostFrequentCategory(state)).toBe('comida');
    expect(selectGastosPorCategoria(state)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ y: 3000 }),
        expect.objectContaining({ y: 7000 }),
        expect.objectContaining({ y: 11000 }),
      ]),
    );
  });
});

describe('useFinanceStore actions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useFinanceStore.setState({
      transacciones: [],
      categorias: [],
      balance: { total: 0, ingresos: 0, egresos: 0, ahorros: 0 },
      periodo: null,
      periodos: [],
      isLoading: false,
      error: null,
      comparativa: null,
      resumen: null,
      categoriaFrecuencia: {},
    });
  });

  it('loads period, dynamic categories, summary, and transactions (including nota and period-derived date fallback) in fetchDatos', async () => {
    const periodo = {
      id: 5,
      mes: 12,
      anio: 2026,
      dinero_inicial: 100000,
      tipo_cambio_usd: 1000,
    };

    mockedApi.getCategorias.mockResolvedValue(MOCK_CATEGORIAS);
    mockedApi.getPeriodos.mockResolvedValue([periodo]);
    mockedApi.getPeriodoActual.mockResolvedValue(periodo);
    mockedApi.getResumen.mockResolvedValue({
      periodo,
      total_ingresado: 150000,
      total_gastado: 25000,
      total_ahorrado_ars: 10000,
      total_ahorrado_usd: 100,
      saldo_disponible: 115000,
      porcentaje_ahorro: 6.67,
      gastos_por_categoria: [],
      presupuestos_estado: [],
    });
    mockedApi.getComparativa.mockResolvedValue({
      periodo_actual: {
        id: 5,
        mes: 12,
        anio: 2026,
        total_gastado: 25000,
        total_ahorrado_ars: 10000,
      },
      periodo_anterior: {
        id: 4,
        mes: 11,
        anio: 2026,
        total_gastado: 20000,
        total_ahorrado_ars: 5000,
      },
      variacion_gastos_pct: 25,
      variacion_ahorros_pct: 100,
    });
    mockedApi.getGastos.mockResolvedValue([
      {
        id: 10,
        periodo_id: 5,
        categoria_id: 6,
        descripcion: 'Zapatillas',
        monto: 20000,
        fecha: '2026-12-02',
      },
      {
        id: 11,
        periodo_id: 5,
        categoria_id: 8,
        descripcion: 'Veterinaria',
        monto: 5000,
        fecha: '2026-12-03',
        nota: 'Mascotas',
      },
    ]);
    mockedApi.getAhorros.mockResolvedValue([
      {
        id: 20,
        periodo_id: 5,
        descripcion: 'Dolares',
        monto: 100,
        moneda: 'USD',
        fecha: '2026-12-03',
      },
      {
        id: 21,
        periodo_id: 99,
        descripcion: 'Otro periodo',
        monto: 500,
        moneda: 'ARS',
        fecha: '2026-11-01',
      },
    ]);
    mockedApi.getIngresos.mockResolvedValue([
      { id: 30, periodo_id: 5, descripcion: 'Bono', monto: 50000, fecha: '2026-12-01' },
    ]);

    await useFinanceStore.getState().fetchDatos();

    const state = useFinanceStore.getState();
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
    expect(state.categorias).toHaveLength(8);
    expect(state.balance).toEqual({
      total: 115000,
      ingresos: 150000,
      egresos: 25000,
      ahorros: 110000, // 10000 ARS + (100 USD * 1000)
    });
    expect(state.transacciones.map((t) => t.id)).toEqual([
      'i-5',
      'i-db-30',
      'g-10',
      'g-11',
      'a-20',
    ]);
    expect(state.transacciones.find((t) => t.id === 'i-5')?.fecha).toBe('2026-12-01');
    expect(state.transacciones.find((t) => t.id === 'g-10')?.categoria).toBe('indumentaria');
    expect(state.transacciones.find((t) => t.id === 'g-11')).toMatchObject({
      categoria: 'otros',
      nota: 'Mascotas',
    });
  });

  it('sets state.error and keeps periodo null instead of synthesizing id: 0 on 404/500', async () => {
    mockedApi.getCategorias.mockResolvedValue(MOCK_CATEGORIAS);
    mockedApi.getPeriodos.mockResolvedValue([]);
    mockedApi.getPeriodoActual.mockRejectedValue(new ApiError('Periodo no encontrado.', 404));

    await useFinanceStore.getState().fetchDatos();

    const state = useFinanceStore.getState();
    expect(state.isLoading).toBe(false);
    expect(state.periodo).toBeNull();
    expect(state.error).toBeInstanceOf(ApiError);
  });

  it('updateTransaccion type-change executes Create-before-Delete and preserves original if create fails', async () => {
    useFinanceStore.setState({
      periodo: { id: 5, mes: 12, anio: 2026, dinero_inicial: 100000, tipo_cambio_usd: null },
    });
    mockedApi.crearIngreso.mockRejectedValue(new ApiError('Server error', 500));

    await expect(
      useFinanceStore.getState().updateTransaccion('g-10', {
        tipo: 'ingreso',
        data: { descripcion: 'Reembolso', monto: 5000, fecha: '2026-12-05' },
      }),
    ).rejects.toThrow('Server error');

    expect(mockedApi.crearIngreso).toHaveBeenCalledTimes(1);
    expect(mockedApi.eliminarGasto).not.toHaveBeenCalled();
  });

  it('updateTransaccion type-change creates before deleting and rolls back newly created record if delete fails', async () => {
    useFinanceStore.setState({
      periodo: { id: 5, mes: 12, anio: 2026, dinero_inicial: 100000, tipo_cambio_usd: null },
    });
    const callOrder: string[] = [];
    mockedApi.crearIngreso.mockImplementation(async () => {
      callOrder.push('create');
      return { id: 55, periodo_id: 5, descripcion: 'Reembolso', monto: 5000, fecha: '2026-12-05' };
    });
    mockedApi.eliminarGasto.mockImplementation(async () => {
      callOrder.push('delete-old');
      throw new ApiError('Delete failed', 500);
    });
    mockedApi.eliminarIngreso.mockImplementation(async () => {
      callOrder.push('rollback-new');
    });

    await expect(
      useFinanceStore.getState().updateTransaccion('g-10', {
        tipo: 'ingreso',
        data: { descripcion: 'Reembolso', monto: 5000, fecha: '2026-12-05' },
      }),
    ).rejects.toThrow('Delete failed');

    expect(callOrder).toEqual(['create', 'delete-old', 'rollback-new']);
    expect(mockedApi.eliminarIngreso).toHaveBeenCalledWith(55);
  });

  it('updateTransaccion type-change happy path executes Create-before-Delete and reloads active period', async () => {
    const fetchDatosSpy = jest.spyOn(useFinanceStore.getState(), 'fetchDatos').mockResolvedValue();
    useFinanceStore.setState({
      periodo: { id: 5, mes: 12, anio: 2026, dinero_inicial: 100000, tipo_cambio_usd: null },
    });
    const callOrder: string[] = [];
    mockedApi.crearIngreso.mockImplementation(async () => {
      callOrder.push('create');
      return { id: 55, periodo_id: 5, descripcion: 'Reembolso', monto: 5000, fecha: '2026-12-05' };
    });
    mockedApi.eliminarGasto.mockImplementation(async () => {
      callOrder.push('delete-old');
    });

    await useFinanceStore.getState().updateTransaccion('g-10', {
      tipo: 'ingreso',
      data: { descripcion: 'Reembolso', monto: 5000, fecha: '2026-12-05' },
    });

    expect(callOrder).toEqual(['create', 'delete-old']);
    expect(mockedApi.eliminarGasto).toHaveBeenCalledWith(10);
    expect(fetchDatosSpy).toHaveBeenCalledWith(5);
    fetchDatosSpy.mockRestore();
  });

  it('rejects deleting virtual initial balance transaction', async () => {
    await expect(useFinanceStore.getState().deleteTransaccion('i-5')).rejects.toThrow(
      'dinero inicial',
    );
  });

  it('creates a gasto in addTransaccion and reloads active period', async () => {
    const fetchDatosSpy = jest.spyOn(useFinanceStore.getState(), 'fetchDatos').mockResolvedValue();
    useFinanceStore.setState({
      periodo: { id: 5, mes: 12, anio: 2026, dinero_inicial: 100000, tipo_cambio_usd: null },
    });
    mockedApi.crearGasto.mockResolvedValue({
      id: 99,
      periodo_id: 5,
      categoria_id: 1,
      descripcion: 'Café',
      monto: 2500,
      fecha: '2026-12-10',
    });

    await useFinanceStore.getState().addTransaccion('gasto', {
      categoria_id: 1,
      descripcion: 'Café',
      monto: 2500,
      fecha: '2026-12-10',
    });

    expect(mockedApi.crearGasto).toHaveBeenCalledWith(
      expect.objectContaining({ periodo_id: 5, monto: 2500 }),
    );
    expect(fetchDatosSpy).toHaveBeenCalledWith(5);
    fetchDatosSpy.mockRestore();
  });

  it('deletes a non-virtual gasto and reloads active period', async () => {
    const fetchDatosSpy = jest.spyOn(useFinanceStore.getState(), 'fetchDatos').mockResolvedValue();
    useFinanceStore.setState({
      periodo: { id: 5, mes: 12, anio: 2026, dinero_inicial: 100000, tipo_cambio_usd: null },
    });
    mockedApi.eliminarGasto.mockResolvedValue();

    await useFinanceStore.getState().deleteTransaccion('g-42');

    expect(mockedApi.eliminarGasto).toHaveBeenCalledWith(42);
    expect(fetchDatosSpy).toHaveBeenCalledWith(5);
    fetchDatosSpy.mockRestore();
  });
});
