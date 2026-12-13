/**
 * "Her gün hatırlatayım mı?" kartı: Günün Bulmacası ilk kez çözüldükten sonra
 * sonuç penceresinde ve Günün Bulmacası ekranında, hatırlatma kapalıyken görünür.
 * Pop-up değil: oyuncu görmezden gelirse hiçbir şey olmaz. Dokununca sistem
 * izni sorulur. Ayarlar'dan da açılıp kapatılabilir.
 */
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AppText, Icon, PressableScale } from '@/components/ui';
import { SCREENSHOT_MODE } from '@/config';
import { useTranslation } from '@/i18n';
import { reminders } from '@/services/reminders';
import { useSettings } from '@/store/settings';
import { radius, s, spacing, useTheme } from '@/theme';

export function ReminderOffer() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const on = useSettings((state) => state.reminders);
  /** Bu ekranda az önce açıldı: teşekkür satırı görünsün. */
  const [justEnabled, setJustEnabled] = useState(false);
  /** İzin verilmedi: bu ekranda bir daha sorma. */
  const [declined, setDeclined] = useState(false);
  const [busy, setBusy] = useState(false);

  if (justEnabled) {
    return (
      <Animated.View entering={FadeIn.duration(200)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs }}>
        <Icon name="check" size={18} color={colors.good} />
        <AppText variant="label" color={colors.good}>
          {t('reminder.on')}
        </AppText>
      </Animated.View>
    );
  }
  if (on || declined || SCREENSHOT_MODE) return null;

  const enable = async () => {
    if (busy) return;
    setBusy(true);
    const granted = await reminders.enable('offer');
    setBusy(false);
    if (granted) setJustEnabled(true);
    else setDeclined(true);
  };

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: radius.md, backgroundColor: colors.surfaceAlt }}>
      <Icon name="bell" size={22} color={colors.primary} />
      <View style={{ flex: 1 }}>
        <AppText variant="label">{t('reminder.offer')}</AppText>
        <AppText variant="caption" color={colors.muted}>
          {t('reminder.offerHint')}
        </AppText>
      </View>
      <PressableScale
        accessibilityLabel={t('reminder.offerButton')}
        hitSlop={8}
        disabled={busy}
        onPress={() => void enable()}
        testID="reminder-offer"
        style={{ paddingHorizontal: spacing.md, paddingVertical: s(8), borderRadius: radius.pill, backgroundColor: colors.primary }}
      >
        <AppText variant="label" color={colors.onPrimary}>
          {t('reminder.offerButton')}
        </AppText>
      </PressableScale>
    </View>
  );
}
