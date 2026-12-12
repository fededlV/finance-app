import * as SecureStore from 'expo-secure-store';
import { REFRESH_TOKEN_KEY } from '../src/services/refreshStore';
import {
  bumpAuthEpoch,
  clearTokens,
  getAccessToken,
  getAuthEpoch,
  getRefreshToken,
  setAccessToken,
  setRefreshToken,
} from '../src/services/tokenStorage';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

const mockSecureStore = SecureStore as jest.Mocked<typeof SecureStore>;

describe('tokenStorage (Native / expo-secure-store — S2)', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await clearTokens();
    jest.clearAllMocks();
  });

  it('keeps access_token strictly in memory and persists refresh_token via SecureStore', async () => {
    mockSecureStore.getItemAsync.mockResolvedValue('rt-native-1');

    setAccessToken('jwt-mem-only');
    expect(getAccessToken()).toBe('jwt-mem-only');
    expect(mockSecureStore.setItemAsync).not.toHaveBeenCalled();

    await setRefreshToken('rt-native-1');
    expect(mockSecureStore.setItemAsync).toHaveBeenCalledWith(REFRESH_TOKEN_KEY, 'rt-native-1');

    await expect(getRefreshToken()).resolves.toBe('rt-native-1');
    expect(mockSecureStore.getItemAsync).toHaveBeenCalledWith(REFRESH_TOKEN_KEY);

    await clearTokens();
    expect(getAccessToken()).toBeNull();
    expect(mockSecureStore.deleteItemAsync).toHaveBeenCalledWith(REFRESH_TOKEN_KEY);
  });

  it('recovers from Keystore getItemAsync rejection by returning null and attempting delete', async () => {
    mockSecureStore.getItemAsync.mockRejectedValueOnce(new Error('Keystore invalidated'));
    mockSecureStore.deleteItemAsync.mockResolvedValueOnce();

    await expect(getRefreshToken()).resolves.toBeNull();
    expect(mockSecureStore.deleteItemAsync).toHaveBeenCalledWith(REFRESH_TOKEN_KEY);
  });

  it('increments monotonic authEpoch via bumpAuthEpoch()', () => {
    const initial = getAuthEpoch();
    expect(bumpAuthEpoch()).toBe(initial + 1);
    expect(getAuthEpoch()).toBe(initial + 1);
  });
});
