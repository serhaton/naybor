/** Bölmeli seçim (dil, erken uyarı). */
import { View } from 'react-native';

import { HIT, radius, s, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

export function Segmented<T extends string>({ options, value, onChange }: { options: readonly { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: s(4), gap: s(4) }} accessibilityRole="radiogroup">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <View key={option.value} style={{ flex: 1 }}>
            <PressableScale onPress={() => onChange(option.value)} accessibilityRole="radio" accessibilityState={{ selected }} accessibilityLabel={option.label}>
              <View
                style={{
                  minHeight: HIT - s(6),
                  borderRadius: radius.sm,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingHorizontal: spacing.xs,
                  backgroundColor: selected ? colors.primary : 'transparent',
                }}
              >
                <AppText variant="label" color={selected ? colors.onPrimary : colors.ink} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                  {option.label}
                </AppText>
              </View>
            </PressableScale>
          </View>
        );
      })}
    </View>
  );
}
