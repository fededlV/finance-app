import React from 'react';
import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import {
  ExpenseHistoryChart,
  ExpensePieChart,
} from '../src/components/features/charts/AnalysisCharts.web';

jest.mock('victory-native', () => {
  throw new Error('Skia needs CanvasKit, which the Web app does not load');
});

const heightOf = (index: number) =>
  StyleSheet.flatten(screen.getAllByTestId('history-bar')[index].props.style).height;

describe('Web charts (S7.2)', () => {
  it('draws one slice per category without Skia', async () => {
    await render(
      <ExpensePieChart
        data={[
          { x: 'Comida', y: 300, color: '#111111' },
          { x: 'Ocio', y: 100, color: '#222222' },
        ]}
      />,
    );
    expect(screen.getAllByTestId('pie-slice')).toHaveLength(2);
  });

  it('draws nothing when every category is zero', async () => {
    await render(<ExpensePieChart data={[{ x: 'Comida', y: 0, color: '#111111' }]} />);
    expect(screen.queryAllByTestId('pie-slice')).toHaveLength(0);
  });

  it('scales bars to the highest month and never prints amounts', async () => {
    await render(
      <ExpenseHistoryChart
        data={[
          { mes: 'Nov', monto: 987654 },
          { mes: 'Dic', monto: 493827 },
        ]}
        color="#111111"
      />,
    );
    expect([heightOf(0), heightOf(1)]).toEqual(['100%', '50%']);
    expect(screen.getByText('Nov')).toBeTruthy();
    expect(JSON.stringify(screen.toJSON())).not.toMatch(/987654|493827|9\.876/);
  });

  it('keeps bars flat when there are no expenses', async () => {
    await render(<ExpenseHistoryChart data={[{ mes: 'Dic', monto: 0 }]} color="#111111" />);
    expect(heightOf(0)).toBe('0%');
  });
});
