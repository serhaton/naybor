/**
 * Reklam ayarları: reklam birimi kimlikleri ve sıklık kuralları.
 * Sıklığı ayarlamak için yalnızca bu dosya değişir.
 */
import { Platform } from 'react-native';

interface AdUnits {
  banner: string;
  interstitial: string;
  rewarded: string;
}

/**
 * GERÇEK AdMob reklam birimleri (AdMob → Uygulamalar → Naybor → Reklam birimleri).
 * iOS birimleri 4 Aralık 2026'da, Android birimleri 6 Aralık 2026'da girildi. Boş bırakılan birim için reklam istenmez:
 * banner çizilmez, araya reklam girmez, ödüllü düğmeleri "reklam yok" der.
 * Uygulama kimlikleri (`ca-app-pub-…~…`) app.json'dadır.
 */
const UNITS: Record<'ios' | 'android', AdUnits> = {
  ios: {
    banner: 'ca-app-pub-4475107857161348/8363600277',
    interstitial: 'ca-app-pub-4475107857161348/6775186431',
    rewarded: 'ca-app-pub-4475107857161348/4728054709',
  },
  android: {
    banner: 'ca-app-pub-4475107857161348/1523018857',
    interstitial: 'ca-app-pub-4475107857161348/7594262323',
    rewarded: 'ca-app-pub-4475107857161348/1850981053',
  },
};

/** Google'ın test birimleri: her zaman reklam döner, tıklamak hesabı riske atmaz. */
const TEST_UNITS: Record<'ios' | 'android', AdUnits> = {
  ios: {
    banner: 'ca-app-pub-3940256099942544/2435281174',
    interstitial: 'ca-app-pub-3940256099942544/4411468910',
    rewarded: 'ca-app-pub-3940256099942544/1712485313',
  },
  android: {
    banner: 'ca-app-pub-3940256099942544/9214589741',
    interstitial: 'ca-app-pub-3940256099942544/1033173712',
    rewarded: 'ca-app-pub-3940256099942544/5224354917',
  },
};

const platform = Platform.OS === 'android' ? 'android' : 'ios';

export const adsConfig = {
  units: UNITS[platform],
  testUnits: TEST_UNITS[platform],
  /** Reklam SDK'sı bu kadar seviye bitince başlar (Android'de rıza formu da o zaman; iOS'ta izinler intro sonunda sorulur). */
  startAfterLevels: 8,
  interstitial: {
    /** Bu seviyeden önce hiç gösterilmez. */
    firstLevel: 10,
    /** Tamamlanan her bu kadar seviyede en çok bir kez. */
    everyLevels: 3,
    /** Son tam ekran reklamdan sonra en az bu kadar süre (ms). */
    minGapMs: 120_000,
  },
} as const;
