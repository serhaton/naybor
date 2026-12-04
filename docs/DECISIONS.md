# Naybors: verilen kararlar

Görev tanımında açık bırakılan ya da Pengolo'nun kanıtlanmış çözümüyle çelişen her noktada verilen karar, tek satırla. "Değiştirmek için" sütunu kararın kodda nerede durduğunu gösterir.

## Teknoloji ve yapı

| Karar | Neden | Değiştirmek için |
|---|---|---|
| Yığın Pengolo ile aynı: Expo SDK 58, expo-router, zustand + MMKV, Reanimated 4, expo-audio, expo-iap, react-native-google-mobile-ads, kendi Game Center / Play Games modülümüz | Mağazadan geçmiş, çalışan düzen | `package.json`, `app.json` |
| Çizim için Skia yerine `react-native-svg` | Görev tanımı SVG istiyor; aynı çizim kodu web sayfalarında ve simgelerde de kullanılıyor | `src/art/naybor.ts` |
| Simge paketi yok, kendi SVG simgelerimiz | Tek bağımlılık daha az; iki platformda aynı görünüm | `src/components/ui/Icon.tsx` |
| Yazı tipleri Baloo 2 (başlık, sayı) ve Nunito (gövde), derlemeye gömülü | Yuvarlak, sıcak; Türkçe karakterleri tam | `app.json` → `expo-font`, `src/theme/tokens.ts` |
| Karakterlere dokunma ve basılı tutma React Native `Pressable` ile (250 ms) | Dokun / basılı tut / bırak davranışı birebir karşılıyor; gesture-handler kökte kurulu ama karolarda gerekmedi | `src/components/board/Board.tsx` |
| Cihaz dili tek bir genel dinleyiciyle izlenir; `expo-localization`'ın `useLocales` kancası kullanılmaz | Her bileşende ayrı yerel dinleyici açıyor ve kapanan ekranları bellekte tutuyordu (bellek dökümüyle bulundu) | `src/i18n/index.ts` |
| React Compiler kapalı; lint kuralları açık | Pengolo ile aynı | `app.json` → `experiments` |
| Dikey yön kilitli, iPad'de tam ekran | Pengolo ile aynı; yerleşimler yine pencere boyutundan hesaplanır | `app.json` |
| Tema cihazın açık/koyu ayarını izler, ayrı ayar yok | Ayar listesinde istenmedi | `src/theme/index.ts` |
| Git deposu açıldı ama hiçbir şey commit edilmedi | Commit istenmedi; oyun depolarında kişisel hesap kullanılıyor | — |
| `expo` paketi 58.1.1'e yükseltildi (`expo install --fix`) | `expo-doctor` 20/20 geçsin | `package.json` |

## Kimlikler ve adlar

