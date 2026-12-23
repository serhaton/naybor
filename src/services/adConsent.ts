/**
 * Reklam izinleri: önce Google'ın rıza formu (UMP; yalnızca gereken bölgelerde
 * görünür), sonra iOS izleme izni (ATT). Reklam SDK'sını BAŞLATMAZ; onu
 * services/ads.ts yapar.
 *
 *   await askAdConsent()       // soruları sırayla sorar; yanıtlananı bir daha sormaz
 *   await trackingAnswered()   // iOS izleme sorusu yanıtlanana dek bekler (Android'de hemen döner)
 *
 * iOS'ta intro bitince ana ekranda sorulur: App Review (Guideline 2.1, 22 Aralık
 * 2026) 8. seviyeden sonra çıkan pencereyi bulamadı. İzleme sorusu yanıtlanmadan
 * ne reklam istenir ne de ölçüm (Firebase) veri toplar.
 */
import { AppState, Platform, TurboModuleRegistry } from 'react-native';

type Gma = typeof import('react-native-google-mobile-ads');

/** Rıza bilgisi bu sürede gelmezse izleme izni daha fazla bekletilmez (ms). */
const INFO_WAIT_MS = 6_000;
/** Pencere açılamadıysa (uygulama önde değilken istenmişse) yeniden denemeden önce beklenen süre (ms). */
const TRACKING_RETRY_MS = 1_000;
const TRACKING_TRIES = 3;

export interface AdConsent {
  /** Oyuncunun bölgesinde rıza sonradan değiştirilebilmeli mi (ör. AB)? */
  privacyOptions: boolean;
}

let asking: Promise<AdConsent> | null = null;

let markAnswered: () => void;
const answered = new Promise<void>((resolve) => {
  markAnswered = resolve;
});

// eslint-disable-next-line @typescript-eslint/no-require-imports
const tracking = () => require('expo-tracking-transparency') as typeof import('expo-tracking-transparency');

/** Reklam kütüphanesi; yerel modül bu derlemede yoksa null (yüklemeye çalışmak bile hata ekranı açar). */
export function adsLibrary(): Gma | null {
  if (!TurboModuleRegistry.get('RNGoogleMobileAdsModule')) return null;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('react-native-google-mobile-ads') as Gma;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** iOS, izleme penceresini yalnızca uygulama öndeyken açar. */
function whenActive(): Promise<void> {
  if (AppState.currentState === 'active') return Promise.resolve();
  return new Promise((resolve) => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      subscription.remove();
      resolve();
    });
  });
}

/** Rıza formu. `null`: rıza bilgisi alınamadı (ör. internet yok). */
async function askForm(lib: Gma): Promise<AdConsent | null> {
  try {
    const info = await Promise.race([lib.AdsConsent.requestInfoUpdate(), wait(INFO_WAIT_MS)]);
    if (!info) return null;
    const consent = await lib.AdsConsent.loadAndShowConsentFormIfRequired();
    return { privacyOptions: consent.privacyOptionsRequirementStatus === lib.AdsConsentPrivacyOptionsRequirementStatus.REQUIRED };
  } catch {
    return null;
  }
}

/** iOS izleme izni. Yanıtlandıysa (izin ya da ret) true. */
async function askTracking(): Promise<boolean> {
  if (Platform.OS !== 'ios') return true;
  for (let attempt = 0; attempt < TRACKING_TRIES; attempt++) {
    if (attempt > 0) await wait(TRACKING_RETRY_MS);
    await whenActive();
    const result = await tracking()
      .requestTrackingPermissionsAsync()
      .catch(() => null);
    if (result && result.status !== 'undetermined') {
      markAnswered();
      return true;
    }
  }
  return false;
}

/**
 * Soruları sırayla sorar. Aynı anda tek akış çalışır; bir adım tamamlanamadıysa
 * sonraki çağrı yeniden dener. Asla hata fırlatmaz.
 */
export function askAdConsent(): Promise<AdConsent> {
  asking ??= (async () => {
    const lib = adsLibrary();
    const consent = lib ? await askForm(lib) : null;
    const tracked = await askTracking();
    if (!consent || !tracked) asking = null;
    return consent ?? { privacyOptions: false };
  })();
  return asking;
}

/** iOS izleme sorusu yanıtlanınca (ya da önceden yanıtlanmışsa hemen) tamamlanır. */
export function trackingAnswered(): Promise<void> {
  if (Platform.OS !== 'ios') return Promise.resolve();
  tracking()
    .getTrackingPermissionsAsync()
    .then(
      ({ status }) => {
        if (status !== 'undetermined') markAnswered();
      },
      () => undefined,
    );
  return answered;
}
