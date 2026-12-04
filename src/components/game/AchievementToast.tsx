/** Yeni başarım notu: hangi ekranda olunursa olsun üstte kısa süre belirir. */
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Naybor } from '@/components/character/Naybor';
import { AppText, Icon, type IconName } from '@/components/ui';
import { KINDS, type Kind } from '@/engine';
import { achievementById, type Achievement } from '@/game/achievements';
import { useTranslation, type TranslateFn, type TranslationKey } from '@/i18n';
import { dismissAchievementToast, useAchievementToast } from '@/services/achievementSync';
import { audio } from '@/services/audio';
import { radius, s, shadow, spacing, useTheme } from '@/theme';

const SHOW_MS = 2800;

export function achievementName(achievement: Achievement, t: TranslateFn): string {
  return t(`ach.${achievement.key}.name` as TranslationKey, achievement.world ? { world: t(`world.${achievement.world}` as TranslationKey) } : undefined);
}

export function achievementDesc(achievement: Achievement, t: TranslateFn): string {
  return t(`ach.${achievement.key}.desc` as TranslationKey, achievement.world ? { world: t(`world.${achievement.world}` as TranslationKey) } : undefined);
}

export function AchievementIcon({ icon, size, color }: { icon: Achievement['icon']; size: number; color: string }) {
  if ((KINDS as readonly string[]).includes(icon)) return <Naybor kind={icon as Kind} size={s(size)} bare alive={false} />;
  return <Icon name={icon as IconName} size={size * 0.8} color={color} filled={icon !== 'eye'} />;
}

export function AchievementToast() {
  const id = useAchievementToast((state) => state.queue[0]);
  const { colors } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!id) return;
    audio.play('star3');
    const timer = setTimeout(dismissAchievementToast, SHOW_MS);
    return () => clearTimeout(timer);
  }, [id]);

  const achievement = id ? achievementById(id) : undefined;
  if (!id || !achievement) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', zIndex: 100, elevation: 100 }]}>
      <Animated.View
        key={id}
        entering={FadeInUp.springify().damping(15)}
        exiting={FadeOutUp.duration(200)}
        accessibilityLiveRegion="polite"
        style={[{ marginTop: insets.top + spacing.sm, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.surface, borderRadius: radius.lg, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, maxWidth: '92%', borderWidth: s(2), borderColor: colors.star }, shadow.card]}
      >
        <AchievementIcon icon={achievement.icon} size={40} color={colors.star} />
        <View style={{ flexShrink: 1 }}>
          <AppText variant="caption" color={colors.muted}>
            {t('ach.toast')}
          </AppText>
          <AppText variant="label" numberOfLines={1}>
            {achievementName(achievement, t)}
          </AppText>
        </View>
      </Animated.View>
    </View>
  );
}
