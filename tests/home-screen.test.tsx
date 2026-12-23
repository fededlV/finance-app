import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import HomeScreen from '../app/(tabs)/index';
import { useAuthStore } from '../src/store/useAuthStore';
import { useFinanceStore } from '../src/store/useFinanceStore';
import { formatShortDate } from '../src/utils/date';

const mockPush = jest.fn();
const mockRefetch = jest.fn();
let mockDashboard: Record<string, unknown>;

jest.mock('@expo/vector-icons', () => {
  const Ionicons = () => null;
  Ionicons.glyphMap = {};
  return { Ionicons };
});
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@react-navigation/native', () => ({ useFocusEffect: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('../src/hooks/useDashboard', () => ({ useDashboard: () => mockDashboard }));

const periodo = { id: 1, mes: 12, anio: 2026, dinero_inicial: 100, tipo_cambio_usd: null };

beforeEach(() => {
  jest.clearAllMocks();
  useFinanceStore.setState(useFinanceStore.getInitialState(), true);
  useAuthStore.setState({
    user: { id: 1, email: 'ana@example.com', nombre: 'Ana', creado_en: '2026-12-22 00:00:00' },
  });
  mockDashboard = {
    isLoading: false,
    error: null,
    balance: { total: 100, ingresos: 200, egresos: 300, ahorros: 400 },
    periodo,
    ultimasTransacciones: [],
    refetch: mockRefetch,
  };
});

describe('Inicio (S2.3, S4.1)', () => {
  it('greets the signed-in user and names the period', async () => {
    await render(<HomeScreen />);
    expect(screen.getByText('Hola, Ana')).toBeTruthy();
    expect(screen.getByText('Diciembre 2026')).toBeTruthy();
    expect(screen.queryByText(/Fede/)).toBeNull();
  });

  it('shows dollar savings only when the API summary provides them', async () => {
    const view = await render(<HomeScreen />);
    expect(screen.queryByText('Dólares')).toBeNull();
    await view.unmount();

    useFinanceStore.setState({
      resumen: {
        periodo,
        total_ingresado: 0,
        total_gastado: 0,
        total_ahorrado_ars: 0,
        total_ahorrado_usd: 125000,
        saldo_disponible: 0,
        porcentaje_ahorro: 0,
        gastos_por_categoria: [],
        presupuestos_estado: [],
      },
    });
    await render(<HomeScreen />);
    expect(screen.getByText('US$ 1.250,00')).toBeTruthy();
  });

  it('opens the filtered movements from each summary', async () => {
    await render(<HomeScreen />);
    for (const [name, tipo] of [
      ['Ingresos', 'ingreso'],
      ['Gastos', 'gasto'],
      ['Ahorros', 'ahorro'],
    ]) {
      await fireEvent.press(screen.getByText(name));
      expect(mockPush).toHaveBeenLastCalledWith({ pathname: '/transacciones', params: { tipo } });
    }
  });

  it('offers a retry after a load error', async () => {
    mockDashboard = { ...mockDashboard, error: new Error('boom') };
    await render(<HomeScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });
});

describe('formatShortDate', () => {
  it.each([
    ['2026-12-07', '7 dic'],
    ['2026-01-31 10:00:00', '31 ene'],
    ['sin fecha', 'sin fecha'],
  ])('formats %s without shifting the day', (input, expected) => {
    expect(formatShortDate(input)).toBe(expected);
  });
});
