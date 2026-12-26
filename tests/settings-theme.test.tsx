import React from 'react';
import { Platform } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import ConfiguracionScreen from '../app/(tabs)/configuracion';
import { useThemeStore } from '../src/store/useThemeStore';

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('@react-navigation/native', () => ({ useFocusEffect: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));

const originalOS = Platform.OS;
const setPreference = jest.fn(async () => undefined);

beforeEach(() => {
  jest.clearAllMocks();
  useThemeStore.setState({ ...useThemeStore.getInitialState(), setPreference });
});
afterEach(() => {
  Platform.OS = originalOS;
});

describe('Ajustes appearance (S1.3)', () => {
  it.each([
    ['light', 'Claro'],
    ['dark', 'Oscuro'],
    ['system', 'Sistema'],
  ] as const)('shows %s as the selected option', async (preference, label) => {
    useThemeStore.setState({ preference });
    await render(<ConfiguracionScreen />);
    const selected = screen.getAllByRole('tab', { selected: true });
    expect(selected.map((tab) => tab.props.accessibilityLabel)).toEqual([label]);
  });

  it('stores the chosen option', async () => {
    await render(<ConfiguracionScreen />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Oscuro' }));
    expect(setPreference).toHaveBeenCalledWith('dark');
  });
});

describe('Ajustes screen capture row (D9)', () => {
  it.each([
    ['android', 1],
    ['ios', 1],
    ['web', 0],
  ] as const)('on %s renders %i informational rows without a switch', async (os, count) => {
    Platform.OS = os;
    await render(<ConfiguracionScreen />);
    expect(screen.queryAllByText('Protección de capturas')).toHaveLength(count);
    expect(screen.queryAllByText('Siempre activa')).toHaveLength(count);
    expect(screen.queryByLabelText('Protección de capturas')).toBeNull();
  });
});
