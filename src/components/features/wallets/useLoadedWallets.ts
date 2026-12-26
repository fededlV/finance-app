import { useEffect } from 'react';
import { useWalletsStore } from '../../../store/useWalletsStore';

export const useLoadedWallets = () => {
  const status = useWalletsStore((state) => state.status);
  const wallets = useWalletsStore((state) => state.wallets);
  const load = useWalletsStore((state) => state.load);

  useEffect(() => {
    if (status === 'idle') {
      void load();
    }
  }, [status, load]);

  return { status, wallets, load };
};
