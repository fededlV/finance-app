import React from 'react';
import { Text, View } from 'react-native';
import type { Wallet } from '../../../types/wallets';
import { estimateYield, formatTna } from '../../../utils/yield';
import { MoneyText } from '../../ui/MoneyText';

const TONES = [
  { chip: 'bg-usd-subtle', text: 'text-usd-text' },
  { chip: 'bg-expense-subtle', text: 'text-expense-text' },
  { chip: 'bg-brand-subtle', text: 'text-brand-text' },
  { chip: 'bg-savings-subtle', text: 'text-savings-text' },
];

const getInitials = (nombre: string): string => {
  const [first = '', second] = nombre.trim().split(/\s+/);
  return (second ? first.charAt(0) + second.charAt(0) : first.slice(0, 2)).toUpperCase();
};

interface Props {
  wallet: Wallet;
  index: number;
}

export function WalletCard({ wallet, index }: Props) {
  const tone = TONES[index % TONES.length];

  return (
    <View testID="wallet-card" className="gap-3 rounded-[20px] border border-line bg-surface p-4">
      <View className="flex-row items-center gap-3">
        <View className={`h-10 w-10 items-center justify-center rounded-xl ${tone.chip}`}>
          <Text className={`font-semibold text-[13px] ${tone.text}`}>
            {getInitials(wallet.nombre)}
          </Text>
        </View>
        <View className="flex-1">
          <Text numberOfLines={1} className="font-medium text-[15px] text-ink">
            {wallet.nombre}
          </Text>
          <Text numberOfLines={1} className="font-normal text-[13px] text-ink-secondary">
            {wallet.detalle}
          </Text>
          {wallet.tope === null ? null : (
            <MoneyText
              cents={wallet.tope}
              prefix="Tope "
              className="font-normal text-[13px] text-ink-secondary"
            />
          )}
        </View>
        <View className="rounded-full bg-income-subtle px-2.5 py-1">
          <Text className="font-semibold text-xs text-income-text">
            {formatTna(wallet.tna_bps)} TNA
          </Text>
        </View>
      </View>
      <View className="flex-row flex-wrap items-end justify-between gap-x-3 gap-y-1">
        <MoneyText cents={wallet.saldo} className="font-bold text-xl text-ink" />
        <View className="flex-row flex-wrap gap-x-3">
          <MoneyText
            cents={estimateYield(wallet).diario}
            prefix="+"
            suffix="/día"
            className="font-medium text-[13px] text-income-text"
          />
          <MoneyText
            cents={wallet.ganado_mes}
            prefix="+"
            suffix=" este mes"
            className="font-medium text-[13px] text-income-text"
          />
        </View>
      </View>
    </View>
  );
}
