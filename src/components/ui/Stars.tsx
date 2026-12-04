/** Üç yıldız: kazanılan dolu, kalan soluk. */
import { View } from 'react-native';

import { s, useTheme } from '@/theme';

import { Icon } from './Icon';

export function Stars({ count, size = 18, gap = 2, of = 3 }: { count: number; size?: number; gap?: number; of?: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: s(gap) }} accessible accessibilityLabel={`${count}/${of} ★`}>
      {Array.from({ length: of }, (_, index) => (
        <Icon key={index} name="star" size={size} color={index < count ? colors.star : colors.starEmpty} />
      ))}
    </View>
  );
}
