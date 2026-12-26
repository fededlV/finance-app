import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import TransaccionesScreen from '../app/(tabs)/transacciones';
import ResumenScreen from '../app/(tabs)/resumen';
import { useFinanceStore } from '../src/store/useFinanceStore';
import { confirmAction } from '../src/utils/platform';
import type { Transaccion } from '../src/types';

const mockPush = jest.fn();

jest.mock('victory-native', () => ({
  CartesianChart: () => null,
  PolarChart: () => null,
  Pie: { Chart: () => null },
  Bar: () => null,
}));
jest.mock('@expo/vector-icons', () => {
  const Ionicons = () => null;
  Ionicons.glyphMap = {};
  return { Ionicons };
});
let mockSetParams: (params: { tipo?: string }) => void = () => undefined;
jest.mock('expo-router', () => {
  const ReactMod = require('react') as typeof React;
  return {
    useRouter: () => ({
      push: mockPush,
      back: jest.fn(),
      setParams: (params: { tipo?: string }) => mockSetParams(params),
    }),
    useLocalSearchParams: () => {
      const [params, setParams] = ReactMod.useState<{ tipo?: string }>({});
      mockSetParams = setParams;
      return params;
    },
  };
});
jest.mock('@react-navigation/native', () => ({ useFocusEffect: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('../src/utils/platform', () => ({
  confirmAction: jest.fn(),
  notifyMessage: jest.fn(),
  exportXlsxBase64: jest.fn(),
}));
jest.mock('../src/services/api', () => ({
  api: { getAhorros: jest.fn(async () => []) },
  setUnauthorizedHandler: jest.fn(),
}));

const base = { monto: 100, categoria: 'transporte', fecha: '2026-12-07' };
const gasto: Transaccion = { ...base, id: 'g-1', tipo: 'gasto', descripcion: 'Taxi' };
const sueldo: Transaccion = { ...base, id: 'i-db-2', tipo: 'ingreso', descripcion: 'Sueldo' };
const deleteTransaccion = jest.fn(async () => undefined);

beforeEach(() => {
  jest.clearAllMocks();
  useFinanceStore.setState({
    ...useFinanceStore.getInitialState(),
    transacciones: [gasto, sueldo],
    fetchDatos: jest.fn(async () => undefined),
    deleteTransaccion,
  });
});

describe('Movimientos (S4.1)', () => {
  it('filters by type and by description', async () => {
    await render(<TransaccionesScreen />);
    expect(screen.getByText('Taxi')).toBeTruthy();
    expect(screen.queryByText('Sueldo')).toBeNull();

    await fireEvent.press(screen.getByRole('tab', { name: 'Ingresos' }));
    expect(screen.getByRole('tab', { name: 'Ingresos', selected: true })).toBeTruthy();
    expect(screen.getByText('Sueldo')).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText('Buscar por descripción'), 'zzz');
    expect(screen.queryByText('Sueldo')).toBeNull();
    expect(screen.getByText('No hay movimientos')).toBeTruthy();
  });

  it('follows the Inicio shortcuts while it stays mounted', async () => {
    const selected = () => screen.getByRole('tab', { selected: true }).props.accessibilityLabel;
    await render(<TransaccionesScreen />);
    await act(async () => mockSetParams({ tipo: 'ingreso' }));
    expect(selected()).toBe('Ingresos');

    // The same shortcut must work again after a manual change
    await fireEvent.press(screen.getByRole('tab', { name: 'Gastos' }));
    expect(selected()).toBe('Gastos');
    await act(async () => mockSetParams({ tipo: 'ingreso' }));
    expect(selected()).toBe('Ingresos');

    await act(async () => mockSetParams({ tipo: 'unknown' }));
    expect(selected()).toBe('Gastos');
  });

  it('deletes only after a confirmation that also works on Web', async () => {
    await render(<TransaccionesScreen />);
    await fireEvent(screen.getByText('Taxi'), 'longPress');
    expect(deleteTransaccion).not.toHaveBeenCalled();

    await jest.mocked(confirmAction).mock.calls[0][3]();
    expect(deleteTransaccion).toHaveBeenCalledWith('g-1');
  });
});

describe('Análisis comparison (S4.2)', () => {
  it('shows an empty state instead of sample amounts without comparison data', async () => {
    await render(<ResumenScreen />);
    expect(await screen.findAllByText('Sin datos del mes anterior')).toHaveLength(2);
    expect(screen.queryByText(/620\.000|120\.000/)).toBeNull();
  });
});
