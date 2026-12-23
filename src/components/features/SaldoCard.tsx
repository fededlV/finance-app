/**
 * Propósito: Tarjeta de saldo principal y tarjetas de resumen secundarias.
 */

import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useThemeColors } from '../../theme/useThemeColors';
import type { Moneda } from '../../types/finance';
import { Icon, type IconName } from '../ui/Icon';
import { MoneyText } from '../ui/MoneyText';
import { PajaritoLogo } from '../ui/PajaritoLogo';

type Tone = 'savings' | 'usd';

interface Props {
  titulo: string;
  monto?: number;
  moneda?: Moneda;
  tipo?: 'principal' | 'secundario';
  icon?: IconName;
  tone?: Tone;
  onPress?: () => void;
  /** Control next to the title, principal card only */
  accion?: React.ReactNode;
  children?: React.ReactNode;
}

const CHIP: Record<Tone, string> = { savings: 'bg-savings-subtle', usd: 'bg-usd-subtle' };

const SaldoCard: React.FC<Props> = ({
  titulo,
  monto = 0,
  moneda = 'ARS',
  tipo = 'secundario',
  icon = 'wallet',
  tone = 'savings',
  onPress,
  accion,
  children,
}) => {
  const colors = useThemeColors();

  if (tipo === 'principal') {
    return (
      <View className="overflow-hidden rounded-[28px] bg-brand-fill p-5">
        <View
          className="absolute -right-6 top-3 rotate-12 opacity-[0.12]"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          aria-hidden
        >
          <PajaritoLogo inverse markOnly height={101} />
        </View>
        <View className="flex-row items-center gap-1">
          <Text className="font-medium text-[15px] text-on-brand">{titulo}</Text>
          {accion}
        </View>
        <MoneyText
          cents={monto}
          currency={moneda}
          numberOfLines={1}
          adjustsFontSizeToFit
          className="mb-4 mt-2 font-bold text-[40px] leading-[48px] text-on-brand"
        />
        {children}
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      className="flex-1 gap-1.5 rounded-[20px] border border-line bg-surface p-3.5 active:opacity-80"
    >
      <View className={`h-9 w-9 items-center justify-center rounded-xl ${CHIP[tone]}`}>
        <Icon name={icon} size={18} color={colors[tone]} />
      </View>
      <Text className="font-normal text-[13px] text-ink-secondary">{titulo}</Text>
      <MoneyText
        cents={monto}
        currency={moneda}
        numberOfLines={1}
        className="font-bold text-[17px] text-ink"
      />
    </Pressable>
  );
};

export default SaldoCard;
