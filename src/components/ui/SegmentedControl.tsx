import React from 'react';
import { Pressable, Text, View } from 'react-native';

interface Option<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  options: ReadonlyArray<Option<T>>;
  value: T;
  onChange: (value: T) => void;
}

export function SegmentedControl<T extends string>({ options, value, onChange }: Props<T>) {
  return (
    <View accessibilityRole="tablist" className="flex-row rounded-2xl bg-raised p-1.5">
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <Pressable
            key={option.value}
            role="tab"
            aria-selected={isActive}
            accessibilityLabel={option.label}
            onPress={() => onChange(option.value)}
            className={`h-11 flex-1 items-center justify-center rounded-xl ${
              isActive ? 'bg-brand-fill' : ''
            }`}
          >
            <Text
              className={`font-semibold text-sm ${isActive ? 'text-on-brand' : 'text-ink-secondary'}`}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
