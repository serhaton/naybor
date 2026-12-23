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
| Ölçüm: Google Analytics for Firebase (`@react-native-firebase/analytics`), Pengolo ile aynı yapı. Oyun kodu yalnızca `track` çağırır; geliştirme ve ekran görüntüsü kipinde toplama kapalı; otomatik ekran raporu kapalı, ekranlar kök yerleşimden gönderilir | Hangi seviyelerin zor olduğu, nerede bırakıldığı, yardım ve reklam kullanımı | `src/services/analytics.ts`, `src/services/analytics.firebase.ts`, `firebase.json` |
| Firebase yapılandırma dosyaları (`firebase/`) depoya girmez | Depo herkese açık | `.gitignore`; dosyalar Firebase konsolundan (proje `naybors-977a5`) |
| GA özel boyut ve metrikleri betikle tanımlanır (GA mülkü 569516799); yeni olay parametresi eklenince betik de güncellenir | Parametreler raporlarda kırılım olsun | `scripts/analytics/ga_definitions.py` |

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
| Geri alma günde 3 hak (yerel gece yarısı yenilenir); öğretici 6 seviyede, Günün Bulmacası'nın alıştırma turunda ve "Reklamları kaldır" sahiplerinde sınırsız. Yıldız için yine sayılır | Kullanıcı kararı (13 Aralık 2026); eskiden ilk 20 seviyede sınırsız, sonra seviye başına 3 | `src/game/helpRights.ts`, `src/engine/scoring.ts` → `HELP` |
| İpucu günde 1 ücretsiz, "Reklamları kaldır" sahiplerine 3 (değişmedi; mağazada vaat edildi). Öğretici 6 seviyede ve alıştırma turunda sınırsız ve günlük hakkı harcamaz | Öğreticide reklam yok | `src/game/helpRights.ts` → `freePerDay` |
| Hak bitince ödüllü reklam o türe +3 hak ekler (ipucu için +3 ipucu, geri alma için +3 geri alma); haklar o günün havuzuna girer, gece yarısı düşer; ipucu kendiliğinden harcanmaz | Kullanıcı kararı (13 Aralık 2026); geri almayla aynı akış | `src/screens/GameScreen.tsx` → `moreUndos`, `confirmHint` |
| Erken uyarı "Otomatik": 1. dünyada çözümsüz hamleden hemen sonra; sonraki dünyalarda, Günün Bulmacası ve Sonsuz modda gecikmeli (çözümsüz yolda 2 hamle daha yapılınca) | Hemen uyarı her hamleyi sınamaya yarıyordu; hiç uyarmamak ise oyuncuyu görünmeyen bir çıkmazda boşuna oynatıyordu (246. seviye geri bildirimi) | `src/store/settings.ts` → `warningMode`, `LATE_WARNING_MOVES` |
| Reklamla gelen +3 geri alma hakkının hepsi oyuncuya kalır (eskiden biri hemen harcanıyordu); üst bilgideki yıldızların yanında isabet yüzdesi görünür | "+3" yazıp 2 hak bırakmak ve yıldızın neden düşmediğinin anlaşılmaması kafa karıştırıyordu | `src/screens/GameScreen.tsx` |
| Günün Bulmacası süre sıralaması: zorluk kademesi başına günlük (yinelenen) Game Center tablosu; süre ilk açılıştan ölçülür ve cihazda saklanır; ana ekranda günün sırası rozeti. Usta zorluğu için 4 başarım | Günlük rekabet ve zor oynayanlara hedef; tek tabloda Kolay kademe hep öne geçerdi | `src/services/dailyRank.ts`, `src/game/dailyLocal.ts`, `modules/game-center` → `loadRank` |
| Eve gönderilen karakterler seviye bitince sayılır (hamle anında değil) | Geri alma sayacı şişirmesin | `src/screens/GameScreen.tsx` |
| Toplam puan = her seviyenin en iyi puanı + Günün Bulmacası puanları; Sonsuz mod katılmaz | Liderlik tablosu şişmesin | `src/game/save.ts` → `totalScore` |
| "Puanı ikiye katla" öğretici seviyelerde ve Sonsuz modda yok | Öğreticide reklam yok; sonsuz modun puanı tabloya girmiyor | `src/screens/GameScreen.tsx` |

## Seviyeler

