/** Tema girişi. Bileşenler yalnızca `useTheme()` çağırır; tema cihazın açık/koyu ayarını izler. */
import { useColorScheme } from 'react-native';

import { darkColors, lightColors, type ThemeColors } from './colors';

export * from './colors';
export * from './device';
export * from './tokens';

export interface Theme {
  isDark: boolean;
  colors: ThemeColors;
}

const light: Theme = { isDark: false, colors: lightColors };
const dark: Theme = { isDark: true, colors: darkColors };

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}
