/**
 * Uygulamanın adı ve kimlikleri: tek yer. Ad mağazada alınmışsa yalnızca burası,
 * app.json ("name") ve locales/*.json değişir.
 */
export const APP_NAME = 'Naybors';

/** Mağazada görünen tam adlar (yalnızca belgelerde ve paylaşım metninde kullanılır). */
export const STORE_NAME = { tr: 'Naybors: Kaç Komşu?', en: 'Naybors: Picky Neighbors' } as const;

/** Sitenin kökü (GitHub Pages, docs/ klasörü). */
export const SITE_URL = 'https://serhaton.com/naybor';

export const SUPPORT_EMAIL = 'serhaton@gmail.com';

/**
 * Mağaza sayfaları. Uygulama yayınlanınca doldurulur; boşken "Bizi puanla"
 * yalnızca sistemin puanlama penceresini dener.
 */
export const STORE_LINKS = {
  /** App Store Connect → App Information → Apple ID (yalnızca rakam). */
  appleId: '6842786077',
  androidPackage: 'com.serhatonal.naybor',
} as const;

/**
 * Ekran görüntüsü modu: mağaza görselleri alınırken açılır
 * (EXPO_PUBLIC_SCREENSHOT_MODE=1). Reklamlar, izin pencereleri ve hata ayıklama
 * katmanları gizlenir; hazır sahneler yüklenir. Yayın derlemesinde tanımsız olmalıdır.
 */
export const SCREENSHOT_MODE = process.env.EXPO_PUBLIC_SCREENSHOT_MODE === '1';

/**
 * Sınama araçları (kendi kendine oynatma, uzaktan kumanda, /dev rotası).
 * Geliştirme sürümünde hep açık; üretim kipinde derlenmiş paketle bellek ve
 * hız ölçmek için EXPO_PUBLIC_DEV_TOOLS=1 ile de açılabilir. Mağaza
 * derlemesinde (eas.json) bu değişken tanımlı değildir, araçlar kapalı kalır.
 */
export const DEV_TOOLS = __DEV__ || process.env.EXPO_PUBLIC_DEV_TOOLS === '1';

/**
 * Yalnızca sınama: reklam SDK'sını ve izin pencerelerini başlatmaz
 * (EXPO_PUBLIC_DEV_NO_ADS=1). Simülatörde dokunmadan akış sınarken yerel
 * pencereler ekranı kapatmasın diye. Yayın sürümünde etkisizdir.
 */
export const DEV_NO_ADS = DEV_TOOLS && process.env.EXPO_PUBLIC_DEV_NO_ADS === '1';
