/**
 * Uyarlanabilir (adaptive) banner. Yalnızca oyun ekranında ve dünya haritasında,
 * güvenli alanın içinde ve kontrollerden en az 16 pt uzakta durur. Öğretici
 * seviyelerde, "Reklamları kaldır" alındıysa ya da reklam yoksa hiç yer kaplamaz.
 */
import { useRef } from 'react';
import { Platform, View } from 'react-native';

import { SCREENSHOT_MODE } from '@/config';
import { hasNoAds } from '@/data/products';
import { shouldShowBanner, type BannerPlace } from '@/game/adPolicy';
import { ads, useAdsStarted } from '@/services/ads';
import { useStore } from '@/services/store';
import { spacing } from '@/theme';

type Banner = NonNullable<ReturnType<typeof ads.banner>>;

function BannerInner({ lib, unitId }: Banner) {
  const { BannerAd, BannerAdSize, useForeground } = lib;
  const ref = useRef<InstanceType<typeof BannerAd>>(null);
  // iOS: uygulama arka plandan dönünce banner boş kalabiliyor; yeniden yüklenir.
  useForeground(() => {
    if (Platform.OS === 'ios') ref.current?.load();
  });
  return <BannerAd ref={ref} unitId={unitId} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} />;
}

export function AdBanner({ place, levelNumber }: { place: BannerPlace; levelNumber?: number }) {
  const adsStarted = useAdsStarted();
  const noAds = hasNoAds(useStore((s) => s.entitlements));
  if (SCREENSHOT_MODE || !shouldShowBanner({ place, noAds, levelNumber, adsStarted })) return null;
  const banner = ads.banner();
  if (!banner) return null;
  return (
    <View style={{ marginTop: spacing.md, alignItems: 'center' }} accessible={false}>
      <BannerInner {...banner} />
    </View>
  );
}
