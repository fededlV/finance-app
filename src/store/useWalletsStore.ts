import { create } from 'zustand';
import { createWalletsRepository } from '../services/wallets';
import type { CrearWalletInput, Wallet } from '../types/wallets';
import { useAuthStore } from './useAuthStore';

interface WalletsState {
  wallets: Wallet[];
  status: 'idle' | 'loading' | 'ready' | 'error';
  isDemo: boolean;
  load: () => Promise<void>;
  create: (input: CrearWalletInput) => Promise<void>;
  reset: () => void;
}

export const useWalletsStore = create<WalletsState>((set, get) => {
  // Replaced on every reset, so a late result from an old session is recognised and dropped
  let repository = createWalletsRepository();
  let createInFlight: Promise<void> | null = null;

  return {
    wallets: [],
    status: 'idle',
    isDemo: repository.isDemo,

    load: async () => {
      const source = repository;
      set({ status: 'loading' });
      try {
        const wallets = await source.list();
        if (source === repository) {
          set({ wallets, status: 'ready' });
        }
      } catch {
        if (source === repository) {
          set({ status: 'error' });
        }
      }
    },

    create: (input) => {
      if (!createInFlight) {
        const source = repository;
        const run = source
          .create(input)
          .then((wallet) => {
            if (source === repository) {
              set({ wallets: [...get().wallets, wallet] });
            }
          })
          .finally(() => {
            if (createInFlight === run) {
              createInFlight = null;
            }
          });
        createInFlight = run;
      }
      return createInFlight;
    },

    reset: () => {
      repository = createWalletsRepository();
      createInFlight = null;
      set({ wallets: [], status: 'idle', isDemo: repository.isDemo });
    },
  };
});

useAuthStore.subscribe((state, previous) => {
  if (state.user?.id !== previous.user?.id) {
    useWalletsStore.getState().reset();
  }
});
