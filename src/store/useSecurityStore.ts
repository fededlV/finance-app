import { Platform, type AppStateStatus } from 'react-native';
import { create } from 'zustand';
import { promptBiometric } from '../services/biometrics';
import {
  getBiometricLockEnabled,
  getPrivacyMode,
  setBiometricLockEnabled,
} from '../services/preferencesStore';

// useAuthStore imports this store; importing it back would create a cycle.

export const LOCK_GRACE_MS = 30_000;

interface SecurityState {
  preferencesHydrated: boolean;
  biometricLockEnabled: boolean;
  isLocked: boolean;
  privacyMode: boolean;
  backgroundedAt: number | null;
  isPrompting: boolean;
  appState: AppStateStatus;

  hydratePreferences: () => Promise<void>;
  unlock: () => Promise<boolean>;
  resetSessionScoped: () => Promise<void>;
  onAppStateChange: (next: AppStateStatus, now: number) => void;
}

const createWriteQueue = () => {
  let tail: Promise<unknown> = Promise.resolve();
  return <T>(task: () => Promise<T>): Promise<T> => {
    const run = tail.then(task);
    tail = run.catch(() => undefined);
    return run;
  };
};

const enqueueLockWrite = createWriteQueue();

// Incremented at every session boundary so late async results can be discarded
let sessionGeneration = 0;
let hydrateInFlight: Promise<void> | null = null;
let unlockInFlight: Promise<boolean> | null = null;

const isWeb = (): boolean => Platform.OS === 'web';

export const useSecurityStore = create<SecurityState>((set, get) => {
  // Resolves true only if the user authenticated and the session did not change
  const promptForSession = async (reason: string, generation: number): Promise<boolean> => {
    set({ isPrompting: true });
    try {
      const success = await promptBiometric(reason);
      return success && generation === sessionGeneration;
    } finally {
      if (generation === sessionGeneration) {
        set({ isPrompting: false });
      }
    }
  };

  const runUnlock = async (): Promise<boolean> => {
    const success = await promptForSession('Desbloqueá Finance', sessionGeneration);
    if (success) {
      set({ isLocked: false });
    }
    return success;
  };

  return {
    preferencesHydrated: false,
    biometricLockEnabled: false,
    isLocked: false,
    privacyMode: false,
    backgroundedAt: null,
    isPrompting: false,
    appState: 'active',

    hydratePreferences: () => {
      hydrateInFlight ??= (async () => {
        const generation = sessionGeneration;
        const [storedLock, privacyMode] = await Promise.all([
          isWeb() ? false : getBiometricLockEnabled(),
          getPrivacyMode(),
        ]);
        const locked = storedLock && generation === sessionGeneration;
        set({
          biometricLockEnabled: locked,
          isLocked: locked,
          privacyMode,
          preferencesHydrated: true,
        });
      })().finally(() => {
        hydrateInFlight = null;
      });
      return hydrateInFlight;
    },

    unlock: () => {
      if (isWeb() || !get().isLocked) {
        return Promise.resolve(true);
      }
      if (!unlockInFlight) {
        const run = runUnlock().finally(() => {
          if (unlockInFlight === run) {
            unlockInFlight = null;
          }
        });
        unlockInFlight = run;
      }
      return unlockInFlight;
    },

    resetSessionScoped: async () => {
      sessionGeneration += 1;
      unlockInFlight = null;
      set({
        biometricLockEnabled: false,
        isLocked: false,
        backgroundedAt: null,
        isPrompting: false,
      });
      await enqueueLockWrite(() => setBiometricLockEnabled(false)).catch(() => undefined);
    },

    onAppStateChange: (next, now) => {
      if (isWeb()) {
        return;
      }
      const { biometricLockEnabled, isLocked, isPrompting, backgroundedAt } = get();

      if (next === 'active') {
        const elapsed = backgroundedAt === null ? 0 : now - backgroundedAt;
        const mustLock = elapsed < 0 || elapsed >= LOCK_GRACE_MS;
        set({ appState: next, backgroundedAt: null, isLocked: isLocked || mustLock });
        return;
      }

      // The Android device-credential screen can background the app while prompting
      const startsGrace =
        next === 'background' &&
        biometricLockEnabled &&
        !isLocked &&
        !isPrompting &&
        backgroundedAt === null;
      set({ appState: next, backgroundedAt: startsGrace ? now : backgroundedAt });
    },
  };
});
