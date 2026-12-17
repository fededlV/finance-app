import React from 'react';
import { act, render, screen } from '@testing-library/react-native';
import ComparacionMensualCard from '../src/components/features/ComparacionMensualCard';
import SaldoCard from '../src/components/features/SaldoCard';
import { MoneyText } from '../src/components/ui/MoneyText';
import TransaccionItem from '../src/components/ui/TransaccionItem';
import { useFinanceStore } from '../src/store/useFinanceStore';
import { useSecurityStore } from '../src/store/useSecurityStore';
import type { Transaccion } from '../src/types';

jest.mock('@expo/vector-icons', () => {
  const Ionicons = () => null;
  Ionicons.glyphMap = {};
  return { Ionicons };
});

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

const mockGasto: Transaccion = {
  id: 'g-1',
  descripcion: 'Supermercado',
  monto: 123456,
  categoria: 'otros',
  tipo: 'gasto',
  fecha: '2026-12-01',
};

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
