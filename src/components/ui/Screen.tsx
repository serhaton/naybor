/**
 * Her ekranın dış kabı: zemin, güvenli alan boşlukları, tablette ortalanmış
 * içerik. `overlay` (kartlar, pencereler) içerik sütununun dışında, ekranın
 * tamamını kaplayacak biçimde çizilir.
 */
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isTablet, s, spacing, useTheme } from '@/theme';

export function Screen({
  children,
  overlay,
  footer,
  style,
  tint,
  narrow = false,
}: {
  children: ReactNode;
  overlay?: ReactNode;
  /** Güvenli alanın hemen üstünde, tam genişlikte (reklam bandı). */
  footer?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Zemin rengi (dünya tonu). */
  tint?: string;
  /** Tablette okunacak içerik için dar sütun. */
  narrow?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  return (
    <View style={[styles.root, { backgroundColor: tint ?? colors.bg }]}>
      <View
        style={[
          styles.content,
          { paddingTop: insets.top + spacing.sm, paddingBottom: footer ? spacing.sm : Math.max(insets.bottom, spacing.md) },
          isTablet && { maxWidth: narrow ? s(620) : s(820) },
          style,
        ]}
      >
        {children}
      </View>
      {footer ? <View style={{ paddingBottom: insets.bottom, alignItems: 'center' }}>{footer}</View> : null}
      {overlay}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flex: 1, width: '100%', alignSelf: 'center', paddingHorizontal: spacing.md },
});
