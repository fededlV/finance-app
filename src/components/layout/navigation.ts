import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import type { IconName } from '../ui/Icon';

interface NavItem {
  route: string;
  label: string;
  icon: IconName;
}

export const NAV_ITEMS: NavItem[] = [
  { route: 'index', label: 'Inicio', icon: 'home' },
  { route: 'transacciones', label: 'Movimientos', icon: 'list' },
  { route: 'billeteras', label: 'Billeteras', icon: 'trending-up' },
  { route: 'resumen', label: 'Análisis', icon: 'chart' },
  { route: 'configuracion', label: 'Ajustes', icon: 'settings' },
];

/** Full-screen form that belongs to Billeteras and has no tab of its own */
export const NEW_WALLET_ROUTE = 'nueva-billetera';

export const NEW_MOVEMENT_ROUTE = '/agregar-transaccion';

export const getActiveRoute = ({ state }: Pick<BottomTabBarProps, 'state'>): string =>
  state.routes[state.index].name;

export const pressTab = ({ state, navigation }: BottomTabBarProps, name: string): void => {
  const route = state.routes.find((candidate) => candidate.name === name);
  if (!route) {
    return;
  }
  const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
  const isFocused = state.routes[state.index].key === route.key;
  if (!isFocused && !event.defaultPrevented) {
    // Navigating without params would clear them, and Movimientos keeps its filter there
    navigation.navigate(name, route.params);
  }
};
