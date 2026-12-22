/**
 * Reklam servisi (AdMob). Ekranlar reklam kütüphanesini doğrudan çağırmaz;
 * yalnızca buradaki `ads` nesnesini ve <AdBanner> bileşenini kullanır.
 *
 *   ads.maybeStart(completed)       // öğretici bitince: izinler + SDK + ilk yükleme (bir kez)
 *   await ads.showRewarded()        // 'earned' | 'closed' | 'unavailable'
 *   await ads.afterLevel(context)   // kural tutuyorsa geçiş reklamı
 *
 * Sıra: önce Google'ın rıza formu (UMP; yalnızca gereken bölgelerde çıkar),
 * sonra iOS izleme izni (ATT), en son SDK başlatılır. İzin verilmese de reklam
 * gösterilir; yalnızca kişiselleştirilmez. Intro ve öğretici sırasında hiçbir
 * soru sorulmaz, hiçbir reklam yüklenmez.
 *
 * Reklam yoksa oyun beklemez: geçiş reklamı atlanır; ödüllü reklam
 * 'unavailable' döner ve çağıran oyuncuya dürüstçe söyler.
 *
 * Geliştirme sürümünde Google'ın test birimleri kullanılır. Yerel modülü
 * olmayan bir geliştirme derlemesinde kısa bir bekleme reklamı taklit eder.
 */
import * as Network from 'expo-network';
import { Platform, TurboModuleRegistry } from 'react-native';
import { create } from 'zustand';

import { DEV_NO_ADS, SCREENSHOT_MODE } from '@/config';
import { hasNoAds } from '@/data/products';
import { shouldShowInterstitial, shouldStartAds, type InterstitialContext } from '@/game/adPolicy';

import { adsConfig } from './ads.config';
import { track } from './analytics';
import { music } from './music';
import { useStore } from './store';

type Gma = typeof import('react-native-google-mobile-ads');
type Rewarded = ReturnType<Gma['RewardedAd']['createForAdRequest']>;
type Interstitial = ReturnType<Gma['InterstitialAd']['createForAdRequest']>;

export type RewardedResult = 'earned' | 'closed' | 'unavailable' | 'offline' | 'cancelled';

/**
 * İnternet var mı? Reklam önceden yüklenmiş olsa bile bağlantı yoksa ödüllü
 * reklam açılmaz: reklam gerçekten izlenmeden ödül verilmez. Durum okunamazsa
 * (modül yok) engel olunmaz; reklamın kendisi yine yüklenmiş olmalıdır.
 */
async function online(): Promise<boolean> {
  try {
    const state = await Network.getNetworkStateAsync();
    return state.isConnected !== false && state.isInternetReachable !== false;
  } catch {
    return true;
  }
}

/** Taklit reklamın süresi (ms). */
const FAKE_AD_MS = 900;
/** Yükleme başarısız olursa yeniden denemeden önce beklenen süre (ms). */
const RETRY_MS = 30_000;
/** Oyuncu video isteyince SDK'nın (rıza formu dahil) ve reklamın hazırlanması için beklenen en uzun süreler (ms). */
const START_WAIT_MS = 30_000;
const LOAD_WAIT_MS = 25_000;
/** Google yüklenen reklamı 1 saat geçerli sayar; biraz önce yenilenir. */
const REWARDED_MAX_AGE_MS = 55 * 60_000;

interface AdsState {
  /** SDK başlatıldı: banner çizilebilir. */
  started: boolean;
  rewardedReady: boolean;
  /** Oyuncunun bölgesinde reklam rızası sonradan değiştirilebilmeli mi (ör. AB)? */
  privacyOptions: boolean;
}
const useAds = create<AdsState>(() => ({ started: false, rewardedReady: false, privacyOptions: false }));

