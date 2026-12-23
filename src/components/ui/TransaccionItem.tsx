/**
 * Propósito: Renderizar una fila de transacción individual.
 */

import React from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Transaccion } from '../../types';
import { getCategoriaDisplay, isOtrosCategory, useFinanceStore } from '../../store/useFinanceStore';
import { useThemeColors } from '../../theme/useThemeColors';
import { formatShortDate } from '../../utils/date';
import { MoneyText } from './MoneyText';

const TONES = {
  ingreso: { chip: 'bg-income-subtle', icon: 'income', amount: 'text-income-text' },
  gasto: { chip: 'bg-expense-subtle', icon: 'expense', amount: 'text-ink' },
  ahorro: { chip: 'bg-savings-subtle', icon: 'savings', amount: 'text-savings-text' },
} as const;

interface Props {
  transaccion: Transaccion;
}

const resolveIoniconName = (name: string): keyof typeof Ionicons.glyphMap => {
  return name in Ionicons.glyphMap
    ? (name as keyof typeof Ionicons.glyphMap)
    : 'ellipsis-horizontal';
};

const TransaccionItem: React.FC<Props> = ({ transaccion }) => {
  const colors = useThemeColors();
  const categorias = useFinanceStore((state) => state.categorias);
  const categoria = getCategoriaDisplay(transaccion.categoria, categorias);
  const customCategoryLabel =
    transaccion.tipo === 'gasto' && isOtrosCategory(transaccion.categoria) && transaccion.nota
      ? transaccion.nota
      : null;

  const { chip, icon, amount } = TONES[transaccion.tipo];

  return (
    <View className="flex-row items-center gap-3 px-1 py-3">
      <View className={`h-11 w-11 items-center justify-center rounded-[14px] ${chip}`}>
        <Ionicons name={resolveIoniconName(categoria.icono)} size={20} color={colors[icon]} />
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="font-medium text-[15px] text-ink" numberOfLines={1}>
          {transaccion.descripcion}
        </Text>
        <Text className="font-normal text-[13px] text-ink-secondary" numberOfLines={1}>
          {`${customCategoryLabel ?? categoria.nombre} · ${formatShortDate(transaccion.fecha)}`}
        </Text>
      </View>
      <MoneyText
        cents={transaccion.monto}
        negative={transaccion.tipo === 'gasto'}
        className={`font-bold text-[17px] ${amount}`}
      />
    </View>
  );
};

export default TransaccionItem;
