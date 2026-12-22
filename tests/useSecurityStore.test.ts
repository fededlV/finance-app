import { Platform } from 'react-native';
import { promptBiometric } from '../src/services/biometrics';
import * as preferences from '../src/services/preferencesStore';
import { LOCK_GRACE_MS, useSecurityStore } from '../src/store/useSecurityStore';

jest.mock('../src/services/biometrics', () => ({ promptBiometric: jest.fn() }));
jest.mock('../src/services/preferencesStore', () => ({
  getBiometricLockEnabled: jest.fn(),
  setBiometricLockEnabled: jest.fn(),
  getPrivacyMode: jest.fn(),
  setPrivacyMode: jest.fn(),
}));

const prompt = jest.mocked(promptBiometric);
const getLock = jest.mocked(preferences.getBiometricLockEnabled);
const setLock = jest.mocked(preferences.setBiometricLockEnabled);
const getPrivacy = jest.mocked(preferences.getPrivacyMode);
const setPrivacy = jest.mocked(preferences.setPrivacyMode);

const initialState = useSecurityStore.getInitialState();
const originalOS = Platform.OS;
const store = () => useSecurityStore.getState();
const flush = () => new Promise<void>((resolve) => setImmediate(resolve));

const deferred = <T>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
};

let stored: { lock: boolean; privacy: boolean };

beforeEach(async () => {
  stored = { lock: false, privacy: false };
  prompt.mockReset().mockResolvedValue(true);
  getLock.mockReset().mockImplementation(async () => stored.lock);
  getPrivacy.mockReset().mockImplementation(async () => stored.privacy);
  setLock.mockReset().mockImplementation(async (v) => {
    stored.lock = v;
  });
  setPrivacy.mockReset().mockImplementation(async (v) => {
    stored.privacy = v;
  });
  await store().resetSessionScoped();
  useSecurityStore.setState(initialState, true);
  jest.clearAllMocks();
});

afterEach(() => {
  Platform.OS = originalOS;
});

describe('hydratePreferences', () => {
  it.each([true, false])('applies lock=%s in one update', async (lock) => {
    stored = { lock, privacy: true };
    const updates = jest.fn();
    const unsubscribe = useSecurityStore.subscribe(updates);
    await Promise.all([store().hydratePreferences(), store().hydratePreferences()]);
    unsubscribe();

    expect(updates).toHaveBeenCalledTimes(1);
    expect(getLock).toHaveBeenCalledTimes(1);
    expect(store()).toMatchObject({
      preferencesHydrated: true,
      biometricLockEnabled: lock,
      isLocked: lock,
      privacyMode: true,
    });
  });

  it('drops the lock when the session is reset while reading (S7)', async () => {
    const read = deferred<boolean>();
    getLock.mockReturnValueOnce(read.promise);
    stored.privacy = true;
    const hydration = store().hydratePreferences();
    await store().resetSessionScoped();
    read.resolve(true);
    await hydration;
    expect(store()).toMatchObject({
      preferencesHydrated: true,
      biometricLockEnabled: false,
      isLocked: false,
      privacyMode: true,
    });
  });
});

describe('enable and disable (S3)', () => {
  it.each([
    { name: 'prompt rejected', ok: false, writeFails: false, result: 'denied' },
    { name: 'write failure', ok: true, writeFails: true, result: 'error' },
    { name: 'success', ok: true, writeFails: false, result: 'enabled' },
  ])('$name returns $result', async ({ ok, writeFails, result }) => {
    prompt.mockResolvedValueOnce(ok);
    if (writeFails) setLock.mockRejectedValueOnce(new Error('write failed'));
    await expect(store().enableBiometricLock()).resolves.toBe(result);

    const enabled = result === 'enabled';
    expect(store()).toMatchObject({
      biometricLockEnabled: enabled,
      isLocked: false,
      isPrompting: false,
    });
    expect(stored.lock).toBe(enabled);
    if (!ok) expect(setLock).not.toHaveBeenCalled();
  });

  it('prompts once for concurrent calls', async () => {
    await Promise.all([store().enableBiometricLock(), store().enableBiometricLock()]);
    expect(prompt).toHaveBeenCalledTimes(1);
  });

  it.each(['prompt', 'write'])('stays off when reset during the %s (S7)', async (stage) => {
    const pending = deferred<void>();
    if (stage === 'prompt') {
      prompt.mockReturnValueOnce(pending.promise.then(() => true));
    } else {
      setLock.mockImplementationOnce(async (v) => {
        await pending.promise;
        stored.lock = v;
      });
    }
    const enabling = store().enableBiometricLock();
    await flush();
    const reset = store().resetSessionScoped();
    pending.resolve();

    await expect(enabling).resolves.toBe('denied');
    await reset;
    expect(store().biometricLockEnabled).toBe(false);
    expect(stored.lock).toBe(false);
  });

  it('disables, and stays enabled when the delete fails', async () => {
    await store().enableBiometricLock();
    setLock.mockRejectedValueOnce(new Error('delete failed'));
    await expect(store().disableBiometricLock()).resolves.toBe('error');
    expect(store().biometricLockEnabled).toBe(true);

    await expect(store().disableBiometricLock()).resolves.toBe('disabled');
    expect(store().biometricLockEnabled).toBe(false);
    expect(stored.lock).toBe(false);
  });
});