let gma: Gma | null = null;
/** Yerel modül yok (eski geliştirme derlemesi): reklamlar taklit edilir. */
let fake = false;
let warming: Promise<void> | null = null;
let rewarded: Rewarded | null = null;
let rewardedLoadedAt = 0;
let rewardedLoading: Promise<boolean> | null = null;
let rewardedRetry: ReturnType<typeof setTimeout> | null = null;
/** Oyuncu reklamın yüklenmesini beklerken vazgeçerse çağrılır. */
let cancelWait: (() => void) | null = null;
let interstitial: Interstitial | null = null;
let interstitialReady = false;
/** Sayaçlar (oturum boyunca). */
let levelsSinceLast = 0;
let lastFullscreenAt = 0;

/**
 * Geliştirme sürümünde her zaman test birimleri kullanılır. Cihaza elle kurulan
 * deneme derlemesinde de test reklamı istenirse derleme EXPO_PUBLIC_TEST_ADS=1
 * ile yapılır. Gerçek birimler henüz tanımlı değilse (yer tutucu) reklam istenmez.
 */
const testAds = __DEV__ || process.env.EXPO_PUBLIC_TEST_ADS === '1';
const units = () => (testAds ? adsConfig.testUnits : adsConfig.units);

/** Hazır ve süresi geçmemiş ödüllü reklam (yoksa null). */
function freshRewarded(): Rewarded | null {
  if (rewarded && Date.now() - rewardedLoadedAt > REWARDED_MAX_AGE_MS) {
    rewarded = null;
    useAds.setState({ rewardedReady: false });
  }
  return rewarded;
}

/**
 * Ödüllü reklamı yükler; hazır olunca true döner. Aynı anda tek yükleme yapılır,
 * başarısız olursa RETRY_MS sonra kendiliğinden yeniden denenir.
 */
function loadRewarded(): Promise<boolean> {
  if (freshRewarded()) return Promise.resolve(true);
  if (rewardedLoading) return rewardedLoading;
  if (!gma || !units().rewarded) return Promise.resolve(false);
  if (rewardedRetry) clearTimeout(rewardedRetry);
  rewardedRetry = null;
  const { RewardedAd, RewardedAdEventType, AdEventType } = gma;
  const ad = RewardedAd.createForAdRequest(units().rewarded);
  rewardedLoading = new Promise<boolean>((resolve) => {
    let settled = false;
    const settle = (loaded: boolean) => {
      if (settled) return;
      settled = true;
      rewardedLoading = null;
      if (loaded) {
        rewarded = ad;
        rewardedLoadedAt = Date.now();
        useAds.setState({ rewardedReady: true });
      } else {
        rewardedRetry = setTimeout(() => void loadRewarded(), RETRY_MS);
      }
      resolve(loaded);
    };
    ad.addAdEventListener(RewardedAdEventType.LOADED, () => settle(true));
    ad.addAdEventListener(AdEventType.ERROR, () => settle(false));
    ad.load();
  });
  return rewardedLoading;
}

function fakeRewarded(): Promise<RewardedResult> {
  lastFullscreenAt = Date.now();
  return new Promise((resolve) => setTimeout(() => resolve('earned'), FAKE_AD_MS));
}

/** İş `ms` içinde bitmezse beklemeyi bırakır (iş arkada sürer). */
function within(work: Promise<unknown>, ms: number): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    const end = () => {
      clearTimeout(timer);
      resolve();
    };
    work.then(end, end);
  });
}

/** SDK'yı bir kez başlatır; başlatılamadıysa sonraki çağrı yeniden dener. */
function start(): Promise<void> {
  warming ??= prepare().then((ok) => {
    if (!ok) warming = null;
  });
  return warming;
}

function loadInterstitial(): void {
  if (!gma || !units().interstitial) return;
  const { InterstitialAd, AdEventType } = gma;
  const ad = InterstitialAd.createForAdRequest(units().interstitial);
  ad.addAdEventListener(AdEventType.LOADED, () => {
    interstitial = ad;
    interstitialReady = true;
  });
  ad.addAdEventListener(AdEventType.ERROR, () => {
    if (!interstitialReady) setTimeout(loadInterstitial, RETRY_MS);
  });
  ad.load();
}

