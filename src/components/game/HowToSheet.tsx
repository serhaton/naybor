/** "Nasıl oynanır?": beş satırda kural, gerçek karakter çizimleriyle. */
import { View } from 'react-native';

import { Naybor } from '@/components/character/Naybor';
import { AppText, BigButton, Sheet } from '@/components/ui';
import { useTranslation, type TranslationKey } from '@/i18n';
import { s, spacing } from '@/theme';

const ROWS = [
  { want: 2, count: 2, mood: 'ready' },
  { want: 1, count: 3, mood: 'crowded' },
  { want: 2, count: 2, mood: 'ready' },
  { want: 2, count: 1, mood: 'locked' },
  { want: 1, count: 2, mood: 'crowded' },
] as const;

export function HowToSheet({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <Sheet onDismiss={onClose}>
      <AppText variant="title" center accessibilityRole="header">
        {t('howto.title')}
      </AppText>
      {ROWS.map((row, index) => (
        <View key={index} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <Naybor kind={index === 4 ? 'kiki' : 'bobo'} size={s(56)} want={row.want} count={row.count} mood={row.mood} outline={index === 2} alive={false} />
          <AppText variant="body" style={{ flex: 1 }}>
            {t(`howto.${index + 1}` as TranslationKey)}
          </AppText>
        </View>
      ))}
      <BigButton label={t('common.ok')} onPress={onClose} />
    </Sheet>
  );
}
