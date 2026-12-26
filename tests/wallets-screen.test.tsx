import React from 'react';
import { Dimensions, Platform } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import BilleterasScreen from '../app/(tabs)/billeteras';
import NuevaBilleteraScreen from '../app/(tabs)/nueva-billetera';
import HomeScreen from '../app/(tabs)/index';
import { useSecurityStore } from '../src/store/useSecurityStore';
import { useWalletsStore } from '../src/store/useWalletsStore';

const mockNavigate = jest.fn();
const mockPush = jest.fn();

jest.mock('@expo/vector-icons', () => {
  const Ionicons = () => null;
  Ionicons.glyphMap = {};
  return { Ionicons };
});
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, navigate: mockNavigate }),
}));
jest.mock('@react-navigation/native', () => ({ useFocusEffect: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('../src/hooks/useDashboard', () => ({
  useDashboard: () => ({
    isLoading: false,
    error: null,
    balance: { total: 987654, ingresos: 876543, egresos: 765432, ahorros: 654321 },
    periodo: null,
    ultimasTransacciones: [],
    refetch: jest.fn(),
  }),
}));

const DEMO = 'Datos de demostración';
const initial = useWalletsStore.getInitialState();
const originalOS = Platform.OS;
const originalWindow = Dimensions.get('window');
const setLayout = (os: string, width: number) => {
  Object.defineProperty(Platform, 'OS', { configurable: true, value: os });
  Dimensions.set({ window: { width, height: 900, scale: 1, fontScale: 1 } });
};
const type = (label: string, value: string) =>
  fireEvent.changeText(screen.getByLabelText(label), value);
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(() => {
  jest.clearAllMocks();
  setLayout('android', 375);
  useSecurityStore.setState(useSecurityStore.getInitialState(), true);
  useWalletsStore.setState(initial, true);
  useWalletsStore.getState().reset();
});

afterAll(() => {
  Object.defineProperty(Platform, 'OS', { configurable: true, value: originalOS });
  Dimensions.set({ window: originalWindow });
});

describe('Billeteras states (S6.1)', () => {
  it('shows the summary, one card per wallet, and the demo badge', async () => {
    await render(<BilleterasScreen />);
    expect(await screen.findAllByTestId('wallet-card')).toHaveLength(4);
    expect(screen.getByText(DEMO)).toBeTruthy();
    expect(screen.getByText('34,78% TNA prom.')).toBeTruthy();
    expect(screen.getByText('$ 1.150.000,00')).toBeTruthy();
    expect(screen.getByText('+$ 364,38/día')).toBeTruthy();
  });

  it('shows a loading state', async () => {
    useWalletsStore.setState({ status: 'loading', load: jest.fn(async () => undefined) });
    await render(<BilleterasScreen />);
    expect(screen.getByTestId('wallets-loading')).toBeTruthy();
    expect(screen.queryAllByTestId('wallet-card')).toHaveLength(0);
  });

  it('retries after an error', async () => {
    const load = jest.fn(async () => undefined);
    useWalletsStore.setState({ status: 'error', load });
    await render(<BilleterasScreen />);
    load.mockClear();
    await press('Reintentar');
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('shows an empty state', async () => {
    useWalletsStore.setState({ status: 'ready', wallets: [] });
    await render(<BilleterasScreen />);
    expect(screen.getByText('Todavía no tenés billeteras')).toBeTruthy();
  });

  it('masks every amount in Privacy Mode (S4.3)', async () => {
    useSecurityStore.setState({ privacyMode: true });
    await render(<BilleterasScreen />);
    await screen.findAllByTestId('wallet-card');
    expect(screen.queryAllByText(/\d,\d{2}(?!%)/)).toHaveLength(0);
    expect(JSON.stringify(screen.toJSON())).not.toMatch(/1\.150\.000|450\.000|600\.000|364,38/);
  });
});

describe('new wallet (S6.2, S6.3)', () => {
  const fill = async (values: Record<string, string>) => {
    for (const [label, value] of Object.entries(values)) {
      await type(label, value);
    }
  };
  const VALID = {
    'Nombre de la billetera': 'Cocos',
    'Saldo actual (ARS)': '350000',
    'TNA anual (%)': '38',
  };

  it('updates the estimate live and saves once on a double press', async () => {
    await useWalletsStore.getState().load();
    await render(<NuevaBilleteraScreen />);
    await fill(VALID);
    expect(screen.getByText('+$ 364,38')).toBeTruthy();
    expect(screen.getByText('+$ 10.931,51')).toBeTruthy();
    await type('Tope remunerado (opcional)', '100000');
    expect(screen.queryByText('+$ 364,38')).toBeNull();

    const save = screen.getByRole('button', { name: 'Guardar billetera' });
    await act(async () => {
      // Both presses land before React can disable the button
      save.props.onClick({ stopPropagation: jest.fn() });
      save.props.onClick({ stopPropagation: jest.fn() });
    });
    const created = useWalletsStore.getState().wallets.filter((w) => w.nombre === 'Cocos');
    expect(created).toHaveLength(1);
    expect(created[0]).toMatchObject({ saldo: 35000000, tna_bps: 3800, tope: 10000000 });
    expect(mockNavigate).toHaveBeenCalledWith('/billeteras');
  });

  it.each([
    ['an empty name', { 'Nombre de la billetera': '  ' }, 'Ingresá un nombre.'],
    ['an empty balance', { 'Saldo actual (ARS)': '' }, 'Ingresá un saldo de cero o más.'],
    ['a rate over 1000%', { 'TNA anual (%)': '1000,01' }, 'Ingresá una TNA entre 0% y 1000%.'],
    ['a negative balance', { 'Saldo actual (ARS)': '-100' }, 'Ingresá un saldo de cero o más.'],
    ['a negative rate', { 'TNA anual (%)': '-5' }, 'Ingresá una TNA entre 0% y 1000%.'],
    [
      'a negative cap',
      { 'Tope remunerado (opcional)': '-100' },
      'El tope tiene que ser mayor a cero.',
    ],
    ['an empty rate', { 'TNA anual (%)': '' }, 'Ingresá una TNA entre 0% y 1000%.'],
    ['a cap of zero', { 'Tope remunerado (opcional)': '0' }, 'El tope tiene que ser mayor a cero.'],
  ])('rejects %s next to its field', async (_name, change, message) => {
    const create = jest.fn(async () => undefined);
    useWalletsStore.setState({ create });
    await render(<NuevaBilleteraScreen />);
    await fill({ ...VALID, ...change });
    await press('Guardar billetera');
    expect(screen.getByRole('alert')).toHaveTextContent(message);
    expect(create).not.toHaveBeenCalled();
  });

  it.each([
    ['38.5', 3850],
    ['38,55', 3855],
    ['1000', 100000],
  ])('reads the rate %s as %i basis points', async (text, bps) => {
    const create = jest.fn(async () => undefined);
    useWalletsStore.setState({ create });
    await render(<NuevaBilleteraScreen />);
    await fill({ ...VALID, 'TNA anual (%)': text });
    await press('Guardar billetera');
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ tna_bps: bps }));
  });

  it('starts empty again after a save, because the tab keeps the screen mounted', async () => {
    await render(<NuevaBilleteraScreen />);
    await fill(VALID);
    await press('Guardar billetera');
    expect(mockNavigate).toHaveBeenCalledWith('/billeteras');
    for (const label of Object.keys(VALID)) {
      expect(screen.getByLabelText(label).props.value).toBe('');
    }
  });

  it('keeps the form open and explains a failed save', async () => {
    useWalletsStore.setState({ create: jest.fn(async () => Promise.reject(new Error('x'))) });
    await render(<NuevaBilleteraScreen />);
    await fill(VALID);
    await press('Guardar billetera');
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo guardar la billetera.');
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});

describe('new wallet presentation (S6.4)', () => {
  it('opens a dialog on desktop Web', async () => {
    setLayout('web', 1440);
    await render(<BilleterasScreen />);
    await press('Agregar billetera');
    expect(screen.getByTestId('new-wallet-dialog')).toBeTruthy();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it.each([
    ['web', 1023],
    ['android', 1440],
    ['ios', 375],
  ])('opens a full screen on %s at %i px', async (os, width) => {
    setLayout(os, width);
    await render(<BilleterasScreen />);
    await press('Agregar billetera');
    expect(mockPush).toHaveBeenCalledWith('/nueva-billetera');
    expect(screen.queryByTestId('new-wallet-dialog')).toBeNull();
  });
});

describe('Inicio with sample wallets (S6.5, D4)', () => {
  it('links to Billeteras without changing or adding any amount', async () => {
    await render(<HomeScreen />);
    expect(await screen.findByText('4 billeteras · 34,78% TNA prom.')).toBeTruthy();
    expect(screen.getByText(DEMO)).toBeTruthy();
    const amounts = screen.getAllByText(/^\$ /).map((node) => node.props.children);
    expect(amounts).toEqual(['$ 9.876,54', '$ 8.765,43', '$ 7.654,32', '$ 6.543,21']);

    const card = screen.getByRole('button', { name: /^Billeteras/ });
    expect(card.props.accessibilityLabel).toContain(DEMO);
    await fireEvent.press(card);
    expect(mockPush).toHaveBeenCalledWith('/billeteras');
  });
});