async function prepare(): Promise<boolean> {
  // Yerel modül bu derlemede var mı? Yoksa kütüphaneyi yüklemeye çalışmak bile
  // hata ekranı açar: önce yoklanır.
  if (!TurboModuleRegistry.get('RNGoogleMobileAdsModule')) {
    fake = __DEV__;
    useAds.setState({ rewardedReady: fake });
    return true;
  }
  let lib: Gma;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    lib = require('react-native-google-mobile-ads') as Gma;
    // 1) Rıza formu: yalnızca gereken bölgelerde (ör. AB) görünür.
    const consent = await lib.AdsConsent.gatherConsent().catch(() => undefined);
    useAds.setState({
      privacyOptions: consent?.privacyOptionsRequirementStatus === lib.AdsConsentPrivacyOptionsRequirementStatus.REQUIRED,
    });
    // 2) iOS izleme izni. Reddedilirse reklamlar kişiselleştirilmeden gösterilir.
    if (Platform.OS === 'ios') {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const tracking = require('expo-tracking-transparency') as typeof import('expo-tracking-transparency');
      await tracking.requestTrackingPermissionsAsync().catch(() => undefined);
    }
    // 3) SDK. Genel kitle: yalnızca herkese uygun (G) reklam istenir.
    await lib
      .default()
      .setRequestConfiguration({ maxAdContentRating: lib.MaxAdContentRating.G })
      .catch(() => undefined);
    await lib.default().initialize();
  } catch {
    // SDK başlatılamadı: reklam yok.
    return false;
  }
  gma = lib;
  useAds.setState({ started: true });
  void loadRewarded();
  loadInterstitial();
  return true;
}

