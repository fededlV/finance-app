import type { Wallet } from '../types/wallets';

const BPS_FACTOR = 10000;
const DAYS_PER_YEAR = 365;
const DAYS_PER_MONTH = 30;

type YieldInput = Pick<Wallet, 'saldo' | 'tna_bps' | 'tope'>;

const remuneratedBase = ({ saldo, tope }: YieldInput): number =>
  tope === null ? saldo : Math.min(saldo, tope);

// Rounding happens only at the end of each figure, so errors do not add up
const rawYearlyYield = (wallet: YieldInput): number =>
  (remuneratedBase(wallet) * wallet.tna_bps) / BPS_FACTOR;

export const estimateYield = (wallet: YieldInput) => {
  const yearly = rawYearlyYield(wallet);
  return {
    base: remuneratedBase(wallet),
    diario: Math.round(yearly / DAYS_PER_YEAR),
    mensual: Math.round((yearly * DAYS_PER_MONTH) / DAYS_PER_YEAR),
    anual: Math.round(yearly),
  };
};

export const summarizeWallets = (wallets: Wallet[]) => {
  const capital = wallets.reduce((sum, wallet) => sum + remuneratedBase(wallet), 0);
  const yearly = wallets.reduce((sum, wallet) => sum + rawYearlyYield(wallet), 0);
  return {
    capital,
    diario: Math.round(yearly / DAYS_PER_YEAR),
    ganadoMes: wallets.reduce((sum, wallet) => sum + wallet.ganado_mes, 0),
    tnaPromedioBps: capital > 0 ? Math.round((yearly * BPS_FACTOR) / capital) : 0,
  };
};

/** 3478 -> "34,78%" and 3800 -> "38%" */
export const formatTna = (bps: number): string => `${String(bps / 100).replace('.', ',')}%`;
