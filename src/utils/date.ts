export const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export const formatPeriodo = ({ mes, anio }: { mes: number; anio: number }): string =>
  `${MESES[mes - 1] ?? 'Mes'} ${anio}`;

// Reads the text directly: new Date('YYYY-MM-DD') is UTC and shows the previous day in Argentina
export const formatShortDate = (value: string): string => {
  const match = /^\d{4}-(\d{2})-(\d{2})/.exec(value);
  const month = match && MESES[Number(match[1]) - 1];
  return month ? `${Number(match[2])} ${month.slice(0, 3).toLowerCase()}` : value;
};
