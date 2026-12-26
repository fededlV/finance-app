import { Appearance, Platform, type ColorSchemeName } from 'react-native';
import { colorScheme } from 'nativewind';
import * as preferences from '../src/services/preferencesStore';
import { useThemeStore } from '../src/store/useThemeStore';

jest.mock('nativewind', () => ({ colorScheme: { set: jest.fn() } }));
jest.mock('../src/services/preferencesStore', () => ({
  getThemePreference: jest.fn(),
  setThemePreference: jest.fn(async () => undefined),
}));

const getStored = jest.mocked(preferences.getThemePreference);
const setStored = jest.mocked(preferences.setThemePreference);
const applyScheme = jest.mocked(colorScheme.set);
const originalOS = Platform.OS;
let systemScheme: ColorSchemeName;
let emitSystemChange: () => void;
const remove = jest.fn();

const setPlatform = (os: string) =>
  Object.defineProperty(Platform, 'OS', { configurable: true, value: os });

beforeEach(() => {
  systemScheme = 'light';
  setPlatform('android');
  jest.spyOn(Appearance, 'getColorScheme').mockImplementation(() => systemScheme);
  jest.spyOn(Appearance, 'addChangeListener').mockImplementation((listener) => {
    emitSystemChange = () => listener({ colorScheme: systemScheme });
    return { remove } as unknown as ReturnType<typeof Appearance.addChangeListener>;
  });
  getStored.mockResolvedValue('system');
  useThemeStore.setState(useThemeStore.getInitialState(), true);
});

afterEach(() => {
  jest.restoreAllMocks();
  setPlatform(originalOS);
});

describe('useThemeStore (S1.3)', () => {
  it.each(['light', 'dark', 'system'] as const)('hydrates the stored %s option', async (stored) => {
    systemScheme = 'dark';
    getStored.mockResolvedValue(stored);

    await useThemeStore.getState().hydrateTheme();

    expect(useThemeStore.getState()).toMatchObject({
      preference: stored,
      scheme: stored === 'system' ? 'dark' : stored,
    });
    expect(applyScheme).toHaveBeenLastCalledWith(stored);
  });

  it('applies and persists a selection, even when the write fails', async () => {
    setStored.mockRejectedValueOnce(new Error('write failed'));

    await useThemeStore.getState().setPreference('dark');

    expect(setStored).toHaveBeenCalledWith('dark');
    expect(useThemeStore.getState()).toMatchObject({ preference: 'dark', scheme: 'dark' });
  });

  it('keeps a selection made while the stored value is still loading', async () => {
    let finishRead: (value: 'light') => void = () => undefined;
    getStored.mockReturnValue(new Promise((resolve) => (finishRead = resolve)));

    const hydration = useThemeStore.getState().hydrateTheme();
    await useThemeStore.getState().setPreference('dark');
    finishRead('light');
    await hydration;

    expect(useThemeStore.getState().preference).toBe('dark');
  });

  it('follows system changes only while the option is Sistema', async () => {
    const stop = useThemeStore.getState().watchSystemTheme();

    systemScheme = 'dark';
    emitSystemChange();
    expect(useThemeStore.getState().scheme).toBe('dark');

    await useThemeStore.getState().setPreference('light');
    emitSystemChange();
    expect(useThemeStore.getState().scheme).toBe('light');

    stop();
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('passes the resolved scheme on Web, where NativeWind drops the dark class for "system"', async () => {
    setPlatform('web');
    systemScheme = 'dark';
    await useThemeStore.getState().setPreference('system');
    expect(applyScheme).toHaveBeenLastCalledWith('dark');
  });
});