| Karar | Neden | Değiştirmek için |
|---|---|---|
| Türler erken gelir: Kiki 7, Dürbi 21, Kaya 31, Pofu 41, Puf 61, Zıpzıp 81 (eskiden 9 / 81 / 121 / 161 / 201 / 241); öğretici 8 yerine 6 seviye; dünyalar artık yalnızca boyut ve zorluk belirler | Oyuncu geri bildirimi: ilk 80 seviye iki karakterle geçiyordu, oyun daha en başta sıkıyordu | `src/engine/plan.ts` → `FIRST_LEVEL_OF` |
| "Büyük sayıdan başla" ölçüsü (`greedy`) eklendi; normal seviyelerde en az %50–60, büyük ve zekâ seviyelerinde %80 başarısızlık şartı; ROB hedefleri yükseltildi (1. dünya 35–58, 9. dünya 80–94) | Tahtalar tersten kurulduğu için isteği en büyük olanı almak ilk 120 seviyeyi %85–100 oranında düşünmeden bitiriyordu | `src/engine/metrics.ts`, `src/engine/plan.ts` → `minGreedy` |
| Tek "Zorluk" ayarı, üç kademe: Kolay (hazır çerçevesi), Normal (varsayılan: nokta + yüz ifadesi, çerçeve yok), Usta (nokta ve ifade yok; öğretici seviyelerde Normal gibi davranır). Eski "çerçeveyle göster" anahtarı kalktı, kayıtlar Normal'e geçer | Çerçeve hazır olanı okumadan gösteriyordu; nokta ve gülümsemeyi varsayılan kapatmak ise büyük tahtalarda saymayı angaryaya çevirir ve öğreticiyi bozar, bu yüzden isteğe bağlı | `src/store/settings.ts` → `Assist`, `src/components/board/Board.tsx` |
| Yıldız isabete göre: gereken hamle / yapılan bütün hamleler; %90+ 3, %70+ 2, altı 1 yıldız; ipucu ve kurtarma 1. Yalnızca o denemenin hamleleri sayılır: "Baştan" yıldızı 3'e sıfırlar | Kullanıcı kararı (22 Aralık 2026): baştan başlatınca eski denemenin yıldız kaybı sürmesin | `src/engine/scoring.ts` → `starsFor`, `src/game/session.ts` |
| Pencere ve yıldız girişleri yaysız (kısa büyüme + belirme) | Seviye sonunda art arda zıplayan kart ve yıldızlar göz yoruyordu | `src/components/ui/Sheet.tsx`, `src/screens/GameScreen.tsx` |
| Tek türlü (yalnız Bobo) tahtalarda tuzak olmadığı ölçüldü; ilk 8 seviye bu yüzden hatasız öğretir | Çözücü ölçümü | `scripts/generate-levels.ts` |
| "Derin tuzak" ölçüsü eklendi (çözümsüz ama henüz kimse küsmemiş konum) ve zekâ / büyük seviyelerde en az 1 şartı kondu | Tuzakların çoğu hemen görünen kilitlerdi; zorluk yalnız ROB ile anlamlı çıkmıyordu | `src/engine/metrics.ts`, `src/engine/plan.ts` |
| ROB pencereleri: büyük ve çift numaralı normal seviyelerde 5. dünyadan sonra +4, 3–4. dünyada +2; üst sınır 97 | Derin tuzak şartıyla 55 seviye aralık dışında kalıyordu | `src/engine/plan.ts` |
| Seviye başına 30.000 deneme, ilk uygun aday | Üretim tekrarlanabilir (sabit tohum) | `scripts/generate-levels.ts` |
| Yeni tür icat edilmedi | Yedi tür 360 seviyeyi taşıyor | — |

## Günün Bulmacası ve Sonsuz mod

