/** Tahtanın üstündeki konuşma balonu: öğretici cümleler ve yeni tür ipuçları. */
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Naybor } from '@/components/character/Naybor';
import { AppText } from '@/components/ui';
import type { Kind } from '@/engine';
import { radius, s, shadow, spacing, useTheme } from '@/theme';

export function TipBubble({ text, kind = 'bobo' }: { text: string; kind?: Kind }) {
  const { colors } = useTheme();
  return (
    <Animated.View entering={FadeInDown.delay(250).duration(260)} style={[{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.surface, borderRadius: radius.md, paddingVertical: spacing.sm, paddingHorizontal: spacing.md }, shadow.card]}>
      <Naybor kind={kind} size={s(40)} bare />
      <View style={{ flex: 1 }}>
        <AppText variant="body" accessibilityLiveRegion="polite">
          {text}
        </AppText>
      </View>
    </Animated.View>
  );
}
