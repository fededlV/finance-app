import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import type { ExpenseHistoryChartProps, ExpensePieChartProps } from './types';

// victory-native draws with Skia, which on Web needs the 8 MB CanvasKit binary
// and crashes the screen without it. These charts only need SVG and Views.

const RADIUS = 25;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function ExpensePieChart({ data }: ExpensePieChartProps) {
  const total = data.reduce((sum, slice) => sum + slice.y, 0);
  const slices = data
    .filter((slice) => slice.y > 0)
    .map((slice, index, visible) => {
      const before = visible.slice(0, index).reduce((sum, previous) => sum + previous.y, 0);
      return {
        ...slice,
        length: (slice.y / total) * CIRCUMFERENCE,
        offset: (before / total) * CIRCUMFERENCE,
      };
    });

  return (
    <View className="items-center">
      <Svg width={260} height={260} viewBox="0 0 100 100">
        {/* A stroke as wide as the diameter fills the circle, so each dash is a slice */}
        {slices.map((slice) => (
          <Circle
            key={slice.x}
            testID="pie-slice"
            cx={50}
            cy={50}
            r={RADIUS}
            fill="none"
            stroke={slice.color}
            strokeWidth={RADIUS * 2}
            strokeDasharray={[slice.length, CIRCUMFERENCE]}
            strokeDashoffset={-slice.offset}
          />
        ))}
      </Svg>
    </View>
  );
}

export function ExpenseHistoryChart({ data, color }: ExpenseHistoryChartProps) {
  const highest = Math.max(...data.map((item) => item.monto), 1);

  return (
    <View className="flex-row justify-around gap-4" style={{ height: 180 }}>
      {data.map((item, index) => (
        <View key={`${item.mes}-${index}`} className="w-20 gap-2">
          <View className="flex-1 justify-end">
            <View
              testID="history-bar"
              className="rounded-t-lg"
              style={{ height: `${(item.monto / highest) * 100}%`, backgroundColor: color }}
            />
          </View>
          <Text className="text-center font-normal text-[13px] text-ink-secondary">{item.mes}</Text>
        </View>
      ))}
    </View>
  );
}
