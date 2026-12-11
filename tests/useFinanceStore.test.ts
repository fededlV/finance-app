import {
  getCategoriaIdByKey,
  getCategoriaKeyById,
  parseUiId,
  selectBalance,
  selectGastosPorCategoria,
  selectMostFrequentCategory,
  selectUltimas5,
  useFinanceStore,
} from '../src/store/useFinanceStore';
import { api } from '../src/services/api';

jest.mock('../src/services/api', () => {
  const actual = jest.requireActual('../src/services/api');
  return {
    ...actual,
    api: {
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
      eliminarGasto: jest.fn(),
      eliminarAhorro: jest.fn(),
      eliminarIngreso: jest.fn(),
    },
  };
});

const mockedApi = api as jest.Mocked<typeof api>;

describe('useFinanceStore helpers & selectors', () => {
  it('parses UI prefixed IDs accurately', () => {
    expect(parseUiId('g-42')).toEqual({ dbId: 42, tipo: 'gasto' });
    expect(parseUiId('a-7')).toEqual({ dbId: 7, tipo: 'ahorro' });
    expect(parseUiId('i-db-15')).toEqual({ dbId: 15, tipo: 'ingreso' });
    expect(parseUiId('i-3')).toEqual({ dbId: 3, tipo: 'virtual_inicial' });
    expect(parseUiId('unknown')).toEqual({ dbId: 0, tipo: 'gasto' });
  });

  it('maps known category keys and IDs with fallback to otro (8)', () => {
    expect(getCategoriaIdByKey('comida')).toBe(1);
    expect(getCategoriaIdByKey('educacion')).toBe(7);
    expect(getCategoriaIdByKey('desconocida')).toBe(8);
    expect(getCategoriaKeyById(1)).toBe('comida');
    expect(getCategoriaKeyById(999)).toBe('otro');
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
    useFinanceStore.setState({
      transacciones: [],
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

  it('loads period, summary, and transactions in fetchDatos', async () => {
    const periodo = {
      id: 5,
      mes: 12,
      anio: 2026,
      dinero_inicial: 100000,
      tipo_cambio_usd: 1000,
      created_at: '2026-12-01T00:00:00Z',
    };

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
    mockedApi.getComparativa.mockResolvedValue({ actual: {}, anterior: {} });
    mockedApi.getGastos.mockResolvedValue([
      {
        id: 10,
        periodo_id: 5,
        categoria_id: 1,
        descripcion: 'Super',
        monto: 25000,
        fecha: '2026-12-02',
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
    expect(state.balance).toEqual({
      total: 115000,
      ingresos: 150000,
      egresos: 25000,
      ahorros: 110000, // 10000 ARS + (100 USD * 1000)
    });
    expect(state.transacciones.map((t) => t.id)).toEqual(['i-5', 'i-db-30', 'g-10', 'a-20']);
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
