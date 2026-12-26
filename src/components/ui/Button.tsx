import React from 'react';
import { ActivityIndicator, Pressable, Text } from 'react-native';
import { useThemeColors } from '../../theme/useThemeColors';

type Variant = 'primary' | 'secondary' | 'danger';

interface Props {
  label: string;
  onPress: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  testID?: string;
  className?: string;
}

const CONTAINER: Record<Variant, string> = {
  primary: 'bg-brand-fill',
  secondary: 'bg-raised border border-line',
  danger: 'bg-brand-subtle',
};

const LABEL: Record<Variant, string> = {
  primary: 'text-on-brand',
  secondary: 'text-ink',
  danger: 'text-brand-text',
};

export const Button: React.FC<Props> = ({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  testID,
  className = '',
}) => {
  const colors = useThemeColors();
  const isBlocked = disabled || loading;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isBlocked, busy: loading }}
      disabled={isBlocked}
      onPress={onPress}
      className={`min-h-14 items-center justify-center rounded-2xl px-6 py-2 active:opacity-80 ${CONTAINER[variant]} ${
        isBlocked ? 'opacity-60' : ''
      } ${className}`}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? colors['on-brand'] : colors.brand} />
      ) : (
        <Text className={`text-center font-semibold text-base ${LABEL[variant]}`}>{label}</Text>
      )}
    </Pressable>
  );
};
