import type { Wallet, WalletsRepository } from '../../types/wallets';

// Sample wallets from the Figma screen "02 Billeteras y Rendimientos"
const SAMPLE_WALLETS: Wallet[] = [
  {
    id: 'demo-1',
    nombre: 'Mercado Pago',
    detalle: 'Cuenta remunerada · FCI',
    saldo: 45000000,
    tna_bps: 3250,
    tope: null,
    ganado_mes: 1142000,
  },
  {
    id: 'demo-2',
    nombre: 'Naranja X',
    detalle: 'Cuenta remunerada',
    saldo: 35000000,
    tna_bps: 3800,
    tope: 60000000,
    ganado_mes: 985020,
  },
  {
    id: 'demo-3',
    nombre: 'Ualá',
    detalle: 'Cuenta remunerada',
    saldo: 25000000,
    tna_bps: 3500,
    tope: 50000000,
    ganado_mes: 598000,
  },
  {
    id: 'demo-4',
    nombre: 'Personal Pay',
    detalle: 'FCI Nivel 3',
    saldo: 10000000,
    tna_bps: 3320,
    tope: null,
    ganado_mes: 120000,
  },
];

/** Keeps wallets in memory only: a new instance starts again from the samples. */
export const createMockWalletsRepository = (): WalletsRepository => {
  const wallets = [...SAMPLE_WALLETS];

  return {
    isDemo: true,
    list: async () => [...wallets],
    create: async (input) => {
      const wallet: Wallet = {
        ...input,
        id: `demo-${wallets.length + 1}`,
        detalle: 'Cuenta remunerada',
        ganado_mes: 0,
      };
      wallets.push(wallet);
      return wallet;
    },
  };
};
