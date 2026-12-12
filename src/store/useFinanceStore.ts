/**
 * Propósito: Gestión de estado global de transacciones usando Zustand conectado al API.
 * Ubicación: src/store/useFinanceStore.ts
 */

import { create } from 'zustand';
import { Transaccion, TipoTransaccion } from '../types';
import {
  Categoria,
  CrearAhorroInput,
  CrearGastoInput,
  CrearIngresoInput,
  Periodo,
  Resumen,
  ResumenComparativa,
} from '../types/finance';
import { api } from '../services/api';
import { getAuthEpoch } from '../services/tokenStorage';

export interface Balance {
  total: number;
  ingresos: number;
  egresos: number;
  ahorros: number;
}

export type AddGastoData = Omit<CrearGastoInput, 'periodo_id'>;
export type AddAhorroData = Omit<CrearAhorroInput, 'periodo_id'>;
export type AddIngresoData = Omit<CrearIngresoInput, 'periodo_id'>;
export type AddTransaccionData = AddGastoData | AddAhorroData | AddIngresoData;

export type UpdateTransaccionPayload =
  | { tipo: 'gasto'; data: AddGastoData }
  | { tipo: 'ahorro'; data: AddAhorroData }
  | { tipo: 'ingreso'; data: AddIngresoData };

export const DEFAULT_CATEGORIAS: Categoria[] = [
  { id: 1, nombre: 'Alimentación', icono: 'cart', color: '#FF6B6B' },
  { id: 2, nombre: 'Transporte', icono: 'car', color: '#4ECDC4' },
  { id: 3, nombre: 'Salud', icono: 'heart', color: '#FF8C42' },
  { id: 4, nombre: 'Entretenimiento', icono: 'game-controller', color: '#A855F7' },
  { id: 5, nombre: 'Servicios', icono: 'flash', color: '#3B82F6' },
  { id: 6, nombre: 'Indumentaria', icono: 'shirt', color: '#EC4899' },
  { id: 7, nombre: 'Educación', icono: 'book', color: '#F59E0B' },
  { id: 8, nombre: 'Otros', icono: 'ellipsis-horizontal', color: '#6B7280' },
];

const LEGACY_CATEGORY_ALIASES: Record<string, string> = {
  comida: 'alimentacion',
  ocio: 'entretenimiento',
  hogar: 'servicios',
  otro: 'otros',
};

const VIRTUAL_CATEGORY_DISPLAY: Record<string, { nombre: string; icono: string; color: string }> = {
  trabajo: { nombre: 'Trabajo', icono: 'briefcase', color: '#27500A' },
  ahorro: { nombre: 'Ahorro', icono: 'wallet', color: '#185FA5' },
};

export function normalizeCategoryKey(value: string): string {
  const normalized = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-');

  return LEGACY_CATEGORY_ALIASES[normalized] ?? normalized;
}

export function isOtrosCategory(keyOrName: string): boolean {
  return normalizeCategoryKey(keyOrName) === 'otros';
}

export function resolveGastoNota(
  categoriaKey: string,
  categoriaPersonalizada: string,
  previousCategoriaKey?: string,
  previousNota?: string | null,
): { ok: true; nota: string | null } | { ok: false; error: string } {
  if (!isOtrosCategory(categoriaKey)) {
    if (previousCategoriaKey && isOtrosCategory(previousCategoriaKey)) {
      return { ok: true, nota: null };
    }
    return { ok: true, nota: previousNota ?? null };
  }

  const trimmed = categoriaPersonalizada.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'Por favor especificá la categoría del movimiento cuando seleccionás "Otros".',
    };
  }

  return { ok: true, nota: trimmed };
}

function getEffectiveCategorias(categorias?: Categoria[]): Categoria[] {
  return categorias && categorias.length > 0 ? categorias : DEFAULT_CATEGORIAS;
}

export function getCategoriaIdByKey(key: string, categorias?: Categoria[]): number {
  const list = getEffectiveCategorias(categorias);
  const targetKey = normalizeCategoryKey(key);
  const matched = list.find((cat) => normalizeCategoryKey(cat.nombre) === targetKey);
  if (matched) {
    return matched.id;
  }

  const otros = list.find((cat) => isOtrosCategory(cat.nombre));
  return otros?.id ?? 8;
}

export function getCategoriaKeyById(id: number, categorias?: Categoria[]): string {
  const list = getEffectiveCategorias(categorias);
  const matched = list.find((cat) => cat.id === id);
  return matched ? normalizeCategoryKey(matched.nombre) : 'otros';
}