| Karar | Neden | Değiştirmek için |
|---|---|---|
| Paket kimliği `com.serhatonal.naybor` (küçük harf) | Play küçük harf ister; iki mağazada aynı | `app.json`, `src/data/products.ts`, `modules/game-center` |
| Mağaza adları "Naybors: Kaç Komşu?" / "Naybors: Picky Neighbors" | Cihazdaki adla ("Naybors") başlıyor (inceleme dersi) | `src/config.ts`, `docs/store/*.md` |
| Mağaza ve uygulama adı "Naybors" (sonunda s ile); paket kimliği, slug, site adresleri ve kod tanımlayıcıları "naybor" olarak kalır | "Naybor" adı App Store Connect'te alınamadı (kayıt 4 Aralık 2026'da "Naybors" adıyla açıldı, Apple ID 6842786077); kimlikleri değiştirmek gereksiz ve riskli | `app.json` → `name`, `locales/*.json`, `docs/store/*.md` |
| İngilizce karakter adları: Durbi, Rocky (Kaya), Zipzip; diğerleri aynı | Aksansız, okunur | `src/i18n/en.ts` |
| Site `https://serhaton.com/naybor`, dil klasörlü (`/tr`, `/en`) | Diğer oyunlarla aynı barındırma | `src/config.ts`, `docs/` |
| Tek satın alma: `noads` (iOS'ta `com.serhatonal.naybor.noads`) | Görev tanımı | `src/data/products.ts` |

## Kurallar

| Karar | Neden | Değiştirmek için |
|---|---|---|
| Puf, Dürbi'ye saydamdır (Dürbi içinden görür); Puflar birbirini de saymaz | "Kimse onu saymaz" kuralının tutarlı hali | `src/engine/board.ts` → `isCounted` |
| Dürbi'nin ışını kayada biterse o yön her zaman 1 sayar | Kaya sayılır ve arkasını kapatır | `src/engine/board.ts` → `compile` |
| Küsen bir karakter varsa çıkmaz penceresi hemen açılır (başka hazır karakter olsa bile) | Sayım asla artmaz; o konum artık temizlenemez | `src/game/session.ts` → `statusOf` |
| "Sadece N Naybor kalmıştı!" satırı, kalan sayı 3 ya da tahtanın çeyreği kadar azsa çıkar | Yalnızca gerçekten yaklaşmışken söylensin | `src/screens/GameScreen.tsx` |
| Kurtar, yıldız hesabında ipucu gibi sayılır (en çok 1 yıldız) | Çözücü yardımı | `src/engine/scoring.ts` |
| Geri alma ilk 20 seviyede sınırsız ama yıldız için sayılır | 3 yıldız = hiç geri alma yok | `src/engine/scoring.ts` |
| İlk 8 seviyede ipucu ücretsiz ve günlük hakkı harcamaz | Öğreticide reklam yok | `src/screens/GameScreen.tsx` |
| Erken uyarı "Otomatik"te yalnızca 1. ve 2. dünyada; Günün Bulmacası ve Sonsuz modda kapalı | Görev tanımı; sonraki dünyalarda tuzağı fark etmek oyunun kendisi | `src/store/settings.ts` → `earlyWarningOn` |
| Eve gönderilen karakterler seviye bitince sayılır (hamle anında değil) | Geri alma sayacı şişirmesin | `src/screens/GameScreen.tsx` |
| Toplam puan = her seviyenin en iyi puanı + Günün Bulmacası puanları; Sonsuz mod katılmaz | Liderlik tablosu şişmesin | `src/game/save.ts` → `totalScore` |
| "Puanı ikiye katla" öğretici seviyelerde ve Sonsuz modda yok | Öğreticide reklam yok; sonsuz modun puanı tabloya girmiyor | `src/screens/GameScreen.tsx` |

## Seviyeler

| Karar | Neden | Değiştirmek için |
|---|---|---|
| Kaya 4. dünyada (121), Pofu 161, Puf 201, Zıpzıp 241; 2., 8. ve 9. dünyada yeni tür yok | Görev tanımındaki sıra; son iki dünya ustalık | `src/engine/plan.ts` |
| Tek türlü (yalnız Bobo) tahtalarda tuzak olmadığı ölçüldü; ilk 8 seviye bu yüzden hatasız öğretir | Çözücü ölçümü | `scripts/generate-levels.ts` |
| "Derin tuzak" ölçüsü eklendi (çözümsüz ama henüz kimse küsmemiş konum) ve zekâ / büyük seviyelerde en az 1 şartı kondu | Tuzakların çoğu hemen görünen kilitlerdi; zorluk yalnız ROB ile anlamlı çıkmıyordu | `src/engine/metrics.ts`, `src/engine/plan.ts` |
| ROB pencereleri: büyük ve çift numaralı normal seviyelerde 5. dünyadan sonra +4, 3–4. dünyada +2; üst sınır 97 | Derin tuzak şartıyla 55 seviye aralık dışında kalıyordu | `src/engine/plan.ts` |
| Seviye başına 30.000 deneme, ilk uygun aday | Üretim tekrarlanabilir (sabit tohum) | `scripts/generate-levels.ts` |
| Yeni tür icat edilmedi | Yedi tür 360 seviyeyi taşıyor | — |

## Günün Bulmacası ve Sonsuz mod

| Karar | Neden | Değiştirmek için |
|---|---|---|
| Günün Bulmacası cihazda üretilir (tarih tohumu; bütçe süre değil deneme sayısı) | Sunucu yok; aynı tarih her cihazda aynı tahta | `src/engine/daily.ts` |
| Gün, oyuncunun yerel tarihidir | Gece yarısı herkes için kendi saatinde | `src/services/clock.ts` |
| Kadro haftanın gününe göre: pazartesi hafif, pazar en zor | Haftalık ritim | `src/engine/daily.ts` → `DAILY_CASTS` |
| Tanışılmamış tür günlük bulmacada çıkarsa tanışma kartı orada gösterilir | Kuralı bilmeden oynatmamak için | `src/game/tips.ts` → `unmetKinds` |
| Günlükte tek deneme + reklamla bir "ikinci deneme"; geri alma 3 (+3 reklamla), kurtarma reklamla | Görev tanımındaki "ikinci deneme hakkı" | `src/screens/GameScreen.tsx`, `src/game/dailyLocal.ts` |
| Çözüldükten sonra "Tekrar bak" serbest, sonuç kaydedilmez | Merak edene | `src/screens/DailyScreen.tsx` |
| Günün Bulmacası 12, Sonsuz mod 60 seviye bitince açılır | Kiki öğrenildikten sonra; görev tanımı | `src/game/unlocks.ts` |
| Bulmaca numarası 1 Aralık 2026 = 1 | Yayından önce de pozitif; ilk gün #1 olsun istenirse yayın tarihine çekilir | `src/game/daily.ts` → `dailyNumber` |
| Bildirim yok | Görev tanımı; izin istemiyoruz | — |

## Reklam, satın alma, puanlama

| Karar | Neden | Değiştirmek için |
|---|---|---|
| Rıza formu, izleme izni ve reklam SDK'sı 8 seviye bitince başlar; ana ekranda, haritada ya da tanışma seviyesi olmayan 10+ seviyede | Intro ve öğreticide soru yok; Kiki kartının üstüne pencere binmesin | `src/services/ads.config.ts`, `src/screens/GameScreen.tsx` |
| Geçiş reklamı: 10. seviyeden önce yok, 3 seviyede bir VE en az 120 sn | Görev tanımı | `src/services/ads.config.ts` |
| Reklam yoksa: "Şu an gösterecek reklam yok" denir ve (geri alma sınırlıysa) 1 geri alma verilir | Ölü düğme olmasın (inceleme dersi) | `src/screens/GameScreen.tsx` → `watch` |
| Gerçek reklam birimleri boş; boşken Google test birimleri (geliştirme) ya da reklamsız (yayın) | Kimlikler sende | `src/services/ads.config.ts`, `app.json` |
| "Gizlilik seçenekleri" satırı yalnızca rıza formunun gerektiği bölgelerde görünür | UMP kuralı | `src/services/ads.ts` |
| Puanlama isteği "Sonraki"ye basınca, reklamdan önce; istendiyse o geçişte reklam yok | Aynı anda iki pencere olmasın | `src/screens/GameScreen.tsx` → `onNext` |
| Sıfırlama sistemin onay penceresiyle (Alert) | Yıkıcı işlem için yerel görünüm | `src/screens/SettingsScreen.tsx` |

## Kayıt

| Karar | Neden | Değiştirmek için |
|---|---|---|
| Tek sürümlü JSON kayıt (MMKV); bozuksa boş kayıtla toparlanır | Çökme yok | `src/game/save.ts` |
| Bulut: iOS'ta iCloud anahtar-değer deposu, Android'de Play Games kayıtlı oyunlar; birleştirmede en iyi değerler kazanır | Pengolo ile aynı | `src/services/cloud.ts` |
| `epoch` alanı: "İlerlemeyi sıfırla" buluttaki eski kaydı ezer | Sıfırlama geri gelmesin | `src/game/save.ts` → `mergeSaves` |
| Ayarlar ve günlük ipucu sayacı yalnızca cihazda | Cihaza özel tercih | `src/store/settings.ts` |

## Ses ve görsel

| Karar | Neden | Değiştirmek için |
|---|---|---|
| Bütün sesler ve üç müzik döngüsü betikle sentezlendi | Lisans sorunu yok; aynı adla dosya değiştirmek yeter | `scripts/generate-sounds.mjs`, `assets/sounds/` |
| Simge: mavi zeminde karnında 2 yazan Bobo | Küçük boyutta okunuyor | `scripts/make-assets.ts` |
| Intro'nun 4. sahnesi (yanlış sıra) gösterim tahtasıdır | Yalnız Bobo'yla gerçek bir tuzak kurulamıyor | `src/screens/IntroScreen.tsx` |
| Oyun animasyonları sistemin "hareketi azalt" ayarından bağımsız oynar | O ayar açıkken pencereler görünmez kalıyordu (Pengolo dersi) | `app/_layout.tsx` |

## Sınama ve ekran görüntüleri

| Karar | Neden | Değiştirmek için |
|---|---|---|
| Geliştirme sürümünde "kendi kendine oynatma" var (`/dev?from=1&to=360`); çözücünün çözümünü gerçek dokunma yolundan oynar | Simülatörde elle dokunmadan intro → 360 akışını sınamak için; yayın sürümünde etkisiz | `src/services/devDriver.ts`, `app/dev.tsx` |
| Geliştirme sürümü Mac'teki küçük bir dosya sunucusundan rota dinler (uzaktan kumanda) | Özel şemalı bağlantılar iOS'ta onay penceresi açıyor; ekran görüntüsü betiği bununla sahne değiştiriyor | `src/services/devRemote.ts`, `scripts/store-shots.py` |
| `EXPO_PUBLIC_DEV_NO_ADS=1` geliştirmede reklam ve rıza akışını kapatır | Rıza penceresi otomatik oynatmayı durduruyordu | `src/config.ts` |
| Ekran görüntüleri hazır bir örnek ilerlemeyle çekilir (172 seviye, 6 günlük seri); diske yazılmaz | Harita ve albüm dolu görünsün | `src/screens/ShotScreen.tsx` |
| Ham çekimler `docs/screenshots/raw/`, başlıklı sürümler `docs/screenshots/<set>/<dil>/` altında | Mağazaya başlıklı olan yüklenir; ham olan yeniden üretim ve inceleme görseli için | `scripts/store-shots.py` |
| iPhone 6.3" seti 6.9" çekimlerinden küçültülür; Android 7" ve 10" tablet çekimleri aynı emülatörde ekran boyutu değiştirilerek alınır (1200×1920 ve 1600×2560, 320 dpi) | Arayüz aynı; ayrı tablet emülatörü kurulu değil | `scripts/store-shots.py` |
