/** Oyun ekranının alt düğmeleri: simge, ad ve sağ üstte kalan hak rozeti. */
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

import { AppText, Icon, PressableScale, type IconName } from '@/components/ui';
import { fonts, radius, s, shadow, spacing, useTheme } from '@/theme';

export function ControlButton({
  icon,
  label,
  badge,
  badgeIcon,
  onPress,
  disabled,
  pulse = false,
  hint,
  testID,
}: {
  icon: IconName;
  label: string;
  /** Kalan hak ("3", "∞"). */
  badge?: string;
  /** Hak bitince rozet yerine reklam simgesi. */
  badgeIcon?: IconName;
  onPress: () => void;
  disabled?: boolean;
  /** Dikkat çekmek için nabız gibi atar (çıkmazda Geri al). */
  pulse?: boolean;
  hint?: string;
  testID?: string;
}) {
  const { colors } = useTheme();
  const beat = useSharedValue(0);
  useEffect(() => {
    if (pulse) beat.set(withRepeat(withSequence(withTiming(1, { duration: 420 }), withTiming(0, { duration: 420 })), -1, true));
    else {
      cancelAnimation(beat);
      beat.set(withTiming(0, { duration: 120 }));
    }
  }, [pulse, beat]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: 1 + beat.get() * 0.07 }] }));
  return (
    <Animated.View style={[{ flex: 1 }, style]}>
      <PressableScale onPress={onPress} disabled={disabled} accessibilityLabel={badge ? `${label}, ${badge}` : label} accessibilityHint={hint} testID={testID}>
        <View
          style={[
            { minHeight: s(64), borderRadius: radius.md, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xs, gap: s(2), opacity: disabled ? 0.45 : 1, borderWidth: s(2), borderColor: pulse ? colors.primary : colors.line },
            shadow.card,
          ]}
        >
          <Icon name={icon} color={pulse ? colors.primary : colors.ink} size={26} />
          <AppText variant="caption" color={colors.ink} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            {label}
          </AppText>
          {badge || badgeIcon ? (
            <View style={{ position: 'absolute', top: -s(8), right: -s(4), minWidth: s(26), height: s(26), borderRadius: s(13), paddingHorizontal: s(6), backgroundColor: badgeIcon ? colors.primary : colors.ink, alignItems: 'center', justifyContent: 'center' }}>
              {badgeIcon ? <Icon name={badgeIcon} size={15} color={colors.onPrimary} /> : <AppText variant="caption" color={colors.bg} style={{ fontFamily: fonts.bodyBlack }}>{badge}</AppText>}
            </View>
          ) : null}
        </View>
      </PressableScale>
    </Animated.View>
  );
}
