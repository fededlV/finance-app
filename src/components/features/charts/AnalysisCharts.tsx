import React from 'react';
import { View } from 'react-native';
import { Bar, CartesianChart, Pie, PolarChart } from 'victory-native';
import type { ExpenseHistoryChartProps, ExpensePieChartProps } from './types';

export function ExpensePieChart({ data }: ExpensePieChartProps) {
  return (
    <View style={{ height: 260, width: '100%' }}>
      <PolarChart data={data} labelKey="x" valueKey="y" colorKey="color">
        <Pie.Chart />
      </PolarChart>
    </View>
  );
}

export function ExpenseHistoryChart({ data, color }: ExpenseHistoryChartProps) {
  return (
    <View style={{ height: 180, width: '100%' }}>
      <CartesianChart
        data={data}
        xKey="mes"
        yKeys={['monto']}
        domainPadding={{ left: 50, right: 50, top: 30 }}
      >
        {({ points, chartBounds }) => (
          <Bar
            points={points.monto}
            chartBounds={chartBounds}
            color={color}
            roundedCorners={{ topLeft: 8, topRight: 8 }}
          />
        )}
      </CartesianChart>
    </View>
  );
}
