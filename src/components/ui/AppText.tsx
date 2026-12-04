/** Uygulamadaki bütün yazılar: tema rengi + tipografi belirteci. */
import { Text, type TextProps } from 'react-native';

import { typography, useTheme, type TypographyVariant } from '@/theme';

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: string;
  center?: boolean;
}

export function AppText({ variant = 'body', color, center, style, ...rest }: AppTextProps) {
  const { colors } = useTheme();
  return (
    <Text
      // Sistem yazı boyutu büyütülünce yerleşim taşmasın: en çok %30 büyür.
      maxFontSizeMultiplier={1.3}
      {...rest}
      style={[typography[variant], { color: color ?? colors.ink }, center && { textAlign: 'center' }, style]}
    />
  );
}
