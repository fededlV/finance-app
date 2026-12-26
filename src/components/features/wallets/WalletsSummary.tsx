import React, { useState } from 'react';
import { Text, View } from 'react-native';
import type { Wallet } from '../../../types/wallets';
import { MESES } from '../../../utils/date';
import { formatTna, summarizeWallets } from '../../../utils/yield';
import { MoneyText } from '../../ui/MoneyText';

export function WalletsSummary({ wallets }: { wallets: Wallet[] }) {
  const { capital, diario, ganadoMes, tnaPromedioBps } = summarizeWallets(wallets);
  const [mes] = useState(() => MESES[new Date().getMonth()].toLowerCase());

  return (
    <View className="gap-3 rounded-3xl border border-line bg-surface p-5">
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <Text className="font-normal text-[13px] text-ink-secondary">Ganado en {mes}</Text>
        <View className="rounded-full bg-income-subtle px-2.5 py-1">
          <Text className="font-semibold text-xs text-income-text">
            {formatTna(tnaPromedioBps)} TNA prom.
          </Text>
        </View>
      </View>
      <MoneyText
        cents={ganadoMes}
        prefix="+"
        numberOfLines={1}
        adjustsFontSizeToFit
        className="font-bold text-[28px] leading-9 text-income-text"
      />
      <View className="flex-row gap-2.5">
        <View className="flex-1 rounded-2xl bg-raised px-3 py-2.5">
          <Text className="font-normal text-[13px] text-ink-secondary">Capital remunerado</Text>
          <MoneyText
            cents={capital}
            numberOfLines={1}
            adjustsFontSizeToFit
            className="font-bold text-[15px] text-ink"
          />
        </View>
        <View className="flex-1 rounded-2xl bg-income-subtle px-3 py-2.5">
          <Text className="font-normal text-[13px] text-income-text">Diario estimado</Text>
          <MoneyText
            cents={diario}
            prefix="+"
            numberOfLines={1}
            adjustsFontSizeToFit
            className="font-bold text-[15px] text-income-text"
          />
        </View>
      </View>
    </View>
  );
}
