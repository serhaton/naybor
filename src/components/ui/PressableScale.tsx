/** Basınca hafifçe küçülen dokunma alanı (bütün düğmelerin temeli). */
import type { ReactNode } from 'react';
import { Pressable, type AccessibilityRole, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { audio } from '@/services/audio';
import { haptics } from '@/services/haptics';

export interface PressableScaleProps {
  children: ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Dokunma sesi ve titreşimi (varsayılan açık). */
  feedback?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityRole?: AccessibilityRole;
  accessibilityState?: { disabled?: boolean; selected?: boolean; checked?: boolean };
  hitSlop?: number;
  testID?: string;
}

export function PressableScale({ children, onPress, disabled, style, feedback = true, accessibilityRole = 'button', hitSlop, ...a11y }: PressableScaleProps) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <Pressable
      disabled={disabled}
      hitSlop={hitSlop}
      onPressIn={() => {
        scale.set(withSpring(0.94, { damping: 18, stiffness: 420 }));
      }}
      onPressOut={() => {
        scale.set(withSpring(1, { damping: 14, stiffness: 320 }));
      }}
      onPress={() => {
        if (feedback) {
          audio.play('tap');
          haptics.tap();
        }
        onPress?.();
      }}
      accessibilityRole={accessibilityRole}
      accessibilityState={{ disabled: !!disabled, ...a11y.accessibilityState }}
      accessibilityLabel={a11y.accessibilityLabel}
      accessibilityHint={a11y.accessibilityHint}
      testID={a11y.testID}
      style={style}
    >
      <Animated.View style={animated}>{children}</Animated.View>
    </Pressable>
  );
}
