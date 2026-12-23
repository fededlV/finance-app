/**
 * Propósito: Botón de filtro horizontal para categorías y períodos.
 * Ubicación: src/components/ui/CategoriaChip.tsx
 */

import React from 'react';
import { Pressable, Text } from 'react-native';

interface Props {
  label: string;
  activo: boolean;
  onPress: () => void;
}

const CategoriaChip: React.FC<Props> = ({ label, activo, onPress }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    aria-selected={activo}
    onPress={onPress}
    hitSlop={4}
    className={`mr-2 h-9 justify-center rounded-full border px-4 active:opacity-80 ${
      activo ? 'border-brand-fill bg-brand-fill' : 'border-line bg-surface'
    }`}
  >
    <Text className={`font-semibold text-xs ${activo ? 'text-on-brand' : 'text-ink-secondary'}`}>
      {label}
    </Text>
  </Pressable>
);

export default CategoriaChip;
