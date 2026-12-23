import { useThemeStore } from '../store/useThemeStore';
import palette from './palette.json';

export type ThemeColors = (typeof palette)['light'];

// For props that need a raw colour (icons, charts, navigation). Use classes everywhere else.
export const useThemeColors = (): ThemeColors => palette[useThemeStore((state) => state.scheme)];
