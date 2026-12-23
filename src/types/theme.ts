export type ThemePreference = 'light' | 'dark' | 'system';

export const parseThemePreference = (value: string | null): ThemePreference =>
  value === 'light' || value === 'dark' ? value : 'system';
