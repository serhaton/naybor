/** Renk dışındaki tasarım belirteçleri: yazı, boşluk, köşe, gölge, süre. */
import { Platform, type TextStyle, type ViewStyle } from 'react-native';

import { s } from './device';

/**
 * İki aile: başlıklar ve sayılar için Baloo 2, gövde için Nunito. Dosyalar
 * derlemeye gömülüdür (app.json → expo-font). iOS'ta aile adı dosyanın
 * PostScript adıdır, Android'de dosyanın adı.
 */
export const fonts =
  Platform.OS === 'android'
    ? ({
        display: 'Baloo2_800ExtraBold',
        displayBold: 'Baloo2_700Bold',
        displaySemi: 'Baloo2_600SemiBold',
        body: 'Nunito_600SemiBold',
        bodyBold: 'Nunito_700Bold',
        bodyBlack: 'Nunito_800ExtraBold',
      } as const)
    : ({
        display: 'Baloo2-ExtraBold',
        displayBold: 'Baloo2-Bold',
        displaySemi: 'Baloo2-SemiBold',
        body: 'Nunito-SemiBold',
        bodyBold: 'Nunito-Bold',
        bodyBlack: 'Nunito-ExtraBold',
      } as const);

export const typography = {
  display: { fontFamily: fonts.display, fontSize: s(44), lineHeight: s(50) },
  title: { fontFamily: fonts.display, fontSize: s(30), lineHeight: s(38) },
  heading: { fontFamily: fonts.displayBold, fontSize: s(22), lineHeight: s(30) },
  button: { fontFamily: fonts.display, fontSize: s(22), lineHeight: s(30) },
  body: { fontFamily: fonts.bodyBold, fontSize: s(17), lineHeight: s(24) },
  label: { fontFamily: fonts.bodyBlack, fontSize: s(15), lineHeight: s(20) },
  caption: { fontFamily: fonts.body, fontSize: s(13), lineHeight: s(18) },
} satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;

/** 8 pt ızgara. */
export const spacing = {
  xs: s(4),
  sm: s(8),
  md: s(16),
  lg: s(24),
  xl: s(32),
  xxl: s(48),
} as const;

export const radius = {
  sm: s(10),
  md: s(16),
  lg: s(24),
  pill: 999,
} as const;

/** Dokunma hedefi: en az 44 pt. */
export const HIT = s(48);

export const motion = {
  fast: 120,
  base: 220,
  slow: 420,
} as const;

export const shadow = {
  card: Platform.select<ViewStyle>({
    ios: { shadowColor: '#0B1D30', shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
    default: { elevation: 4 },
  }) as ViewStyle,
} as const;

/** Tablette içerik bu genişlikle sınırlanır ve ortalanır. */
export const MAX_CONTENT_WIDTH = s(560);
