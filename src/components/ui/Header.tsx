/** Ekran başlığı: geri düğmesi, başlık, sağda isteğe bağlı içerik. */
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useTranslation } from '@/i18n';
import { HIT, spacing } from '@/theme';

import { AppText } from './AppText';
import { IconButton } from './IconButton';

export function goBack(): void {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export function Header({ title, right, onBack }: { title: string; right?: ReactNode; onBack?: () => void }) {
  const { t } = useTranslation();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm }}>
      <IconButton icon="back" label={t('common.back')} onPress={onBack ?? goBack} />
      <AppText variant="title" style={{ flex: 1 }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} accessibilityRole="header">
        {title}
      </AppText>
      <View style={{ minWidth: HIT, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}
