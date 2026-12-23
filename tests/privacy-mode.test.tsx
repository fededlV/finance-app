import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import HomeScreen from '../app/(tabs)/index';
import ResumenScreen from '../app/(tabs)/resumen';
import ComparacionMensualCard from '../src/components/features/ComparacionMensualCard';
import SaldoCard from '../src/components/features/SaldoCard';
import { MoneyText } from '../src/components/ui/MoneyText';
import TransaccionItem from '../src/components/ui/TransaccionItem';
import { api } from '../src/services/api';
import { useFinanceStore } from '../src/store/useFinanceStore';
import { useSecurityStore } from '../src/store/useSecurityStore';
import type { Transaccion } from '../src/types';
import type { Ahorro, Periodo, Resumen, ResumenComparativa } from '../src/types/finance';

const mockCartesianChart = jest.fn((_props: Record<string, unknown>) => null);
const mockPolarChart = jest.fn((_props: Record<string, unknown>) => null);

jest.mock('victory-native', () => ({
  CartesianChart: (props: Record<string, unknown>) => mockCartesianChart(props),
  PolarChart: (props: Record<string, unknown>) => mockPolarChart(props),
  Pie: { Chart: () => null },
  Bar: () => null,
}));

jest.mock('@expo/vector-icons', () => {
  const Ionicons = () => null;
  Ionicons.glyphMap = {};
  return { Ionicons };
});

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));

jest.mock('@react-navigation/native', () => ({ useFocusEffect: jest.fn() }));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

jest.mock('expo-local-authentication', () => ({
  authenticateAsync: jest.fn(),
  hasHardwareAsync: jest.fn(),
  isEnrolledAsync: jest.fn(),
}));

jest.mock('../src/services/api', () => ({
  api: { getAhorros: jest.fn(), getResumen: jest.fn() },
  setUnauthorizedHandler: jest.fn(),
  NetworkError: class NetworkError extends Error {},
}));

const mockGasto: Transaccion = {
  id: 'g-1',
  descripcion: 'Supermercado',
  monto: 123456,
  categoria: 'otros',
  tipo: 'gasto',
  fecha: '2026-12-01',
};

jest.mock('../src/hooks/useDashboard', () => ({
  useDashboard: () => ({
    isLoading: false,
    error: null,
    balance: { total: 987654, ingresos: 876543, egresos: 765432, ahorros: 654321 },
    periodo: null,
    ultimasTransacciones: [mockGasto],
    refetch: jest.fn(),
  }),
}));

const PRIVACY_KEY = 'misfinanzas_privacy_mode';
const DOTS = '••••••';

const tree = () => JSON.stringify(screen.toJSON());
const setPrivacy = (privacyMode: boolean) => useSecurityStore.setState({ privacyMode });

// Every masked amount on screen must hide sign and digits, visually and for screen readers
const expectMasked = (count: number) => {
  const amounts = screen.getAllByText(new RegExp(DOTS));
  expect(amounts).toHaveLength(count);
  for (const amount of amounts) {
    expect(amount).not.toHaveTextContent(/[-\d]/);
    expect(amount.props.accessibilityLabel).toContain('Monto oculto');
    expect(amount.props.accessibilityLabel).not.toMatch(/[-\d]/);
  }
};

beforeEach(() => {
  jest.clearAllMocks();
  useSecurityStore.setState(useSecurityStore.getInitialState(), true);
  useFinanceStore.setState(useFinanceStore.getInitialState(), true);
});

describe('MoneyText (P1.3 S9)', () => {
  it.each([
    ['ARS', { cents: 123456 }, '$ 1.234,56', `$ ${DOTS}`, 'Monto oculto'],
    ['USD', { cents: 50000, currency: 'USD' }, 'US$ 500,00', `US$ ${DOTS}`, 'Monto oculto'],
    ['negative', { cents: 123456, negative: true }, '-$ 1.234,56', `$ ${DOTS}`, 'Monto oculto'],
    ['negative cents', { cents: -123456 }, '$ -1.234,56', `$ ${DOTS}`, 'Monto oculto'],
    [
      'prefix and suffix',
      { cents: 123456, prefix: 'vs ', suffix: ' mes ant.' },
      'vs $ 1.234,56 mes ant.',
      `vs $ ${DOTS} mes ant.`,
      'vs Monto oculto mes ant.',
    ],
  ] as const)('renders and masks %s', async (_name, props, visible, masked, label) => {
    await render(<MoneyText testID="money" {...props} />);
    expect(screen.getByTestId('money').props.children).toBe(visible);
    expect(screen.getByTestId('money').props.accessibilityLabel).toBeUndefined();

    await act(async () => setPrivacy(true));
    expect(screen.getByTestId('money').props.children).toBe(masked);
    expect(screen.getByTestId('money').props.accessibilityLabel).toBe(label);
  });

  it('does not let a caller label reveal the amount while masked', async () => {
    setPrivacy(true);
    await render(<MoneyText cents={123456} accessibilityLabel="$ 1.234,56" />);
    expect(tree()).not.toContain('1.234,56');
    expectMasked(1);
  });
});

