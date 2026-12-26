import React from 'react';
import { Text, TextInput, View, type TextInputProps } from 'react-native';
import { useThemeColors } from '../../theme/useThemeColors';
import { Icon, type IconName } from './Icon';

interface Props extends TextInputProps {
  label: string;
  icon?: IconName;
  error?: string | null;
}

export const TextField: React.FC<Props> = ({ label, icon, error, ...inputProps }) => {
  const colors = useThemeColors();

  return (
    <View className="gap-2">
      <Text className="font-semibold text-xs text-ink-secondary">{label}</Text>
      <View
        className={`h-14 flex-row items-center gap-3 rounded-2xl border bg-raised px-4 ${
          error ? 'border-brand' : 'border-line'
        }`}
      >
        {icon ? <Icon name={icon} size={20} color={colors['ink-tertiary']} /> : null}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors['ink-tertiary']}
          className="h-full flex-1 font-normal text-[15px] text-ink"
          {...inputProps}
        />
      </View>
      {error ? (
        <Text accessibilityRole="alert" className="font-medium text-[13px] text-brand-text">
          {error}
        </Text>
      ) : null}
    </View>
  );
};
