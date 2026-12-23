/**
 * Propósito: Componente que compara el rendimiento financiero entre el mes actual y el anterior.
 * Ubicación: src/components/features/ComparacionMensualCard.tsx
 */

import React from 'react';
import { View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/useThemeColors';
import { MoneyText } from '../ui/MoneyText';

interface Props {
  actual?: number;
  /** Undefined when the API has no previous month to compare with */
  anterior?: number;
  titulo: string;
  tipo: 'gasto' | 'ahorro';
}

const ComparacionMensualCard: React.FC<Props> = ({ actual = 0, anterior, titulo, tipo }) => {
  const colors = useThemeColors();
  const diferencia = actual - (anterior ?? 0);
  const porcentaje = anterior ? (Math.abs(diferencia) / anterior) * 100 : 0;
  const esExito = tipo === 'gasto' ? diferencia < 0 : diferencia > 0;

  return (
    <View className="flex-1 rounded-[20px] border border-line bg-surface p-4">
      <Text className="mb-2 font-normal text-[13px] text-ink-secondary">{titulo}</Text>
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-1">
          <MoneyText cents={actual} className="font-bold text-xl text-ink" />
          {anterior === undefined ? (
            <Text className="mt-1 font-normal text-[13px] text-ink-tertiary">
              Sin datos del mes anterior
            </Text>
          ) : (
            <MoneyText
              cents={anterior}
              prefix="vs "
              suffix=" mes ant."
              className="mt-1 font-normal text-[13px] text-ink-tertiary"
            />
          )}
        </View>
        {anterior === undefined ? null : (
          <View
            className={`flex-row items-center gap-1.5 rounded-xl px-3 py-1.5 ${
              esExito ? 'bg-income-subtle' : 'bg-expense-subtle'
            }`}
          >
            <Ionicons
              name={diferencia > 0 ? 'arrow-up' : 'arrow-down'}
              size={14}
              color={colors[esExito ? 'income-text' : 'expense-text']}
            />
            <Text
              className={`font-bold text-sm ${esExito ? 'text-income-text' : 'text-expense-text'}`}
            >
              {porcentaje.toFixed(1)}%
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

export default ComparacionMensualCard;