describe('unlock (S5)', () => {
  beforeEach(() => useSecurityStore.setState({ biometricLockEnabled: true, isLocked: true }));

  it('shares one prompt between concurrent calls', async () => {
    await expect(Promise.all([store().unlock(), store().unlock()])).resolves.toEqual([true, true]);
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(store().isLocked).toBe(false);
  });

  it('stays locked after a failure and can retry', async () => {
    prompt.mockResolvedValueOnce(false);
    const attempt = store().unlock();
    expect(store().isPrompting).toBe(true);
    await expect(attempt).resolves.toBe(false);
    expect(store()).toMatchObject({ isLocked: true, isPrompting: false });

    await expect(store().unlock()).resolves.toBe(true);
    expect(prompt).toHaveBeenCalledTimes(2);
  });

  it('does not unlock a later session with a stale prompt', async () => {
    const stale = deferred<boolean>();
    prompt.mockReturnValueOnce(stale.promise);
    const attempt = store().unlock();
    await store().resetSessionScoped();
    useSecurityStore.setState({ biometricLockEnabled: true, isLocked: true, isPrompting: true });
    stale.resolve(true);
    await expect(attempt).resolves.toBe(false);
    expect(store()).toMatchObject({ isLocked: true, isPrompting: true });
  });
});

describe('background grace (S6)', () => {
  const T = 1_000_000;
  type Step = ['active' | 'background' | 'inactive', number];

  it.each<{ name: string; steps: Step[]; locked: boolean }>([
    {
      name: 'under the grace period',
      steps: [
        ['background', 0],
        ['active', 29_999],
      ],
      locked: false,
    },
    {
      name: 'at the grace period',
      steps: [
        ['background', 0],
        ['active', LOCK_GRACE_MS],
      ],
      locked: true,
    },
    {
      name: 'inactive after an earlier return',
      steps: [
        ['background', 0],
        ['active', 10_000],
        ['inactive', 20_000],
        ['active', 60_000],
      ],
      locked: false,
    },
    {
      name: 'repeated background events',
      steps: [
        ['background', 0],
        ['background', 20_000],
        ['active', 30_000],
      ],
      locked: true,
    },
    {
      name: 'clock moved backwards',
      steps: [
        ['background', 0],
        ['active', -1],
      ],
      locked: true,
    },
  ])('$name -> locked=$locked', ({ steps, locked }) => {
    useSecurityStore.setState({ biometricLockEnabled: true });
    steps.forEach(([next, offset]) => store().onAppStateChange(next, T + offset));
    expect(store()).toMatchObject({ isLocked: locked, backgroundedAt: null, appState: 'active' });
  });

  it.each([
    { name: 'lock disabled', state: { biometricLockEnabled: false } },
    { name: 'prompt open', state: { biometricLockEnabled: true, isPrompting: true } },
  ])('never locks with $name', ({ state }) => {
    useSecurityStore.setState(state);
    store().onAppStateChange('background', T);
    expect(store().appState).toBe('background');
    store().onAppStateChange('active', T + 60_000);
    expect(store().isLocked).toBe(false);
  });

  it('does not lock on return when a pending disable finished in background', async () => {
    const write = deferred<void>();
    setLock.mockReturnValueOnce(write.promise);
    useSecurityStore.setState({ biometricLockEnabled: true });
    const disabling = store().disableBiometricLock();
    store().onAppStateChange('background', T);
    write.resolve();
    expect(await disabling).toBe('disabled');
    store().onAppStateChange('active', T + LOCK_GRACE_MS);
    expect(store()).toMatchObject({ isLocked: false, backgroundedAt: null });
  });
});

describe('resetSessionScoped (S7)', () => {
  it('clears state synchronously, keeps privacy mode, and survives a failed delete', async () => {
    useSecurityStore.setState({
      preferencesHydrated: true,
      biometricLockEnabled: true,
      isLocked: true,
      privacyMode: true,
      backgroundedAt: 1,
      isPrompting: true,
    });
    setLock.mockRejectedValueOnce(new Error('delete failed'));
    const reset = store().resetSessionScoped();
    expect(store()).toMatchObject({
      preferencesHydrated: true,
      biometricLockEnabled: false,
      isLocked: false,
      privacyMode: true,
      backgroundedAt: null,
      isPrompting: false,
    });
    await expect(reset).resolves.toBeUndefined();
    expect(setLock).toHaveBeenCalledWith(false);
  });
});

describe('togglePrivacyMode', () => {
  it('stores the last value when toggled quickly', async () => {
    const slow = deferred<void>();
    setPrivacy.mockImplementationOnce(async (v) => {
      await slow.promise;
      stored.privacy = v;
    });
    store().togglePrivacyMode();
    expect(store().privacyMode).toBe(true);
    store().togglePrivacyMode();
    slow.resolve();
    await flush();
    expect(store().privacyMode).toBe(false);
    expect(stored.privacy).toBe(false);
  });

  it('keeps the in-memory value when persisting fails', async () => {
    setPrivacy.mockRejectedValueOnce(new Error('write failed'));
    store().togglePrivacyMode();
    await flush();
    expect(store().privacyMode).toBe(true);
  });
});

describe('Web guard (S8)', () => {
  it('never enables or locks, even when storage says so', async () => {
    Platform.OS = 'web';
    stored = { lock: true, privacy: true };
    await store().hydratePreferences();
    await expect(store().enableBiometricLock()).resolves.toBe('denied');
    store().onAppStateChange('background', 0);
    store().onAppStateChange('active', 60_000);
    expect(store()).toMatchObject({
      biometricLockEnabled: false,
      isLocked: false,
      privacyMode: true,
    });
    expect(prompt).not.toHaveBeenCalled();
  });
});
