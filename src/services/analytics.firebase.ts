/**
 * Ölçümün Firebase Analytics bağlantısı. Oyun kodu burayı çağırmaz; yalnızca
 * kök yerleşim açılışta `startAnalytics` der, olaylar `services/analytics`
 * üzerinden gelir.
 *
 * Geliştirme derlemesinde (Metro ile çalışırken) ve ekran görüntüsü kipinde
 * toplama kapalıdır: deneme oturumları gerçek oyuncu verisine karışmasın.
 *
 * iOS'ta izleme sorusu yanıtlanana dek hiçbir şey toplanmaz: kendiliğinden
 * toplama firebase.json'da kapalıdır, olaylar yanıtı bekler ve sonra gönderilir.
 */
import { getAnalytics, logEvent, logScreenView, setAnalyticsCollectionEnabled, setUserProperties } from '@react-native-firebase/analytics';

import { SCREENSHOT_MODE } from '@/config';
import { hasNoAds } from '@/data/products';
import { highestUnlocked, totalStars } from '@/game/save';
import { useStore } from '@/services/store';
import { useProgress } from '@/store/progress';
import { useSettings } from '@/store/settings';

import { trackingAnswered } from './adConsent';
import { setAnalyticsBackend, setUserProps, type AnalyticsUserProps } from './analytics';

let started = false;

export function startAnalytics(): void {
  if (started) return;
  started = true;
  try {
    const analytics = getAnalytics();
    const enabled = !__DEV__ && !SCREENSHOT_MODE;
    if (!enabled) {
      void setAnalyticsCollectionEnabled(analytics, false).catch(() => undefined);
      return;
    }
    const ready = trackingAnswered().then(() => setAnalyticsCollectionEnabled(analytics, true));
    setAnalyticsBackend({
      log: (event, params) => ready.then(() => logEvent(analytics, event, params)),
      setUserProps: (props) => ready.then(() => setUserProperties(analytics, props)),
      screen: (name) => ready.then(() => logScreenView(analytics, { screen_name: name, screen_class: name })),
    });
    watchUserProps();
  } catch {
    // Firebase bu derlemede yoksa (ör. eski geliştirme istemcisi) ölçüm sessizce kapalı kalır.
  }
}

/** İlerleme, ayarlar ve satın alma değiştikçe oyuncu özelliklerini günceller (yalnızca değer değiştiğinde). */
function watchUserProps(): void {
  let last = '';
  const sync = () => {
    const save = useProgress.getState().save;
    const settings = useSettings.getState();
    const props: AnalyticsUserProps = {
      max_level: String(highestUnlocked(save)),
      total_stars: String(totalStars(save)),
      best_streak: String(save.bestStreak),
      assist_mode: settings.assist,
      early_warning: settings.earlyWarning,
      color_blind: settings.colorBlind ? '1' : '0',
      no_ads: hasNoAds(useStore.getState().entitlements) ? '1' : '0',
      reminders: settings.reminders ? '1' : '0',
    };
    const key = JSON.stringify(props);
    if (key === last) return;
    last = key;
    setUserProps(props);
  };
  sync();
  useProgress.subscribe(sync);
  useSettings.subscribe(sync);
  useStore.subscribe(sync);
}
