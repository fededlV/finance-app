import * as SecureStore from 'expo-secure-store';

export const REFRESH_TOKEN_KEY = 'misfinanzas_refresh_token';

export const readRefreshToken = async (): Promise<string | null> => {
  try {
    return await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  } catch {
    try {
      await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
    } catch {
      // Best-effort cleanup after Keystore/Keychain invalidation
    }
    return null;
  }
};

export const writeRefreshToken = async (token: string): Promise<void> => {
  await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token);
};

export const removeRefreshToken = async (): Promise<void> => {
  try {
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  } catch {
    // Ignore delete failure if key was already removed or Keystore reset
  }
};