export const ads = {
  /**
   * Öğretici seviyeler bittiyse izinleri sorar, SDK'yı başlatır ve ilk
   * reklamları yükler. Bir kez çalışır; tekrar çağırmak zararsızdır.
   */
  maybeStart(completedLevels: number): void {
    if (SCREENSHOT_MODE || DEV_NO_ADS || !shouldStartAds(completedLevels)) return;
    void start();
  },

  /**
   * Ödüllü videoyu gösterir.
   *  - 'earned': sonuna kadar izlendi, ödül verilir.
   *  - 'closed': oyuncu erken kapattı, ödül yok.
   *  - 'unavailable': gösterilecek reklam yok (çağıran dürüstçe söyler; ödül yok).
   *  - 'offline': internet yok; reklam açılmaz, ödül yok.
   *  - 'cancelled': reklam yüklenirken oyuncu vazgeçti (cancelRewarded).
   * Reklam hazır değilse hemen pes etmez: SDK henüz başlamadıysa başlatır (oyuncu
   * 8. seviyeden önce de video isteyebilir) ve reklamın yüklenmesini bekler.
   * Asla hata fırlatmaz.
   */
  async showRewarded(): Promise<RewardedResult> {
    if (!(await online())) return 'offline';
    // Reklamsız sınama kipinde de ödül akışı gerçek gibi işler (yoksa hep "reklam yok" mesajı görünür).
    if (fake || DEV_NO_ADS) return fakeRewarded();
    if (!freshRewarded()) {
      let cancelled = false;
      const cancel = new Promise<void>((resolve) => {
        cancelWait = () => {
          cancelled = true;
          resolve();
        };
      });
      await Promise.race([cancel, within(start(), START_WAIT_MS)]);
      if (!cancelled) await Promise.race([cancel, within(loadRewarded(), LOAD_WAIT_MS)]);
      cancelWait = null;
      if (cancelled) return 'cancelled';
    }
    if (fake) return fakeRewarded();
    const ad = freshRewarded();
    if (!gma || !ad) return 'unavailable';
    const { RewardedAdEventType, AdEventType } = gma;
    rewarded = null;
    useAds.setState({ rewardedReady: false });

    return new Promise<RewardedResult>((resolve) => {
      let earned = false;
      let settled = false;
      const done = (result: RewardedResult) => {
        if (settled) return;
        settled = true;
        lastFullscreenAt = Date.now();
        music.hold(false);
        resolve(result);
        void loadRewarded();
      };
      // Reklamın kendi sesi var: süresince fon müziği susar.
      music.hold(true);
      ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
        earned = true;
      });
      ad.addAdEventListener(AdEventType.CLOSED, () => done(earned ? 'earned' : 'closed'));
      ad.addAdEventListener(AdEventType.ERROR, () => done('unavailable'));
      ad.show().catch(() => done('unavailable'));
    });
  },

  /** Ödüllü video hemen açılabilir mi (değilse showRewarded yüklenmesini bekler)? */
  canShowNow(): boolean {
    return fake || DEV_NO_ADS || freshRewarded() !== null;
  },

  /** Ödüllü reklamın yüklenmesi bekleniyorsa bırakır; reklam açıldıysa etkisizdir. */
  cancelRewarded(): void {
    cancelWait?.();
  },

  /**
   * Bir seviye başarıyla bitti ve oyuncu sonrakine geçiyor. Kural tutuyorsa ve
   * reklam hazırsa geçiş reklamını gösterir; reklam kapanınca döner. Reklam
   * hazır değilse beklemeden döner. Asla hata fırlatmaz.
   */
  afterLevel(context: Pick<InterstitialContext, 'levelNumber' | 'rewardedJustShown' | 'nearCharacterIntro' | 'reviewAsked'>): Promise<void> {
    levelsSinceLast++;
    const show = shouldShowInterstitial({
      ...context,
      levelsSinceLast,
      msSinceLastFullscreen: lastFullscreenAt === 0 ? Infinity : Date.now() - lastFullscreenAt,
      noAds: hasNoAds(useStore.getState().entitlements),
    });
    const ad = interstitial;
    if (!show || !gma || !ad || !interstitialReady) return Promise.resolve();
    const { AdEventType } = gma;
    interstitial = null;
    interstitialReady = false;
    levelsSinceLast = 0;
    track('ad_interstitial', { level: context.levelNumber });

    return new Promise<void>((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        lastFullscreenAt = Date.now();
        music.hold(false);
        resolve();
        loadInterstitial();
      };
      music.hold(true);
      ad.addAdEventListener(AdEventType.CLOSED, done);
      ad.addAdEventListener(AdEventType.ERROR, done);
      ad.show().catch(done);
    });
  },

  /** Banner bileşeni için: kütüphane ve birim kimliği (yoksa null). */
  banner(): { lib: Gma; unitId: string } | null {
    const unitId = units().banner;
    return gma && unitId ? { lib: gma, unitId } : null;
  },
};

/** Reklam rızası formunu yeniden açar (Ayarlar → Gizlilik seçenekleri). Asla hata fırlatmaz. */
export function showAdPrivacyOptions(): Promise<void> {
  if (!gma) return Promise.resolve();
  return gma.AdsConsent.showPrivacyOptionsForm().then(
    () => undefined,
    () => undefined,
  );
}

/** "Gizlilik seçenekleri" satırı gösterilsin mi? Yalnızca rıza formunun gerektiği bölgelerde. */
export function useAdPrivacyOptions(): boolean {
  return useAds((s) => s.privacyOptions);
}

/** Ödüllü video hazır mı; hazır olunca bileşeni yeniden çizer. */
export function useRewardedReady(): boolean {
  return useAds((s) => s.rewardedReady);
}

/** SDK başladı mı (banner çizilebilir mi)? */
export function useAdsStarted(): boolean {
  return useAds((s) => s.started);
}
