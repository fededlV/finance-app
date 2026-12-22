import React from 'react';
import { Text, type TextProps } from 'react-native';
import { useSecurityStore } from '../../store/useSecurityStore';
import type { Moneda } from '../../types/finance';
import { formatMoney, getCurrencySymbol } from '../../utils/currency';

interface Props extends Omit<TextProps, 'children'> {
  cents: number;
  currency?: Moneda;
  negative?: boolean;
  prefix?: string;
  suffix?: string;
}

// Only place that renders a formatted amount, so Privacy Mode cannot miss one.
// prefix and suffix stay visible while masked: never pass amounts through them.
export const MoneyText: React.FC<Props> = ({
  cents,
  currency = 'ARS',
  negative = false,
  prefix = '',
  suffix = '',
  ...textProps
}) => {
  const privacyMode = useSecurityStore((state) => state.privacyMode);

  if (privacyMode) {
    return (
      <Text {...textProps} accessibilityLabel={`${prefix}Monto oculto${suffix}`}>
        {`${prefix}${getCurrencySymbol(currency)} ••••••${suffix}`}
      </Text>
    );
  }

  return (
    <Text {...textProps}>
      {`${prefix}${negative ? '-' : ''}${formatMoney(cents, currency)}${suffix}`}
    </Text>
  );
};
