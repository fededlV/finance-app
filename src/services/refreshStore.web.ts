export const REFRESH_TOKEN_KEY = 'misfinanzas_refresh_token';

let memoryFallbackToken: string | null = null;

export const readRefreshToken = async (): Promise<string | null> => {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage.getItem(REFRESH_TOKEN_KEY);
    }
  } catch {
    // Fall back to in-memory storage when sessionStorage is blocked
  }
  return memoryFallbackToken;
};

export const writeRefreshToken = async (token: string): Promise<void> => {
  memoryFallbackToken = token;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(REFRESH_TOKEN_KEY, token);
    }
  } catch {
    // Keep in-memory fallback only
  }
};

export const removeRefreshToken = async (): Promise<void> => {
  memoryFallbackToken = null;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(REFRESH_TOKEN_KEY);
    }
  } catch {
    // Ignore storage removal errors
  }
};
