/** Renkler: açık ve koyu tema. Bileşenler renkleri yalnızca `useTheme()` ile alır. */
import type { Kind } from '@/engine';

export interface ThemeColors {
  bg: string;
  bgTop: string;
  surface: string;
  surfaceAlt: string;
  ink: string;
  muted: string;
  line: string;
  /** Basılı tutma çizgileri ve uyarılar. */
  accent: string;
  /** Ana düğme. */
  primary: string;
  primaryShadow: string;
  onPrimary: string;
  good: string;
  star: string;
  starEmpty: string;
  /** Tahtadaki boş kare. */
  slot: string;
  scrim: string;
}

export const lightColors: ThemeColors = {
  bg: '#EAF2F7',
  bgTop: '#F6FAFD',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F6FA',
  ink: '#14263A',
  muted: '#5B6B7C',
  line: '#D3DEE7',
  accent: '#E5432B',
  primary: '#FF7A4D',
  primaryShadow: '#D9532B',
  onPrimary: '#FFFFFF',
  good: '#12805A',
  star: '#FFC531',
  starEmpty: '#D3DEE7',
  slot: '#DCE7EF',
  scrim: 'rgba(15, 28, 44, 0.55)',
};

export const darkColors: ThemeColors = {
  bg: '#0F1821',
  bgTop: '#14212D',
  surface: '#1B2835',
  surfaceAlt: '#223140',
  ink: '#EAF0F5',
  muted: '#9AA9B8',
  line: '#2F3E4D',
  accent: '#FF7358',
  primary: '#FF7A4D',
  primaryShadow: '#B8431F',
  onPrimary: '#FFFFFF',
  good: '#4FD39B',
  star: '#FFC531',
  starEmpty: '#34455A',
  slot: '#1E2C3A',
  scrim: 'rgba(0, 0, 0, 0.62)',
};

/** Karakter renkleri: gövde ve gövdenin koyu gölgesi. Tür yalnızca renkle değil silüetle de ayrılır. */
export const kindColors: Record<Kind, { body: string; shade: string; ink: string }> = {
  bobo: { body: '#FFD15C', shade: '#D99A1F', ink: '#3B2A05' },
  kiki: { body: '#C9A2F7', shade: '#8E63CC', ink: '#2B1647' },
  durbi: { body: '#8DBDF5', shade: '#4D85C9', ink: '#0F2A4A' },
  kaya: { body: '#B4BEC9', shade: '#7F8A97', ink: '#2B333D' },
  pofu: { body: '#FFA9C6', shade: '#D8668C', ink: '#4A1228' },
  puf: { body: '#E6F0F8', shade: '#A9BDD0', ink: '#243447' },
  zipzip: { body: '#6FDDAE', shade: '#2E9E73', ink: '#0B3324' },
};

/** Dünya temaları: harita ve oyun ekranının zemin tonu. */
export const worldTints: readonly { light: string; dark: string; accent: string }[] = [
  { light: '#FFF3D6', dark: '#2A2413', accent: '#F2B63A' },
  { light: '#F0E6FF', dark: '#231B33', accent: '#A77BE8' },
  { light: '#E1EEFF', dark: '#14243A', accent: '#5E9BE6' },
  { light: '#E6ECEF', dark: '#1C242B', accent: '#8796A5' },
  { light: '#FFE6EF', dark: '#331B25', accent: '#EB7BA2' },
  { light: '#E8EEF6', dark: '#18202B', accent: '#8FA6C0' },
  { light: '#DDF7EA', dark: '#12291F', accent: '#3DBE8B' },
  { light: '#FFE9DC', dark: '#33211A', accent: '#F08A5B' },
  { light: '#E9E4FF', dark: '#1D1A36', accent: '#7B6CF0' },
];
