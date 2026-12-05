/**
 * Pencere: karartılmış zemin üstünde ortalanmış (ya da alta yaslı) kart.
 * Ekranın `overlay` yuvasına konur; ekranın tamamını kaplar.
 */
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, Keyframe } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, s, shadow, spacing, useTheme } from '@/theme';

/** Kart sakin gelir: hafifçe büyüyerek belirir, yaylanmaz (göz yormasın). */
const CardIn = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.94 }] },
  100: { opacity: 1, transform: [{ scale: 1 }], easing: Easing.out(Easing.cubic) },
}).duration(200);

export function Sheet({
  children,
  onDismiss,
  position = 'center',
  dim = true,
  testID,
}: {
  children: ReactNode;
  /** Zemine dokununca kapanır (verilmezse kapanmaz). */
  onDismiss?: () => void;
  position?: 'center' | 'bottom';
  /** Zemin kararsın mı? Kapalıyken arkadaki tahta görünür kalır. */
  dim?: boolean;
  testID?: string;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [tooTall, setTooTall] = useState(false);
  // Kartın kullanabileceği yükseklik (üst ve alt boşluklar düşülmüş).
  const room = height - insets.top - spacing.md - Math.max(insets.bottom, spacing.md) - spacing.sm;
  return (
    <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(140)} style={[StyleSheet.absoluteFill, styles.root, position === 'bottom' && { justifyContent: 'flex-end' }]} testID={testID}>
      <Pressable
        style={[StyleSheet.absoluteFill, { backgroundColor: dim ? colors.scrim : 'rgba(0,0,0,0.12)' }]}
        onPress={onDismiss}
        accessible={false}
        importantForAccessibility="no"
      />
      <Animated.View
        entering={CardIn}
        accessibilityViewIsModal
        style={[
          styles.card,
          { backgroundColor: colors.surface, marginTop: insets.top + spacing.md, marginBottom: Math.max(insets.bottom, spacing.md) + spacing.sm },
          shadow.card,
        ]}
      >
        {/*
          İçerik sığıyorsa düz görünüm: iOS 26+ kaydırma görünümlerine kendiliğinden
          "kenar efekti" (üstten bulanıklık) uyguluyor ve kart bulanık çıkıyordu.
          Yalnızca içerik ekrana sığmadığında kaydırılır.
        */}
        {tooTall ? (
          <ScrollView bounces={false} showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            {children}
          </ScrollView>
        ) : (
          <View style={styles.body} onLayout={(event) => event.nativeEvent.layout.height > room && setTooTall(true)}>
            {children}
          </View>
        )}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { justifyContent: 'center', alignItems: 'center', zIndex: 50, elevation: 50 },
  card: { width: '90%', maxWidth: s(440), borderRadius: radius.lg, flexShrink: 1, overflow: 'hidden' },
  body: { padding: spacing.lg, gap: spacing.md },
});