| Karar | Neden | Değiştirmek için |
|---|---|---|
| Günün Bulmacası cihazda üretilir (tarih tohumu; bütçe süre değil deneme sayısı) | Sunucu yok; aynı tarih her cihazda aynı tahta | `src/engine/daily.ts` |
| Günün Bulmacası'nın günü herkes için aynı anda döner: 21:00 UTC (Türkiye'de gece yarısı). Çark ve ücretsiz ipucu yerel güne göre kalır | Günlük süre tabloları tek bir anda sıfırlanır; aynı tabloda yarışan herkes aynı bulmacayı çözmüş olmalı. Bedeli: başka saat dilimlerinde bulmaca gece yarısında değil, o ana denk gelen yerel saatte değişir | `src/services/clock.ts` (`dailyKey`, `untilNextDaily`) |
| Kadro haftanın gününe göre: pazartesi hafif, pazar en zor | Haftalık ritim | `src/engine/daily.ts` → `DAILY_CASTS` |
| Tanışılmamış tür günlük bulmacada çıkarsa tanışma kartı orada gösterilir | Kuralı bilmeden oynatmamak için | `src/game/tips.ts` → `unmetKinds` |
| Günün Bulmacası'nda ilk çözüm geçerlidir (yıldız, puan, süre, tablo). Çözmeden önce "Baştan" serbest; çözdükten sonra "Tekrar oyna" sayılmayan bir alıştırma turudur | Kullanıcı kararı (5 Aralık 2026): tekrar oynanabilsin ama skor iyileştirilemesin, yoksa çözüm ezberlenir. Reklamlı "ikinci deneme" kaldırıldı | `src/screens/GameScreen.tsx`, `src/screens/DailyScreen.tsx`, `src/game/dailyLocal.ts` |
| Süre, tanışma kartlarının sonuncusu kapanınca başlar ve ilk çözüme kadar ölçülür; çıkıp girmek ya da baştan başlamak sıfırlamaz. Kartlar açıkken sayaç 0:00'da durur. Oyun sırasında üst barda sayaç görünür; alıştırma turunda sayaç yoktur, yerinde "bugünkü skorun belli" notu durur | Baştan başlayıp çözümü ezberleyen süreden kaybeder; kart okumak süreye yazılmasın (kullanıcı kararı 13 Aralık 2026) | `src/screens/GameScreen.tsx` (`DailyTimer`, tanışma kartı `onDone`) |
| Günün Bulmacası 12, Sonsuz mod 60 seviye bitince açılır | Kiki öğrenildikten sonra; görev tanımı | `src/game/unlocks.ts` |
| Bulmaca numarası 1 Aralık 2026 = 1 | Yayından önce de pozitif; ilk gün #1 olsun istenirse yayın tarihine çekilir | `src/game/daily.ts` → `dailyNumber` |
| Günlük hatırlatma: yerel bildirim, her akşam 19:00 (yerel), yalnızca o anın bulmacası çözülmediyse; 7 gün ilerisi kurulur, uygulama her açıldığında yenilenir. Varsayılan kapalı; Günün Bulmacası çözülünce sonuç penceresinde ve Günün Bulmacası ekranında teklif edilir, Ayarlar'dan açılıp kapanır. Dokununca Günün Bulmacası açılır. Push yok | Kullanıcı kararı (13 Aralık 2026); Pengolo'daki altyapı | `src/game/reminderPlan.ts`, `src/services/reminders.ts`, `src/components/game/ReminderOffer.tsx` |
| Günün Bulmacası ekranındaki "Bugün N. sıradasın" rozetine dokununca oyuncunun zorluk kademesindeki günlük süre tablosu bugünün sıralamasıyla açılır | Kullanıcı isteği (13 Aralık 2026) | `src/services/gameCenter.ts` → `showLeaderboard`, `modules/game-center` (`daily`) |

## Reklam, satın alma, puanlama

| Karar | Neden | Değiştirmek için |
|---|---|---|
| iOS'ta rıza formu ve izleme izni intro bitince ana ekranda sorulur; ölçüm yanıtı bekler | App Review 22 Aralık 2026'da 8. seviyeden sonraki pencereyi bulamadı (Guideline 2.1) | `src/services/adConsent.ts` |
| Reklam SDK'sı (Android'de rıza formu da) 8 seviye bitince başlar; ana ekranda, haritada ya da tanışma seviyesi olmayan 10+ seviyede | Intro ve öğreticide soru yok; Kiki kartının üstüne pencere binmesin | `src/services/ads.config.ts`, `src/screens/GameScreen.tsx` |
| Geçiş reklamı: 10. seviyeden önce yok, 3 seviyede bir VE en az 120 sn | Görev tanımı | `src/services/ads.config.ts` |
| Ödül yalnızca reklam sonuna kadar izlenince verilir. İnternet yoksa ödüllü reklam hiç açılmaz ("İnternet bağlantısı yok" denir); reklam yoksa "Şu an gösterecek reklam yok" denir. Teselli hakkı yok | Reklam izlenmeden ödül olmasın (kullanıcı kararı 13 Aralık 2026) | `src/services/ads.ts` → `online`, `src/screens/GameScreen.tsx` → `watch` |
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
