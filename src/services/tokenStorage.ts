import { readRefreshToken, removeRefreshToken, writeRefreshToken } from './refreshStore';

let inMemoryAccessToken: string | null = null;
let authEpoch = 0;

export const getAccessToken = (): string | null => inMemoryAccessToken;

export const setAccessToken = (token: string | null): void => {
  inMemoryAccessToken = token;
};

export const getRefreshToken = (): Promise<string | null> => readRefreshToken();

export const setRefreshToken = (token: string): Promise<void> => writeRefreshToken(token);

export const clearTokens = async (): Promise<void> => {
  inMemoryAccessToken = null;
  await removeRefreshToken();
};

export const getAuthEpoch = (): number => authEpoch;

export const bumpAuthEpoch = (): number => {
  authEpoch += 1;
  return authEpoch;
};
