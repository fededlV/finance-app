import { Appearance, Platform } from 'react-native';
import { colorScheme } from 'nativewind';
import { create } from 'zustand';
import { getThemePreference, setThemePreference } from '../services/preferencesStore';
import type { ThemePreference } from '../types/theme';

type Scheme = 'light' | 'dark';

interface ThemeState {
  preference: ThemePreference;
  scheme: Scheme;
  hydrateTheme: () => Promise<void>;
  setPreference: (preference: ThemePreference) => Promise<void>;
  watchSystemTheme: () => () => void;
}

const systemScheme = (): Scheme => (Appearance.getColorScheme() === 'dark' ? 'dark' : 'light');

const applyPreference = (preference: ThemePreference): Scheme => {
  if (Platform.OS === 'web') {
    // NativeWind removes the dark class for "system", so Web gets the resolved scheme
    const scheme = preference === 'system' ? systemScheme() : preference;
    colorScheme.set(scheme);
    return scheme;
  }
  // Native reads the system scheme only after any earlier override is cleared
  colorScheme.set(preference);
  return preference === 'system' ? systemScheme() : preference;
};

export const useThemeStore = create<ThemeState>((set, get) => {
  let selections = 0;

  return {
    preference: 'system',
    scheme: systemScheme(),

    hydrateTheme: async () => {
      const selectionsBefore = selections;
      const preference = await getThemePreference();
      if (selections === selectionsBefore) {
        set({ preference, scheme: applyPreference(preference) });
      }
    },

    setPreference: async (preference) => {
      selections += 1;
      set({ preference, scheme: applyPreference(preference) });
      await setThemePreference(preference).catch(() => undefined);
    },

    watchSystemTheme: () => {
      const subscription = Appearance.addChangeListener(() => {
        if (get().preference === 'system') {
          set({ scheme: applyPreference('system') });
        }
      });
      return () => subscription.remove();
    },
  };
});