export function getCategoriaDisplay(
  key: string,
  categorias?: Categoria[],
): { nombre: string; icono: string; color: string } {
  const normalized = normalizeCategoryKey(key);
  if (VIRTUAL_CATEGORY_DISPLAY[normalized]) {
    return VIRTUAL_CATEGORY_DISPLAY[normalized];
  }

  const list = getEffectiveCategorias(categorias);
  const matched = list.find((cat) => normalizeCategoryKey(cat.nombre) === normalized);
  if (matched) {
    return { nombre: matched.nombre, icono: matched.icono, color: matched.color };
  }

  return { nombre: 'Otros', icono: 'ellipsis-horizontal', color: '#6B7280' };
}

export function parseUiId(id: string): { dbId: number; tipo: TipoTransaccion | 'virtual_inicial' } {
  if (id.startsWith('g-')) {
    return { dbId: parseInt(id.substring(2), 10), tipo: 'gasto' };
  } else if (id.startsWith('a-')) {
    return { dbId: parseInt(id.substring(2), 10), tipo: 'ahorro' };
  } else if (id.startsWith('i-db-')) {
    return { dbId: parseInt(id.substring(5), 10), tipo: 'ingreso' };
  } else if (id.startsWith('i-')) {
    return { dbId: parseInt(id.substring(2), 10), tipo: 'virtual_inicial' };
  }
  return { dbId: 0, tipo: 'gasto' };
}

interface FinanceState {
  transacciones: Transaccion[];
  categorias: Categoria[];
  balance: Balance;
  periodo: Periodo | null;
  periodos: Periodo[];
  isLoading: boolean;
  error: Error | null;
  comparativa: ResumenComparativa | null;
  resumen: Resumen | null;
  categoriaFrecuencia: Record<string, number>;

  // Acciones
  fetchDatos: (periodoId?: number) => Promise<void>;
  fetchComparativa: (periodoId: number) => Promise<void>;
  addTransaccion: (tipo: TipoTransaccion, data: AddTransaccionData) => Promise<void>;
  updateTransaccion: (id: string, updates: UpdateTransaccionPayload) => Promise<void>;
  deleteTransaccion: (id: string) => Promise<void>;
  reset: () => void;
}

export const INITIAL_FINANCE_STATE = {
  transacciones: [] as Transaccion[],
  categorias: [] as Categoria[],
  balance: { total: 0, ingresos: 0, egresos: 0, ahorros: 0 } as Balance,
  periodo: null as Periodo | null,
  periodos: [] as Periodo[],
  isLoading: false,
  error: null as Error | null,
  comparativa: null as ResumenComparativa | null,
  resumen: null as Resumen | null,
  categoriaFrecuencia: {} as Record<string, number>,
};

const formatPeriodStartDate = (periodo: Periodo): string => {
  const month = String(periodo.mes).padStart(2, '0');
  return `${periodo.anio}-${month}-01`;
};

