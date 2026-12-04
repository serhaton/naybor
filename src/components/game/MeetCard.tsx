/** Tanışma kartı: yeni tür ilk kez göründüğünde açılır (reklamsız). */
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

import { Naybor } from '@/components/character/Naybor';
import { AppText, BigButton, Sheet } from '@/components/ui';
import type { Kind } from '@/engine';
import { useTranslation, type TranslationKey } from '@/i18n';
import { audio } from '@/services/audio';
import { kindColors, radius, s, spacing, useTheme } from '@/theme';

import { CountDiagram } from './CountDiagram';

export function MeetCard({ kind, onDone }: { kind: Kind; onDone: () => void }) {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const bob = useSharedValue(0);
  useEffect(() => {
    audio.play('card');
    bob.set(withRepeat(withSequence(withTiming(-8, { duration: 520 }), withTiming(0, { duration: 520 })), -1, true));
  }, [bob]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: bob.get() }] }));
  const name = t(`kind.${kind}` as TranslationKey);
  return (
    <Sheet testID="meet-card">
      <AppText variant="label" color={colors.muted} center>
        {kind === 'kaya' ? t('meet.rock') : t('meet.title')}
      </AppText>
      <View style={{ alignItems: 'center', backgroundColor: isDark ? colors.surfaceAlt : `${kindColors[kind].body}55`, borderRadius: radius.lg, paddingVertical: spacing.md }}>
        <Animated.View style={style}>
          <Naybor kind={kind} size={s(150)} bare />
        </Animated.View>
      </View>
      <AppText variant="title" center accessibilityRole="header">
        {kind === 'kaya' ? name : t('meet.hello', { name })}
      </AppText>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <CountDiagram kind={kind} size={s(96)} />
        <AppText variant="body" style={{ flex: 1 }}>
          {t(`kind.${kind}.rule` as TranslationKey)}
        </AppText>
      </View>
      <AppText variant="caption" color={colors.muted} center>
        {t(`kind.${kind}.story` as TranslationKey)}
      </AppText>
      <BigButton label={kind === 'kaya' ? t('common.ok') : t('meet.go')} onPress={onDone} testID="meet-go" />
    </Sheet>
  );
}
