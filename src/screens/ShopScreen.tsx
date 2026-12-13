/** Mağaza: tek ürün, "Reklamları kaldır". Fiyat mağazadan gelir; abonelik yok. */
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Naybor } from '@/components/character/Naybor';
import { AppText, BigButton, Header, Icon, Screen } from '@/components/ui';
import { track } from '@/services/analytics';
import { hasNoAds } from '@/data/products';
import { useTranslation, type TranslationKey } from '@/i18n';
import { haptics } from '@/services/haptics';
import { buy, restore, useStore } from '@/services/store';
import { radius, s, shadow, spacing, useTheme } from '@/theme';

export function ShopScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const store = useStore();
  const [busy, setBusy] = useState<'buy' | 'restore' | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const owned = hasNoAds(store.entitlements);
  const price = store.prices.noads;

  useEffect(() => track('shop_view', {}), []);

  const onBuy = async () => {
    setNote(null);
    setBusy('buy');
    const result = await buy('noads');
    setBusy(null);
    if (result.status === 'purchased') haptics.success();
    else if (result.status === 'pending') setNote(t('shop.pending'));
    else if (result.status === 'failed') setNote(price ? t('shop.failed') : t('shop.unavailable'));
  };

  const onRestore = async () => {
    setNote(null);
    setBusy('restore');
    const result = await restore();
    setBusy(null);
    setNote(result === 'restored' ? t('shop.restored') : result === 'nothing' ? t('shop.nothing') : t('shop.restoreFailed'));
  };

  return (
    <Screen narrow>
      <Header title={t('shop.title')} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', gap: spacing.md, paddingBottom: spacing.lg }}>
        <View style={{ alignItems: 'center' }}>
          <Naybor kind="pofu" size={s(130)} bare />
        </View>
        <AppText variant="body" color={colors.muted} center>
          {t('shop.lead')}
        </AppText>
        <View style={[{ backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md, gap: spacing.md }, shadow.card]}>
          {[1, 2, 3].map((index) => (
            <View key={index} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <Icon name="check" color={colors.good} />
              <AppText variant="body" style={{ flex: 1 }}>
                {t(`shop.benefit.${index}` as TranslationKey)}
              </AppText>
            </View>
          ))}
        </View>

        {owned ? (
          <View style={{ backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.md, borderWidth: s(2), borderColor: colors.good }}>
            <AppText variant="heading" color={colors.good} center>
              {t('shop.owned')}
            </AppText>
          </View>
        ) : (
          <BigButton label={price ? t('shop.buy', { price }) : t('shop.buyNoPrice')} icon="cart" busy={busy === 'buy'} disabled={busy !== null} onPress={() => void onBuy()} testID="shop-buy" />
        )}
        <BigButton label={t('shop.restore')} tone="secondary" compact busy={busy === 'restore'} disabled={busy !== null} onPress={() => void onRestore()} testID="shop-restore" />

        {note ? (
          <AppText variant="label" color={colors.accent} center accessibilityLiveRegion="polite">
            {note}
          </AppText>
        ) : null}
        {!price && !owned && store.ready === false ? (
          <AppText variant="caption" color={colors.muted} center>
            {t('shop.unavailable')}
          </AppText>
        ) : null}
        {store.simulated ? (
          <AppText variant="caption" color={colors.muted} center>
            {t('shop.simulated')}
          </AppText>
        ) : null}
        <AppText variant="caption" color={colors.muted} center>
          {t('shop.legal')}
        </AppText>
      </ScrollView>
    </Screen>
  );
}