export const useFinanceStore = create<FinanceState>((set, get) => ({
  ...INITIAL_FINANCE_STATE,

  reset: () => {
    set({
      ...INITIAL_FINANCE_STATE,
      transacciones: [],
      categorias: [],
      periodos: [],
      balance: { ...INITIAL_FINANCE_STATE.balance },
      categoriaFrecuencia: {},
    });
  },

  fetchDatos: async (periodoId?: number) => {
    const epochBefore = getAuthEpoch();
    set({ isLoading: true, error: null });
    try {
      const [periodosList, categoriasList] = await Promise.all([
        api.getPeriodos(),
        api.getCategorias().catch(() => get().categorias),
      ]);
      if (getAuthEpoch() !== epochBefore) {
        return;
      }

      let currentPeriod: Periodo;
      if (periodoId && periodoId > 0) {
        const found = periodosList.find((p) => p.id === periodoId);
        currentPeriod = found ?? (await api.getPeriodoActual());
      } else {
        currentPeriod = await api.getPeriodoActual();
      }
      if (getAuthEpoch() !== epochBefore) {
        return;
      }

      const activePeriodId = currentPeriod.id;

      // Fetch summary and data
      const resumenData = await api.getResumen(activePeriodId);
      if (getAuthEpoch() !== epochBefore) {
        return;
      }

      let comparativaData: ResumenComparativa | null = null;
      try {
        comparativaData = await api.getComparativa(activePeriodId);
      } catch (err) {
        console.warn('Failed to fetch comparativa inside fetchDatos:', err);
      }
      if (getAuthEpoch() !== epochBefore) {
        return;
      }

      const [gastosData, ahorrosData, ingresosData] = await Promise.all([
        api.getGastos({ periodo_id: activePeriodId }),
        api.getAhorros(),
        api.getIngresos({ periodo_id: activePeriodId }),
      ]);
      if (getAuthEpoch() !== epochBefore) {
        return;
      }

      const tipoCambio = currentPeriod.tipo_cambio_usd ?? 1;
      const totalAhorradoArs =
        (resumenData.total_ahorrado_ars ?? 0) + (resumenData.total_ahorrado_usd ?? 0) * tipoCambio;

      const frequency: Record<string, number> = {};
      const transaccionesGastos: Transaccion[] = (gastosData ?? []).map((g) => {
        const catKey = getCategoriaKeyById(g.categoria_id, categoriasList);
        frequency[catKey] = (frequency[catKey] || 0) + 1;
        return {
          id: `g-${g.id}`,
          tipo: 'gasto',
          categoria: catKey,
          descripcion: g.descripcion,
          monto: g.monto,
          fecha: g.fecha,
          nota: g.nota ?? null,
        };
      });

      const transaccionesAhorros: Transaccion[] = (ahorrosData ?? [])
        .filter((a) => a && a.periodo_id === activePeriodId)
        .map((a) => ({
          id: `a-${a.id}`,
          tipo: 'ahorro',
          categoria: 'ahorro',
          descripcion: a.descripcion,
          monto: a.moneda === 'USD' ? a.monto * tipoCambio : a.monto,
          fecha: a.fecha,
          nota: a.nota ?? null,
          moneda: a.moneda,
          origen: a.origen,
          montoOriginal: a.monto,
        }));

      const transaccionesIngresos: Transaccion[] = (ingresosData ?? []).map((i) => ({
        id: `i-db-${i.id}`,
        tipo: 'ingreso',
        categoria: 'trabajo',
        descripcion: i.descripcion,
        monto: i.monto,
        fecha: i.fecha,
        nota: i.nota ?? null,
      }));

      const transaccionInicial: Transaccion = {
        id: `i-${activePeriodId}`,
        tipo: 'ingreso',
        categoria: 'trabajo',
        descripcion: 'Dinero Inicial Período',
        monto: currentPeriod.dinero_inicial,
        fecha: currentPeriod.created_at
          ? currentPeriod.created_at.split('T')[0]
          : formatPeriodStartDate(currentPeriod),
      };

      const todas = [
        transaccionInicial,
        ...transaccionesIngresos,
        ...transaccionesGastos,
        ...transaccionesAhorros,
      ];

      if (getAuthEpoch() !== epochBefore) {
        return;
      }

      set({
        periodo: currentPeriod,
        periodos: periodosList,
        categorias: categoriasList,
        transacciones: todas,
        balance: {
          total: resumenData.saldo_disponible ?? 0,
          ingresos: resumenData.total_ingresado ?? 0,
          egresos: resumenData.total_gastado ?? 0,
          ahorros: totalAhorradoArs,
        },
        comparativa: comparativaData,
        resumen: resumenData,
        categoriaFrecuencia: frequency,
        isLoading: false,
        error: null,
      });
    } catch (err) {
      if (getAuthEpoch() !== epochBefore) {
        return;
      }
      set({
        isLoading: false,
        error: err instanceof Error ? err : new Error('Error al cargar datos.'),
      });
    }
  },

  fetchComparativa: async (periodoId: number) => {
    const epochBefore = getAuthEpoch();
    try {
      const comparativaData = await api.getComparativa(periodoId);
      if (getAuthEpoch() !== epochBefore) {
        return;
      }
      set({ comparativa: comparativaData });
    } catch (err) {
      console.warn('Failed to fetch comparativa:', err);
    }
  },

  addTransaccion: async (tipo: TipoTransaccion, data: AddTransaccionData) => {
    const epochBefore = getAuthEpoch();
    const currentPeriodId = get().periodo?.id;
    if (!currentPeriodId) throw new Error('No hay un período activo configurado.');

    if (tipo === 'gasto') {
      await api.crearGasto({ ...(data as AddGastoData), periodo_id: currentPeriodId });
    } else if (tipo === 'ahorro') {
      await api.crearAhorro({ ...(data as AddAhorroData), periodo_id: currentPeriodId });
    } else if (tipo === 'ingreso') {
      await api.crearIngreso({ ...(data as AddIngresoData), periodo_id: currentPeriodId });
    }

    if (getAuthEpoch() !== epochBefore) {
      return;
    }

    // Reload from API to maintain synchronization
    await get().fetchDatos(currentPeriodId);
  },

  deleteTransaccion: async (id: string) => {
    const epochBefore = getAuthEpoch();
    const { dbId, tipo } = parseUiId(id);

    if (tipo === 'virtual_inicial') {
      throw new Error('No se puede eliminar la transacción virtual de dinero inicial.');
    }

    if (tipo === 'gasto') {
      await api.eliminarGasto(dbId);
    } else if (tipo === 'ahorro') {
      await api.eliminarAhorro(dbId);
    } else if (tipo === 'ingreso') {
      await api.eliminarIngreso(dbId);
    }

    if (getAuthEpoch() !== epochBefore) {
      return;
    }

    // Reload from API to maintain synchronization
    const currentPeriodId = get().periodo?.id;
    if (currentPeriodId) {
      await get().fetchDatos(currentPeriodId);
    }
  },

  updateTransaccion: async (id: string, updates: UpdateTransaccionPayload) => {
    const epochBefore = getAuthEpoch();
    const { dbId, tipo: oldTipo } = parseUiId(id);
    const currentPeriodId = get().periodo?.id;

    if (oldTipo === 'virtual_inicial') {
      if (currentPeriodId) {
        await api.actualizarPeriodo(currentPeriodId, {
          dinero_inicial: updates.data.monto,
        });
      }
    } else if (oldTipo !== updates.tipo) {
      if (!currentPeriodId) {
        throw new Error('No hay un período activo configurado.');
      }

      // Create new record FIRST to prevent data loss if POST fails
      let createdId: number;
      if (updates.tipo === 'gasto') {
        const created = await api.crearGasto({ ...updates.data, periodo_id: currentPeriodId });
        createdId = created.id;
      } else if (updates.tipo === 'ahorro') {
        const created = await api.crearAhorro({ ...updates.data, periodo_id: currentPeriodId });
        createdId = created.id;
      } else {
        const created = await api.crearIngreso({ ...updates.data, periodo_id: currentPeriodId });
        createdId = created.id;
      }

      // Delete old record; roll back newly created record on failure
      try {
        if (oldTipo === 'gasto') {
          await api.eliminarGasto(dbId);
        } else if (oldTipo === 'ahorro') {
          await api.eliminarAhorro(dbId);
        } else if (oldTipo === 'ingreso') {
          await api.eliminarIngreso(dbId);
        }
      } catch (deleteErr) {
        try {
          if (updates.tipo === 'gasto') {
            await api.eliminarGasto(createdId);
          } else if (updates.tipo === 'ahorro') {
            await api.eliminarAhorro(createdId);
          } else {
            await api.eliminarIngreso(createdId);
          }
        } catch {
          // Best-effort rollback; surface the original deletion error
        }
        throw deleteErr;
      }
    } else {
      // Normal PATCH update
      if (updates.tipo === 'gasto') {
        await api.actualizarGasto(dbId, updates.data);
      } else if (updates.tipo === 'ahorro') {
        await api.actualizarAhorro(dbId, updates.data);
      } else if (updates.tipo === 'ingreso') {
        await api.actualizarIngreso(dbId, updates.data);
      }
    }

    if (getAuthEpoch() !== epochBefore) {
      return;
    }

    // Reload from API to maintain synchronization
    if (currentPeriodId) {
      await get().fetchDatos(currentPeriodId);
    }
  },
}));

// Selectores fuera del store
export const selectBalance = (state: FinanceState) => state.balance;

export const selectUltimas5 = (state: FinanceState) => {
  return [...state.transacciones]
    .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
    .slice(0, 5);
};

export const selectGastosPorCategoria = (state: FinanceState) => {
  const gastos = state.transacciones.filter((t) => t.tipo === 'gasto');
  const mapa: Record<string, number> = {};

  gastos.forEach((g) => {
    mapa[g.categoria] = (mapa[g.categoria] || 0) + g.monto;
  });

  return Object.keys(mapa).map((key) => ({
    x: getCategoriaDisplay(key, state.categorias).nombre,
    y: mapa[key],
  }));
};

export const selectMostFrequentCategory = (state: FinanceState): string => {
  const freq = state.categoriaFrecuencia || {};
  let maxCount = -1;
  let mostFrequent = getCategoriaKeyById(1, state.categorias);
  Object.entries(freq).forEach(([cat, count]) => {
    if (count > maxCount) {
      maxCount = count;
      mostFrequent = cat;
    }
  });
  return mostFrequent;
};