describe('amount components (P1.3 S9)', () => {
  it.each([
    [
      'SaldoCard principal',
      () => <SaldoCard titulo="Saldo" monto={123456} tipo="principal" />,
      ['$ 1.234,56'],
    ],
    ['SaldoCard secundario', () => <SaldoCard titulo="Saldo" monto={123456} />, ['$ 1.234,56']],
    [
      'ComparacionMensualCard',
      () => (
        <ComparacionMensualCard titulo="Gastos" actual={123456} anterior={654321} tipo="gasto" />
      ),
      ['$ 1.234,56', 'vs $ 6.543,21 mes ant.'],
    ],
    ['TransaccionItem gasto', () => <TransaccionItem transaccion={mockGasto} />, ['-$ 1.234,56']],
    [
      'TransaccionItem ingreso',
      () => <TransaccionItem transaccion={{ ...mockGasto, tipo: 'ingreso' }} />,
      ['$ 1.234,56'],
    ],
  ])(
    '%s shows amounts by default and masks them in privacy mode',
    async (_name, element, texts) => {
      const view = await render(element());
      for (const text of texts) {
        expect(screen.getByText(text)).toBeTruthy();
      }
      await view.unmount();

      setPrivacy(true);
      await render(element());
      expectMasked(texts.length);
      expect(tree()).not.toMatch(/1\.234,56|6\.543,21|123456|654321/);
    },
  );
});

describe('Inicio toggle (P1.3 S9)', () => {
  it('flips the amounts, the label and the stored preference', async () => {
    await render(<HomeScreen />);
    const toggle = () => screen.getByTestId('privacy-toggle');
    expect(toggle().props.accessibilityLabel).toBe('Ocultar montos');
    expect(screen.getByText('$ 9.876,54')).toBeTruthy();

    await fireEvent.press(toggle());
    expect(useSecurityStore.getState().privacyMode).toBe(true);
    expect(toggle().props.accessibilityLabel).toBe('Mostrar montos');
    expectMasked(5);
    // FlatList keeps React elements in its props, so its tree cannot be serialized
    // Rates such as "34,78%" are not amounts and stay visible
    expect(screen.queryAllByText(/\d,\d{2}(?!%)/)).toHaveLength(0);
    await waitFor(() => expect(SecureStore.setItemAsync).toHaveBeenCalledWith(PRIVACY_KEY, '1'));

    await fireEvent.press(toggle());
    expect(toggle().props.accessibilityLabel).toBe('Ocultar montos');
    expect(screen.getByText('-$ 1.234,56')).toBeTruthy();
    await waitFor(() => expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith(PRIVACY_KEY));
  });
});

describe('ResumenScreen (P1.3 S9)', () => {
  const periodo: Periodo = {
    id: 1,
    mes: 12,
    anio: 2026,
    dinero_inicial: 100,
    tipo_cambio_usd: null,
  };
  const ahorro: Ahorro = {
    id: 1,
    periodo_id: 1,
    descripcion: 'Ahorro',
    monto: 333333,
    moneda: 'ARS',
    fecha: '2026-12-01',
  };
  const resumen: Resumen = {
    periodo,
    total_ingresado: 0,
    total_gastado: 777777,
    total_ahorrado_ars: 0,
    total_ahorrado_usd: 0,
    saldo_disponible: 0,
    porcentaje_ahorro: 0,
    gastos_por_categoria: [{ categoria_id: 1, nombre: 'Comida', total: 888888, porcentaje: 50 }],
    presupuestos_estado: [
      { categoria_id: 1, limite: 666666, gastado: 555555, porcentaje_usado: 83 },
    ],
  };

  beforeEach(() => {
    jest
      .mocked(api.getAhorros)
      .mockResolvedValue([ahorro, { ...ahorro, id: 2, monto: 444444, moneda: 'USD' }]);
    jest.mocked(api.getResumen).mockResolvedValue(resumen);
    useFinanceStore.setState({
      periodos: [periodo],
      resumen,
      comparativa: {
        periodo_actual: { ...resumen, total_gastado: 123456, total_ahorrado_ars: 222222 },
        periodo_anterior: { ...resumen, total_ahorrado_ars: 333333 },
      } as unknown as ResumenComparativa,
      transacciones: [mockGasto, { ...mockGasto, id: 'a-1', tipo: 'ahorro', monto: 222222 }],
      fetchDatos: jest.fn(async () => undefined),
    });
  });

  const renderLoaded = async () => {
    await render(<ResumenScreen />);
    await screen.findByText(/^USD: /);
    await waitFor(() => expect(mockCartesianChart).toHaveBeenCalled());
  };

  it('shows savings and budget amounts by default', async () => {
    await renderLoaded();
    for (const text of ['ARS: $ 3.333,33', 'USD: US$ 4.444,44', /^\$ 5\.555,55 \//, '$ 6.666,66']) {
      expect(screen.getByText(text)).toBeTruthy();
    }
  });

  it('masks every amount, including savings and budgets', async () => {
    setPrivacy(true);
    await renderLoaded();
    expectMasked(8);
    expect(tree()).not.toMatch(
      /1\.234,56|2\.222,22|3\.333,33|4\.444,44|5\.555,55|6\.666,66|7\.777,77|8\.888,88/,
    );
    expect(tree()).not.toMatch(/123456|([2-8])\1{5}/);
  });

  it('gives the charts no prop that would draw numeric labels', async () => {
    setPrivacy(true);
    await renderLoaded();
    expect(mockPolarChart).toHaveBeenCalled();
    for (const [props] of [...mockCartesianChart.mock.calls, ...mockPolarChart.mock.calls]) {
      for (const prop of ['axisOptions', 'xAxis', 'yAxis', 'frame', 'font']) {
        expect(props).not.toHaveProperty(prop);
      }
    }
  });
});
