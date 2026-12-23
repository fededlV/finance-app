import React from 'react';
import { Dimensions, Platform } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import TabsLayout from '../app/(tabs)/_layout';
import { useAuthStore } from '../src/store/useAuthStore';

const mockNavigate = jest.fn();
const mockPush = jest.fn();
const mockRoutes = [
  'index',
  'transacciones',
  'billeteras',
  'resumen',
  'configuracion',
  'nueva-billetera',
];
let mockActive = 'index';

jest.mock('expo-router', () => {
  const Tabs = ({ tabBar }: { tabBar: (props: unknown) => React.ReactNode }) =>
    tabBar({
      state: {
        index: mockRoutes.indexOf(mockActive),
        routes: mockRoutes.map((name) => ({
          key: name,
          name,
          params: name === 'transacciones' ? { tipo: 'ingreso' } : undefined,
        })),
      },
      navigation: { navigate: mockNavigate, emit: () => ({ defaultPrevented: false }) },
      insets: { top: 0, bottom: 0, left: 0, right: 0 },
    });
  Tabs.Screen = () => null;
  return { Tabs, useRouter: () => ({ push: mockPush }) };
});

const originalOS = Platform.OS;
const originalWindow = Dimensions.get('window');
const setup = (os: string, width: number) => {
  Object.defineProperty(Platform, 'OS', { configurable: true, value: os });
  Dimensions.set({ window: { width, height: 900, scale: 1, fontScale: 1 } });
};
const labels = () => screen.getAllByRole('tab').map((tab) => tab.props.accessibilityLabel);

beforeEach(() => {
  jest.clearAllMocks();
  mockActive = 'index';
  useAuthStore.setState({
    user: { id: 1, email: 'ana@example.com', nombre: 'Ana', creado_en: '2026-12-22 00:00:00' },
  });
});

afterEach(() => {
  Dimensions.set({ window: originalWindow });
  Object.defineProperty(Platform, 'OS', { configurable: true, value: originalOS });
});

describe('navigation shell (S3)', () => {
  it('shows the sidebar on Web from 1024 px', async () => {
    setup('web', 1024);
    await render(<TabsLayout />);

    expect(screen.getByTestId('web-sidebar')).toBeTruthy();
    expect(screen.queryByTestId('mobile-tab-bar')).toBeNull();
    expect(labels()).toEqual(['Inicio', 'Movimientos', 'Billeteras', 'Análisis', 'Ajustes']);
    expect(screen.getByText('Ana')).toBeTruthy();
    expect(screen.getByText('ana@example.com')).toBeTruthy();
  });

  it.each([
    ['web', 1023],
    ['android', 1400],
    ['ios', 375],
  ])('shows the bottom bar on %s at %i px', async (os, width) => {
    setup(os, width);
    await render(<TabsLayout />);

    expect(screen.getByTestId('mobile-tab-bar')).toBeTruthy();
    expect(screen.queryByTestId('web-sidebar')).toBeNull();
    expect(labels()).toEqual(['Inicio', 'Movimientos', 'Análisis', 'Ajustes']);
  });

  it.each([
    ['web', 1440, 'resumen', 'Análisis'],
    ['web', 1440, 'billeteras', 'Billeteras'],
    ['web', 1440, 'nueva-billetera', 'Billeteras'],
    ['android', 375, 'resumen', 'Análisis'],
    ['android', 375, 'billeteras', 'Inicio'],
  ])('on %s at %i px marks only the tab for %s', async (os, width, active, label) => {
    setup(os, width);
    mockActive = active;
    await render(<TabsLayout />);

    const selected = screen.getAllByRole('tab', { selected: true });
    expect(selected.map((tab) => tab.props.accessibilityLabel)).toEqual([label]);
  });

  it.each([
    ['web', 1440],
    ['android', 375],
  ])('navigates and opens a new movement on %s', async (os, width) => {
    setup(os, width);
    await render(<TabsLayout />);

    await fireEvent.press(screen.getByRole('tab', { name: 'Movimientos' }));
    expect(mockNavigate).toHaveBeenCalledWith('transacciones', { tipo: 'ingreso' });

    await fireEvent.press(screen.getByRole('button', { name: 'Nuevo movimiento' }));
    expect(mockPush).toHaveBeenCalledWith('/agregar-transaccion');
  });

  it('hides the bottom bar on the full-screen wallet form', async () => {
    setup('android', 375);
    mockActive = 'nueva-billetera';
    await render(<TabsLayout />);
    expect(screen.queryByTestId('mobile-tab-bar')).toBeNull();
  });

  it.each([
    ['web', 1440],
    ['android', 375],
  ])('ignores a press on the active tab on %s', async (os, width) => {
    setup(os, width);
    mockActive = 'transacciones';
    await render(<TabsLayout />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Movimientos' }));
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('swaps the navigation and keeps the route when the window is resized (S3.3)', async () => {
    const active = () => screen.getByRole('tab', { selected: true }).props.accessibilityLabel;
    setup('web', 1440);
    mockActive = 'resumen';
    await render(<TabsLayout />);
    expect(screen.getByTestId('web-sidebar')).toBeTruthy();
    expect(active()).toBe('Análisis');

    await act(async () => setup('web', 1023));
    expect(screen.queryByTestId('web-sidebar')).toBeNull();
    expect(screen.getByTestId('mobile-tab-bar')).toBeTruthy();
    expect(active()).toBe('Análisis');
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
