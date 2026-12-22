import { create } from 'zustand';
import {
  api,
  ApiError,
  NetworkError,
  refreshAccessTokenSingleFlight,
  setUnauthorizedHandler,
} from '../services/api';
import {
  bumpAuthEpoch,
  clearTokens,
  getAccessToken,
  getAuthEpoch,
  getRefreshToken,
  setAccessToken,
  setRefreshToken,
} from '../services/tokenStorage';
import type { LoginInput, RegisterInput, UsuarioPublico } from '../types/auth';
import { useFinanceStore } from './useFinanceStore';
import { useSecurityStore } from './useSecurityStore';

export type AuthStatus = 'hydrating' | 'authenticated' | 'unauthenticated' | 'offline';

interface AuthState {
  status: AuthStatus;
  user: UsuarioPublico | null;
  error: string | null;
  submitting: boolean;

  hydrate: () => Promise<void>;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  handleSessionExpired: () => void;
  clearError: () => void;
}

let hydrateInFlight: Promise<void> | null = null;

const isAuthRejection = (error: unknown): boolean =>
  error instanceof ApiError &&
  (error.status === 400 || error.status === 401 || error.status === 403);

// Runs the lock reset and the status change in the same synchronous turn: an await
// between them would drop the lock overlay while the session is still authenticated.
const resetLockAndApply = (applyStatus: () => void): Promise<void> => {
  const reset = useSecurityStore.getState().resetSessionScoped();
  applyStatus();
  return reset;
};

export const useAuthStore = create<AuthState>((set) => ({
  status: 'hydrating',
  user: null,
  error: null,
  submitting: false,

  clearError: () => set({ error: null }),

  handleSessionExpired: () => {
    useFinanceStore.getState().reset();
    void resetLockAndApply(() =>
      set({
        status: 'unauthenticated',
        user: null,
        error: 'Sesión expirada. Iniciá sesión nuevamente.',
        submitting: false,
      }),
    );
  },

  hydrate: async () => {
    if (hydrateInFlight) {
      return hydrateInFlight;
    }

    hydrateInFlight = (async () => {
      const epochBefore = getAuthEpoch();
      set({ status: 'hydrating', error: null });

      try {
        const storedRefresh = await getRefreshToken();
        if (!storedRefresh) {
          if (getAuthEpoch() === epochBefore) {
            await resetLockAndApply(() =>
              set({ status: 'unauthenticated', user: null, error: null }),
            );
          }
          return;
        }

        await refreshAccessTokenSingleFlight();
        const user = await api.getMe();

        if (getAuthEpoch() !== epochBefore) {
          return;
        }

        set({ status: 'authenticated', user, error: null });
      } catch (err) {
        if (getAuthEpoch() !== epochBefore) {
          return;
        }

        if (isAuthRejection(err)) {
          bumpAuthEpoch();
          await clearTokens();
          useFinanceStore.getState().reset();
          await resetLockAndApply(() =>
            set({ status: 'unauthenticated', user: null, error: null }),
          );
          return;
        }

        const offlineMessage =
          err instanceof NetworkError
            ? err.message
            : err instanceof Error
              ? err.message
              : 'No se pudo verificar tu sesión. Reintentá.';
        set({ status: 'offline', user: null, error: offlineMessage });
      }
    })().finally(() => {
      hydrateInFlight = null;
    });

    return hydrateInFlight;
  },

  login: async (input: LoginInput) => {
    set({ submitting: true, error: null });
    try {
      const session = await api.login(input);
      bumpAuthEpoch();
      useFinanceStore.getState().reset();
      await setRefreshToken(session.refresh_token);
      setAccessToken(session.access_token);
      await resetLockAndApply(() =>
        set({ status: 'authenticated', user: session.usuario, submitting: false, error: null }),
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No se pudo iniciar sesión.';
      set({ submitting: false, error: message });
      throw err;
    }
  },

  register: async (input: RegisterInput) => {
    set({ submitting: true, error: null });
    try {
      const session = await api.register(input);
      bumpAuthEpoch();
      useFinanceStore.getState().reset();
      await setRefreshToken(session.refresh_token);
      setAccessToken(session.access_token);
      await resetLockAndApply(() =>
        set({ status: 'authenticated', user: session.usuario, submitting: false, error: null }),
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No se pudo crear la cuenta.';
      set({ submitting: false, error: message });
      throw err;
    }
  },

  logout: async () => {
    bumpAuthEpoch();
    const storedRefresh = await getRefreshToken();
    await clearTokens();
    useFinanceStore.getState().reset();
    await resetLockAndApply(() =>
      set({ status: 'unauthenticated', user: null, error: null, submitting: false }),
    );

    if (storedRefresh) {
      try {
        await api.logout(storedRefresh);
      } catch {
        // Best-effort remote revoke
      }
    }
  },

  logoutAll: async () => {
    // Capture credentials before the local wipe so the remote revoke can still
    // authenticate (refreshing once if the access token has expired).
    const credentials = {
      accessToken: getAccessToken(),
      refreshToken: await getRefreshToken(),
    };
    bumpAuthEpoch();
    await clearTokens();
    useFinanceStore.getState().reset();
    await resetLockAndApply(() =>
      set({ status: 'unauthenticated', user: null, error: null, submitting: false }),
    );

    if (credentials.accessToken || credentials.refreshToken) {
      try {
        await api.logoutAll(credentials);
      } catch {
        // Best-effort remote revoke-all
      }
    }
  },
}));

setUnauthorizedHandler(() => {
  useAuthStore.getState().handleSessionExpired();
});
