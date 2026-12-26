import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import AgregarTransaccionScreen from '../app/agregar-transaccion';
import EditarTransaccionScreen from '../app/editar-transaccion';
import { useFinanceStore } from '../src/store/useFinanceStore';
import { confirmAction, notifyMessage } from '../src/utils/platform';

const mockBack = jest.fn();

jest.mock('@expo/vector-icons', () => {
  const Ionicons = () => null;
  Ionicons.glyphMap = {};
  return { Ionicons };
});
jest.mock('expo-router', () => ({
  useRouter: () => ({ back: mockBack }),
  useLocalSearchParams: () => ({ id: 'a-7' }),
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('../src/utils/platform', () => ({ confirmAction: jest.fn(), notifyMessage: jest.fn() }));

const addTransaccion = jest.fn(async () => undefined);
const updateTransaccion = jest.fn(async () => undefined);
const deleteTransaccion = jest.fn(async () => undefined);
const type = (label: string, value: string) =>
  fireEvent.changeText(screen.getByLabelText(label), value);
const press = (role: 'button' | 'tab', name: string) =>
  fireEvent.press(screen.getByRole(role, { name }));

beforeEach(() => {
  jest.clearAllMocks();
  useFinanceStore.setState({
    ...useFinanceStore.getInitialState(),
    addTransaccion,
    updateTransaccion,
    deleteTransaccion,
    transacciones: [
      {
        id: 'a-7',
        tipo: 'ahorro',
        categoria: 'ahorro',
        descripcion: 'Dólares',
        monto: 1200000,
        montoOriginal: 1000,
        moneda: 'USD',
        origen: 'Sueldo',
        fecha: '2026-12-01',
      },
    ],
  });
});

describe('new movement (S4.1)', () => {
  it('rejects an empty amount without saving', async () => {
    await render(<AgregarTransaccionScreen />);
    await press('button', 'Guardar movimiento');
    expect(notifyMessage).toHaveBeenCalledWith('Monto inválido', expect.any(String));
    expect(addTransaccion).not.toHaveBeenCalled();
  });

  it('saves an expense with the chosen category', async () => {
    await render(<AgregarTransaccionScreen />);
    await type('Monto', '1234,56');
    await type('Descripción', 'Taxi');
    await press('button', 'Transporte');
    await press('button', 'Guardar movimiento');
    expect(addTransaccion).toHaveBeenCalledWith(
      'gasto',
      expect.objectContaining({ categoria_id: 2, descripcion: 'Taxi', monto: 123456, nota: null }),
    );
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('requires a name for the category Otros', async () => {
    await render(<AgregarTransaccionScreen />);
    await type('Monto', '10');
    await press('button', 'Otros');
    await press('button', 'Guardar movimiento');
    expect(notifyMessage).toHaveBeenCalledWith('Categoría requerida', expect.any(String));

    await type('Especificar categoría', 'Mascotas');
    await press('button', 'Guardar movimiento');
    expect(addTransaccion).toHaveBeenCalledWith(
      'gasto',
      expect.objectContaining({ categoria_id: 8, nota: 'Mascotas' }),
    );
  });

  it('saves dollar savings with their origin', async () => {
    await render(<AgregarTransaccionScreen />);
    await press('tab', 'Ahorro');
    await press('tab', 'USD');
    await type('Monto', '100');
    await type('Origen', 'Aguinaldo');
    await press('button', 'Guardar movimiento');
    expect(addTransaccion).toHaveBeenCalledWith(
      'ahorro',
      expect.objectContaining({ monto: 10000, moneda: 'USD', origen: 'Aguinaldo' }),
    );
  });
});

describe('edit movement (S4.1)', () => {
  it('loads the original currency amount and keeps the date', async () => {
    await render(<EditarTransaccionScreen />);
    expect(screen.getByLabelText('Monto').props.value).toBe('10,00');
    await type('Monto', '20,00');
    await press('button', 'Guardar cambios');
    expect(updateTransaccion).toHaveBeenCalledWith('a-7', {
      tipo: 'ahorro',
      data: {
        descripcion: 'Dólares',
        monto: 2000,
        fecha: '2026-12-01',
        moneda: 'USD',
        origen: 'Sueldo',
      },
    });
  });

  it('deletes only after confirmation', async () => {
    await render(<EditarTransaccionScreen />);
    await press('button', 'Eliminar movimiento');
    expect(deleteTransaccion).not.toHaveBeenCalled();
    await act(async () => {
      await jest.mocked(confirmAction).mock.calls[0][3]();
    });
    expect(deleteTransaccion).toHaveBeenCalledWith('a-7');
  });
});
