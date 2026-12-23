import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/useThemeColors';
import { Button } from './Button';

interface Props {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

// Shared empty and error state
export const StatusMessage: React.FC<Props> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}) => {
  const colors = useThemeColors();

  return (
    <View className="w-full max-w-sm items-center self-center px-6 py-10">
      <View className="mb-4 h-16 w-16 items-center justify-center rounded-full bg-brand-subtle">
        <Ionicons name={icon} size={28} color={colors.brand} />
      </View>
      <Text className="text-center font-bold text-xl text-ink">{title}</Text>
      <Text className="mt-2 text-center font-normal text-[15px] leading-[22px] text-ink-secondary">
        {description}
      </Text>
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} className="mt-6 w-full" />
      ) : null}
    </View>
  );
};
