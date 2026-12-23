import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import * as SecureStore from 'expo-secure-store';
import { createWalletsRepository } from '../src/services/wallets';
import { useAuthStore } from '../src/store/useAuthStore';
import { useWalletsStore } from '../src/store/useWalletsStore';
import type { CrearWalletInput } from '../src/types/wallets';
import { estimateYield, summarizeWallets } from '../src/utils/yield';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

const input: CrearWalletInput = { nombre: 'Cocos', saldo: 5000000, tna_bps: 3000, tope: null };
const user = (id: number) => ({ id, email: 'a@b.co', nombre: 'Ana', creado_en: '2026-12-22' });
const names = () => useWalletsStore.getState().wallets.map((wallet) => wallet.nombre);

beforeEach(() => {
  jest.clearAllMocks();
  useAuthStore.setState({ user: user(1), status: 'authenticated' });
  useWalletsStore.getState().reset();
});

describe('estimateYield (S5.2)', () => {
  it('computes daily, 30-day, and yearly yield in cents', () => {
    expect(estimateYield({ saldo: 35000000, tna_bps: 3800, tope: null })).toEqual({
      base: 35000000,
      diario: 36438,
      mensual: 1093151,
      anual: 13300000,
    });
  });

  it('only pays yield up to the cap', () => {
    const capped = estimateYield({ saldo: 35000000, tna_bps: 3800, tope: 10000000 });
    expect(capped).toMatchObject({ base: 10000000, anual: 3800000 });
    expect(estimateYield({ saldo: 100, tna_bps: 3800, tope: 10000000 }).base).toBe(100);
  });
});

describe('summarizeWallets (S5.3)', () => {
  it('matches the four sample wallets', async () => {
    const wallets = await createWalletsRepository().list();
    expect(wallets).toHaveLength(4);
    expect(summarizeWallets(wallets)).toEqual({
      capital: 115000000,
      diario: 109575,
      ganadoMes: 2845020,
      tnaPromedioBps: 3478,
    });
  });

  it('returns zeros without wallets or balances', () => {
    const zeros = { capital: 0, diario: 0, ganadoMes: 0, tnaPromedioBps: 0 };
    expect(summarizeWallets([])).toEqual(zeros);
    expect(summarizeWallets([{ ...input, id: 'x', detalle: '', saldo: 0, ganado_mes: 0 }])).toEqual(
      zeros,
    );
  });
});

describe('useWalletsStore (S5.4, S6.2)', () => {
  it('creates one wallet when called twice at once', async () => {
    const { load, create } = useWalletsStore.getState();
    await load();
    await Promise.all([create(input), create(input)]);
    expect(names().filter((nombre) => nombre === 'Cocos')).toHaveLength(1);
  });

  it.each([
    ['the session ends', null],
    ['the user changes', user(2)],
  ])('forgets created wallets when %s', async (_name, nextUser) => {
    await useWalletsStore.getState().load();
    await useWalletsStore.getState().create(input);
    expect(names()).toContain('Cocos');

    useAuthStore.setState({ user: nextUser });
    expect(useWalletsStore.getState()).toMatchObject({ wallets: [], status: 'idle' });
    await useWalletsStore.getState().load();
    expect(names()).toHaveLength(4);
    expect(names()).not.toContain('Cocos');
  });

  it('drops a result that arrives after the session ended', async () => {
    const loading = useWalletsStore.getState().load();
    useAuthStore.setState({ user: null });
    await loading;
    expect(useWalletsStore.getState()).toMatchObject({ wallets: [], status: 'idle' });
  });

  it('never writes to storage or the network', async () => {
    const fetchSpy = jest.spyOn(globalThis, 'fetch');
    await useWalletsStore.getState().load();
    await useWalletsStore.getState().create(input);
    expect(SecureStore.setItemAsync).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});

describe('adapter boundary (S5.1)', () => {
  const root = join(__dirname, '..');
  const sources = ['app', 'src'].flatMap((dir) =>
    readdirSync(join(root, dir), { recursive: true, encoding: 'utf8' })
      .filter((file) => /\.tsx?$/.test(file))
      .map((file) => join(dir, file)),
  );

  it('lets only the factory import the mock', () => {
    const importers = sources.filter((file) =>
      /from '[^']*mockWalletsRepository'/.test(readFileSync(join(root, file), 'utf8')),
    );
    expect(importers).toEqual([join('src', 'services', 'wallets', 'index.ts')]);
  });
});
