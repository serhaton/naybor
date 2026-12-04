/** Yuvarlak simge düğmesi (geri, duraklat vb.). En az 48 pt dokunma alanı. */
import { View } from 'react-native';

import { HIT, shadow, useTheme } from '@/theme';

import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';

export function IconButton({ icon, onPress, label, disabled, plain = false }: { icon: IconName; onPress?: () => void; label: string; disabled?: boolean; plain?: boolean }) {
  const { colors } = useTheme();
  return (
    <PressableScale onPress={onPress} disabled={disabled} accessibilityLabel={label} hitSlop={6}>
      <View
        style={[
          { width: HIT, height: HIT, borderRadius: HIT / 2, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.4 : 1 },
          !plain && { backgroundColor: colors.surface, ...shadow.card },
        ]}
      >
        <Icon name={icon} color={colors.ink} />
      </View>
    </PressableScale>
  );
}
