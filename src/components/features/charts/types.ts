export interface ExpensePieChartProps {
  data: { x: string; y: number; color: string }[];
}

export interface ExpenseHistoryChartProps {
  data: { mes: string; monto: number }[];
  color: string;
}
