# Naybors — mağaza incelemelerinden ve yükleme hatalarından çıkan dersler

Önceki dört oyunda (Tersten / Say It Backwards, Oyun Treni / Play Train, Echo Trail, Pengolo) App Review'dan, Google Play'den, yükleme doğrulamasından ve gönderim sonrası düzeltmelerden çıkan **bütün** dersler ve her birinin Naybors'ta nasıl uygulanacağı. Amaç aynı yerlere ikinci kez takılmamak.

**Kaynaklar** (4 Aralık 2026'da okundu):

- `../mobil-yayin-rehberi.md` (yayın rehberi)
- `../sliding-penguens/appstore.md` ("Önceki incelemelerden dersler" tablosu, App Privacy yanıtları, inceleme notları, kontrol listesi) ve o deponun commit geçmişi
- `../echo-trail/store/README.md` ("Lessons from earlier reviews", "Before you submit") ve commit geçmişi
- `../oyun-treni/store/` (inceleme notları, 1.0.1 sürüm notu) ve commit geçmişi; `../tersten-app` commit geçmişi
- Üç projenin Claude bellek notları: `apple-review-lessons`, `ipa-build-and-icloud-entitlement`, `android-port-status`, `echo-trail-ipa-build`, `testflight-build-status`, `web-hosting-serhaton-com`, `github-account-serhaton`

**Okuma biçimi:** her derste dört satır var. **Sorun** ne olduğunu, **Sebep** neden olduğunu, **Çözüm** önceki oyunda ne yapıldığını, **Naybors'ta uygulama** bu projede hangi ayarın, dosyanın ya da denetimin gerektiğini söyler. Naybors'un `app.json` dosyası bu belge yazılırken henüz yoktu; ayar adları Pengolo'nun çalışan `app.json` dosyasından alındı.

> **İlk iş:** Naybors'un kaynak kodu Pengolo'dan uyarlandı ve bu belge yazılırken iki dosyada hâlâ Pengolo'nun değerleri duruyordu: `src/services/ads.config.ts` (Pengolo'nun gerçek AdMob reklam birimleri) ve `src/services/links.ts` (`serhaton.com/sliding-penguens/1.0`). Bkz. ders D-12 ve H-13.

## İçindekiler

- [A. App Store ret sebepleri](#a-app-store-ret-sebepleri) (A-1 … A-22)
- [B. App Store yükleme ve imza](#b-app-store-yükleme-ve-imza) (B-1 … B-13)
- [C. Google Play](#c-google-play) (C-1 … C-17)
- [D. Reklam / AdMob](#d-reklam--admob) (D-1 … D-13)
- [E. Uygulama içi satın alma](#e-uygulama-içi-satın-alma) (E-1 … E-8)
- [F. Game Center / Play Games](#f-game-center--play-games) (F-1 … F-8)
- [G. iCloud ve bulut yedeği](#g-icloud-ve-bulut-yedeği) (G-1 … G-4)
- [H. Derleme ve yayın tuzakları](#h-derleme-ve-yayın-tuzakları) (H-1 … H-16)
- [I. Ekran görüntüleri ve mağaza metinleri](#i-ekran-görüntüleri-ve-mağaza-metinleri) (I-1 … I-14)
- [Özet kontrol tablosu](#özet-kontrol-tablosu)

---

## A. App Store ret sebepleri

### A-1. Kural 2.5.4 — arka planda ses bildirimi

- **Sorun:** Tersten ve Oyun Treni, arka planda ses çalmadıkları hâlde `Info.plist` içinde `UIBackgroundModes: audio` bildirdikleri için reddedildi. Pengolo'da da aynı anahtar kendiliğinden gelmişti.
- **Sebep:** Ses eklentileri bu ayarı varsayılan olarak ekliyor (`expo-audio` eklentisi, Echo Trail'de `react-native-audio-api`). Sen eklemesen de üretilen `Info.plist`'e giriyor.
- **Çözüm:** Eklentide arka plan sesi kapatıldı ve her `prebuild` sonrası `Info.plist` denetlendi.
- **Naybors'ta uygulama:** `app.json` → `plugins` → `["expo-audio", { "enableBackgroundPlayback": false, "microphonePermission": false }]`. Her `prebuild` sonrası: `grep -c UIBackgroundModes ios/Naybors/Info.plist` → `0` dönmeli. IPA içinde de aynı denetim (bkz. RELEASE_CHECKLIST). İnceleme notunda "No background modes: audio plays only in the foreground" cümlesi var.

### A-2. Kural 5.1.1 — kullanılmayan ya da genel izin metinleri

- **Sorun:** Kullanılmayan izinlerin metni (`NSMicrophoneUsageDescription`, `NSFaceIDUsageDescription`) ve genel yazılmış izin metinleri Apple'ın "sık görülen sorunlar" listesinde; Pengolo'da ikisi de eklentilerden kendiliğinden gelmişti.
- **Sebep:** `expo-audio` mikrofon metnini, `expo-secure-store` Face ID metnini varsayılan olarak ekliyor.
- **Çözüm:** `microphonePermission: false`, `faceIDPermission: false`; kalan tek izin (izleme) için amaca özel ve iki dilde metin.
- **Naybors'ta uygulama:** `expo-audio` için `microphonePermission: false`. `expo-secure-store` Naybors'ta yok; eklenirse `faceIDPermission: false` verilmeli. İzleme izni metni `locales/en.json` ve `locales/tr.json` içinde `ios.NSUserTrackingUsageDescription` olarak iki dilde ve amaca özel olmalı ("This lets the ads you see be more relevant. The game works the same either way." ve Türkçesi). Denetim: `grep -E "NSMicrophone|NSFaceID|NSCamera|NSLocation|NSPhotoLibrary|NSContacts|NSMotion" ios/Naybors/Info.plist` boş dönmeli. Yeni bir eklenti eklendiğinde bu satır yeniden çalıştırılır.

### A-3. Kural 2.3.8 — mağaza adı ile cihazdaki ad uyuşmuyor

- **Sorun:** Önceki oyunlarda mağaza adı ile ikonun altında yazan ad birbirine benzemiyordu; ret geldi.
- **Sebep:** Mağaza adı alınmış olduğu için ek alınca cihazdaki ad farklı kaldı.
- **Çözüm:** Mağazada "Ad: Açıklayıcı Ek", cihazda "Ad". İnceleme notunun son satırı bunu söylüyor.
- **Naybors'ta uygulama:** `app.json` → `name: "Naybors"`; `locales/*.json` → `ios.CFBundleDisplayName: "Naybors"`, `android.app_name: "Naybors"`. Mağaza adları "Naybors: Picky Neighbors" / "Naybors: Kaç Komşu?". Mağaza adı değişirse ilk kelime yine "Naybors" kalmalı. Not sonunda: `The Home Screen name is "Naybors", the first word of the store name.`

### A-4. Kural 1.3 — çocuk kategorisi

- **Sorun:** Oyun Treni çocuk kategorisinde gönderildi; Apple önce analiz, reklam, veri paylaşımı ve veri toplama hakkında dört soru sordu, sonra kapısız dış bağlantı ve satın alma yüzünden reddetti.
- **Sebep:** Çocuk kategorisinde üçüncü taraf reklam ve analiz yasak; her dış bağlantı, ayar ve satın alma ebeveyn kapısının arkasında olmalı.
- **Çözüm:** Oyun Treni'ne toplama sorulu ebeveyn kapısı eklendi ve reklam kaldırıldı. Reklamlı oyunlar (Echo Trail, Pengolo) çocuk kategorisine hiç konmadı.
- **Naybors'ta uygulama:** App Store Connect'te **Kids kategorisi ve "Made for Kids" seçilmez**; alt kategoriler Puzzle + Family (Family, Kids değildir). Play'de hedef kitle 13+; "Designed for Families" yok. Gizlilik metni "13 yaş altına yönelik değil" diyor. Anahtar kelimelerde ve görsellerde "kids / çocuk" geçmez (bkz. I-9). İnceleme notu: "Not directed at children under 13; not in the Kids category."

### A-5. Kural 2.1 — bilgi talebi (yedi soru)

- **Sorun:** Apple incelemeyi durdurup şunları istedi: gerçek cihazda ekran kaydı, denenen cihazlar ve işletim sistemi sürümleri, uygulamanın ne olduğu ve kime hitap ettiği, nasıl kullanıldığı, dış servisler, bölgeye göre fark, içerik hakları. Günler kaybedildi.
- **Sebep:** Yanıtlar inceleme notunda yoktu.
- **Çözüm:** Echo Trail ve Pengolo'da yedisi de notta baştan yanıtlandı; rehber bunu dokuz başlıklı bir şablona çevirdi.
- **Naybors'ta uygulama:** `docs/store/app-store.md` bölüm 12'deki not dokuz başlığı sırayla yanıtlıyor. Sahibinin yapacağı iki şey: `[DEVICES AND OS VERSIONS]` satırını doldurmak ve gerçek iPhone'da ekran kaydını çekip App Review Information › Attachment'a eklemek.

### A-6. Kural 2.1 — reklam gelmeyince tepkisiz kalan düğme

- **Sorun:** Echo Trail build 2'de ilk reklam yüklemesi başarısız olunca ya da mağaza yavaş yanıt verince hiç reklam gösterilemiyor, "reklam izle" düğmeleri boşta kalıyordu.
- **Sebep:** Yeni AdMob birimleri uygulama yayınlanana kadar "no fill" döner. Kod reklamı bir kez deniyor ve reklam SDK'sını başlatmak için StoreKit'in yanıtını süresiz bekliyordu.
- **Çözüm:** Build 3: reklam başlatma mağazayı en çok 3 saniye bekler; başarısız yükleme artan aralıklarla yeniden denenir; düğme "aranıyor" / "şu an reklam yok" der; "Sonraki bölüm" reklam SDK'sını hiç beklemez. Pengolo'da reklam yoksa düğme hiç görünmez, yükleme 30 saniyede bir yeniden denenir.
- **Naybors'ta uygulama:** `src/services/ads.ts`: (1) ödüllü reklam hazır değilse +3 geri alma, +3 ipucu, kurtarma, çift puan ve ikinci günlük deneme düğmeleri **gizlenir**; (2) banner yüklenemezse alanı boş bırakır, yerleşim kaymaz; (3) tam ekran reklam hazır değilse bölüm geçişi anında olur; (4) yükleme başarısız olunca yeniden denenir; (5) reklam başlatma `expo-iap` yanıtını en çok 3 saniye bekler. İnceleme notunun 8. başlığı "no fill" durumunu açıklıyor. Deneme: uçak modunda bir bölüm bitir; hiçbir şey takılmamalı.

### A-7. Kural 2.1 — Apple iPad'de de inceliyor

- **Sorun:** Önceki oyunlar iPad Air 11" ve iPhone 17 Pro Max'te incelendi; yalnızca telefonda denenmiş yerleşimler riskliydi.
- **Sebep:** `supportsTablet` açıksa Apple iPad'de de açar.
- **Çözüm:** Pengolo'ya iPad'e özel yerleşim yapıldı (cihaz ölçeği `src/theme/device.ts`); Release derlemesi iPad'de denendi.
- **Naybors'ta uygulama:** `app.json` → `ios.supportsTablet: true`, `ios.requireFullScreen: true`, `orientation: "portrait"`. Gönderimden önce Release derlemesi 11" ve 13" iPad'de (en azından simülatörde, tercihen gerçek cihazda) denenir: tahta, harita, karakter kartı, satın alma ekranı, banner alanı. En büyük iPhone'da da (6.9") denenir.

### A-8. Kural 2.3.3 — ekran görüntüleri uygulamayı kullanım hâlinde göstermeli

- **Sorun:** Apple'ın sık görülen sorunlar listesinde; yalnızca başlık görseli ya da açılış ekranı olan setler reddediliyor.
- **Sebep:** Görseller çalışan uygulamadan alınmamış.
- **Çözüm:** Bütün setler çalışan oyundan betikle çekildi; yüklemeden önce tek tek bakıldı (Echo Trail'de erken alınan çekim yalnızca açılış ekranını göstermişti).
- **Naybors'ta uygulama:** `docs/store/screenshots.md` içindeki altı sahne çalışan oyundan alınır. Üretimden sonra her dosya gözle denetlenir.

### A-9. Kural 2.3.7 — ekran görüntüsünde fiyat

- **Sorun:** Pengolo'nun ilk setinde fiyat gösteren mağaza ekranı vardı.
- **Sebep:** Fiyat ülkeye göre değişir; Apple ekran görüntüsünde, adda ve alt başlıkta fiyat istemez.
- **Çözüm:** Mağaza ekranı setten çıkarıldı (21 Kasım 2026); o ekranın ham görüntüsü yalnızca ürünün inceleme görseli olarak kullanıldı.
- **Naybors'ta uygulama:** Altı sahnenin hiçbiri satın alma ekranı değil. Satın alma ekranının ham görüntüsü yalnızca `noads` ürününün "Review Screenshot" alanına gider. Mağaza metinlerinde ve görsellerde fiyat, "ücretsiz", "indirim" yazmaz.

### A-10. Kural 5.1.1 — gizlilik politikasına uygulamanın içinden de ulaşılmalı

- **Sorun:** Pengolo'da gizlilik politikası yalnızca mağaza sayfasındaydı.
- **Sebep:** Apple politikanın uygulama içinden de kolayca erişilebilir olmasını istiyor.
- **Çözüm:** Ayarlar'a "Gizlilik politikası" satırı ve izin formunun gerektiği bölgelerde "Reklam tercihleri" satırı eklendi (commit `d7136d5`).
- **Naybors'ta uygulama:** Ayarlar'da **Gizlilik politikası** (Safari'de `https://serhaton.com/naybor/<dil>/privacy.html` açar; adres `src/services/links.ts` içinde) ve **Gizlilik seçenekleri** (UMP formunu yeniden açar; yalnızca formun gerektiği bölgelerde görünür). Yayın derlemesinde satıra dokunup doğru sayfanın açıldığını gör.

### A-11. Kural 2.5.19 / 2.1 — geliştirici ekranları yayın sürümünde kalmamalı

- **Sorun:** Pengolo'da `app/dev` altındaki geliştirici rotaları (tanıtım verisi, ikon sahnesi, uzaktan kumanda) yayın sürümünde de açılabiliyordu.
- **Sebep:** Expo Router `app/` altındaki her dosyayı rota yapar; derin bağlantıyla ulaşılabilir.
- **Çözüm:** `app/dev` rotaları yayın sürümünde ana ekrana yönlendirildi; `pengolo://dev/wallet` bağlantısının ana ekrana döndüğü denendi.
- **Naybors'ta uygulama:** `app/dev/` (ya da benzeri) rotalar varsa `_layout.tsx` içinde `if (!__DEV__) return <Redirect href="/" />`. Yayın derlemesinde `naybor://dev/...` bağlantısı ana ekrana dönmeli. Ekran görüntüsü modu, tanıtım verisi ve reklam durumu ekranı da aynı kurala tabi.

### A-12. Kural 2.1 — "yakında" ekranları ve işlevsiz düğmeler

- **Sorun:** Pengolo'da düello lobisinde "Online, çok yakında" kartı, işlevsiz bir Müzik anahtarı ve kullanılmayan bir "soon" ekranı vardı.
- **Sebep:** Apple yarım görünen uygulamayı "tamamlanmamış" sayıyor.
- **Çözüm:** Üçü de kaldırıldı.
- **Naybors'ta uygulama:** Kilitli dünyalar "yakında" değil, "şu bölümü bitirince açılır" der. Sonsuz mod 60. bölümden önce kilitli ve nedenini söyler. Uygulamada "coming soon / yakında" yazan hiçbir ekran, işlevi olmayan hiçbir anahtar bulunmaz. Denetim: `grep -rniE "yakında|coming soon|çok yakında" src app locales` (yalnızca site sayfalarındaki mağaza düğmeleri bu ifadeyi taşır; onlar uygulamanın parçası değil).

### A-13. Reklam içeriği yaş derecesiyle uyuşmalı

- **Sorun:** 4+ derecesindeki oyunda daha yüksek dereceli reklam çıkabilirdi.
- **Sebep:** AdMob varsayılan olarak içerik sınırı koymaz.
- **Çözüm:** Reklam istekleri kodda G ile sınırlandı; AdMob panelinde de uygulamanın "Ad content rating" ayarı G yapıldı.
- **Naybors'ta uygulama:** `src/services/ads.ts` → `setRequestConfiguration({ maxAdContentRating: MaxAdContentRating.G })`, SDK başlatılmadan önce. AdMob paneli → Apps → Naybors (iOS ve Android ayrı ayrı) → Blocking controls → Ad content rating → **G**. `tagForChildDirectedTreatment` ayarlanmaz (oyun çocuklara yönelik değil).

### A-14. İzin pencerelerinin zamanı ve sırası

- **Sorun:** İzleme izni ilk açılışta ya da başka bir kartın üstünde çıkınca hem kullanıcı reddediyor hem inceleyen bağlamı göremiyor. Pengolo'da ana ekrandaki istemler üst üste biniyordu.
- **Sebep:** İstemler sıraya konmamıştı.
- **Çözüm:** Pengolo: izin formu ve izleme izni 3. bölümden sonra, günlük hediye kartının üstünde değil; ana ekran istemleri sıraya kondu (hediye → Game Center → reklam izni).
- **Naybors'ta uygulama:** Sıra kesin: **UMP formu (gereken bölgede) → ATT penceresi → reklam SDK'sının başlatılması**. iOS'ta izinler intro biter bitmez ana ekranda sorulur; reklam SDK'sı 8. bölümden sonra başlar. **22 Aralık 2026 reddi (Guideline 2.1, derleme 4):** pencere 8. bölümden sonra çıktığı için inceleyen bulamadı; not zamanı söylese de yetmedi. İzleme sorusu yanıtlanmadan Firebase Analytics de veri toplamaz (`firebase.json` → `analytics_auto_collection_enabled: false`). Karakter tanışma kartı, bölüm sonu kartı ya da Game Center girişi ekrandayken açılmaz. `react-native-google-mobile-ads` eklentisinde `delayAppMeasurementInit: true`. İnceleme notunun 7. başlığı zamanı söylüyor.

### A-15. App Privacy beyanı gerçeği yansıtmalı

- **Sorun:** Reklam SDK'sı olan uygulamada "Data Not Collected" seçilemez; Pengolo'nun ilk yanıtları eksikti ve 21 Kasım'da SDK'ların kendi gizlilik bildirimlerine göre düzeltildi.
- **Sebep:** Beyan tahminle doldurulmuştu.
- **Çözüm:** `PrivacyInfo.xcprivacy` dosyaları okunup yedi veri türü, amaçları, kimliğe bağlılık ve izleme adım adım yazıldı.
- **Naybors'ta uygulama:** `docs/store/app-store.md` bölüm 9 aynı tabloyu verir. İzleme "Yes" olduğu için ATT penceresi **gösterilmek zorunda**. AdMob SDK'sı her yükseltildiğinde `ios/Pods/Google-Mobile-Ads-SDK/**/PrivacyInfo.xcprivacy` ve `ios/Pods/GoogleUserMessagingPlatform/**/PrivacyInfo.xcprivacy` yeniden okunur. Beyan, gizlilik sayfası ve Play veri güvenliği formu birlikte güncellenir. Yanıtlar girildikten sonra **Publish**'e basılır.

### A-16. İnceleme notu 4000 karakteri aşamaz

- **Sorun:** Pengolo'nun notu sınıra dayandı; 21 Kasım'da kısaltmak gerekti.
- **Sebep:** App Store Connect alanı 4000 karakterle sınırlı.
- **Çözüm:** Not depoda tutuluyor, uzunluğu betikle sayılıyor.
- **Naybors'ta uygulama:** `docs/store/app-store.md` içindeki not 3356 karakter. Cihaz satırı doldurulduktan ve her güncellemede "ne değişti" eklendikten sonra yeniden sayılır: `python3 -c "import sys;print(len(sys.stdin.read().strip()))" < not.txt`.

### A-17. Ekran kaydı ile inceleme notu birbirini tutmalı

- **Sorun:** Pengolo'nun ekran kaydı ilerlemesi olan bir cihazda çekildiği için izleme izni penceresini göstermiyordu; not ise gösterdiğini söylüyordu. Echo Trail'in kaydı reklam göstermiyordu.
- **Sebep:** Kayıt ile not ayrı zamanlarda hazırlandı.
- **Çözüm:** Not gerçeğe göre düzeltildi ("the recording shows no ads", "izleme penceresi kayıtta yok").
- **Naybors'ta uygulama:** Kayıt temiz kurulumdan çekilir ki UMP/ATT pencereleri görünsün. Görünmüyorsa nota bir cümle eklenir. Kayıtta reklam olmayacağı (no fill) notta yazılı.

### A-18. Nottaki arayüz yazıları uygulamadakiyle aynı olmalı

- **Sorun:** Pengolo'nun ürün notları "Restore purchases", "Coin packs", "Most loved" gibi yazıları anıyordu; arayüz değişince not eskidi.
- **Sebep:** Not elle yazılıyor, arayüz ayrı değişiyor.
- **Çözüm:** Kontrol listesine "nottaki yazıları İngilizce arayüzde gör" maddesi eklendi.
- **Naybors'ta uygulama:** Nottaki "Remove Ads", "Restore purchases", "Privacy options", "Privacy policy", "Reset progress" yazıları ve reklam kuralı sayıları (8, 10, 3, 120) her gönderimden önce `locales`/çeviri dosyaları ve `src/services/ads.config.ts` ile karşılaştırılır.

### A-19. Puanlama isteği reklamla aynı geçişte çıkmamalı

- **Sorun:** Puanlama penceresi ile tam ekran reklam aynı bölüm geçişine denk gelebiliyordu.
- **Sebep:** İkisi de "bölüm bitti → sonraki" anına bağlı.
- **Çözüm:** Pengolo: 12. ve 40. bölümden sonra, üç yıldızlı bitirişte `expo-store-review` istenir; o geçişte reklam çıkmaz. Kural `src/game/reviewPolicy.ts` içinde.
- **Naybors'ta uygulama:** `src/game/reviewPolicy.ts` (bölüm eşikleri 12 ve 40, yalnızca 3 yıldızda) ile `src/game/adPolicy.ts` birlikte çalışır: puanlama istenen geçişte tam ekran reklam atlanır. Bilgi: kabloyla kurulan derlemede pencere her seferinde, TestFlight'ta hiç çıkmaz; mağaza sürümünde göstermeye Apple karar verir. Özel "bizi puanla" düğmesi ya da ödül karşılığı puan isteme yok.

### A-20. Ses davranışı notta yazmalı

- **Sorun:** Ses çalan oyunlarda Apple arka plan ve sessiz mod davranışını soruyor (2.5.4 ile bağlantılı).
- **Sebep:** Notta açıklama yoktu.
- **Çözüm:** Pengolo notu: "audio plays only in the foreground, respects the silent switch, and music stays off while another app plays audio." Gerçek cihazda da denendi: reklam sırasında müzik susar, arka plana geçince durur.
- **Naybors'ta uygulama:** `src/services/audio.ts` / `music.ts`: ses kategorisi sessiz anahtarına uyar, başka uygulamadan ses çalarken müzik başlamaz, reklam açılınca müzik durur, uygulama arka plana geçince durur ve dönünce sürer. Gerçek cihazda bu beş durum denenir.

### A-21. Güncelleme notunda "ne değişti" en üstte olmalı

- **Sorun:** Güncellemelerde inceleyen neye bakacağını bilemeyince bütün uygulamayı baştan soruyor.
- **Sebep:** Not ilk sürümden kopyalanıp bırakılıyor.
- **Çözüm:** Oyun Treni 1.0.1 ve Pengolo 1.1.1 notları "WHAT CHANGED" bloğuyla başlar, değişikliğin nerede görüleceğini söyler ve "No new permissions, SDKs, purchases or external links." cümlesiyle biter.
- **Naybors'ta uygulama:** Notun 1. başlığı bunun yeri. Her sürümün notu `docs/store/` altında saklanır.

### A-22. Mağaza sayfası dili ile oyunun dili ayrı şeyler

- **Sorun:** Pengolo 1.1.1'de mağaza sayfası sekiz dile daha çevrildi ama oyun yalnızca İngilizce ve Türkçe.
- **Sebep:** Sayfayı o dilde okuyan kişi oyunu da o dilde bekler; yanıltıcı metin 2.3 kapsamında sorun olur.
- **Çözüm:** Her çevrilen açıklama "arayüz İngilizce ve Türkçe" diyor; inceleme notu bunu belirtiyor. İspanyolca metin hem `es-ES` hem `es-MX` kaydına yüklendi (yoksa Latin Amerika İngilizce görür).
- **Naybors'ta uygulama:** İlk sürümde mağaza sayfası yalnızca İngilizce ve Türkçe. İleride dil eklenirse açıklamaya "The game itself is in English and Turkish" cümlesi konur; nota yazılır.

---

## B. App Store yükleme ve imza

### B-1. ITMS-90683 — eksik izin metni

- **Sorun:** Echo Trail build 1 yüklemede reddedildi: "Missing purpose string: NSMicrophoneUsageDescription".
- **Sebep:** Ses kütüphanesi (`react-native-audio-api`) kayıt arayüzlerini bağlıyor; yükleme doğrulaması, uygulama mikrofonu hiç kullanmasa da metni istiyor.
- **Çözüm:** Eklentide kapatılamadığı için metin eklendi ve inceleme notuna iznin hiç kullanılmadığı yazıldı.
- **Naybors'ta uygulama:** Naybors `expo-audio` kullanıyor ve `microphonePermission: false` Pengolo'da yüklemeden sorunsuz geçti; aynı ayar kullanılır. Yine de yükleme bu hatayı verirse: metni ekle ("Naybors never records audio. This text is required by the audio playback library.") ve inceleme notunun 7. başlığına "Microphone: never used and never requested…" cümlesini koy. Yeni bir yerel kütüphane eklendiğinde ilk yükleme bu gözle izlenir.

### B-2. 409 "Invalid Code Signing Entitlements" — boş CloudKit yetkisi

- **Sorun:** Pengolo build 1'de Transporter: `Validation failed (409) Invalid Code Signing Entitlements … value '' for key 'com.apple.developer.icloud-container-environment'`.
- **Sebep:** `@nauverse/expo-cloud-settings` eklentisi anahtar-değer deposu kimliğinin yanına boş bir CloudKit tanımı ekliyor (`icloud-services: [CloudKit]`, `icloud-container-identifiers: []`).
- **Çözüm:** `plugins/withKvsOnlyICloud.js` bu anahtarları siler; `app.json`'da cloud-settings eklentisinin hem önünde hem arkasında yer alır.
- **Naybors'ta uygulama:** `plugins/withKvsOnlyICloud.js` depoda var. `app.json` → `plugins` sırası: `"./plugins/withKvsOnlyICloud"`, `"@nauverse/expo-cloud-settings"`, `["./plugins/withKvsOnlyICloud", { "pass": 2 }]`. Yüklemeden önce: `codesign -d --entitlements - <Naybors.app>` çıktısında `icloud-services` ve `icloud-container-*` **olmamalı**; yalnızca `com.apple.developer.game-center`, `com.apple.developer.ubiquity-kvstore-identifier` ve standart anahtarlar (application-identifier, team-identifier, get-task-allow=false, …) bulunmalı.

### B-3. 409 "Invalid Signature" — bulut imzası ve "Ö" harfi

- **Sorun:** Oyun Treni'nde Xcode'un bulut yönetimli imzasıyla dışa aktarılan IPA reddedildi: "Invalid Signature … ExpoFileSystem.framework is not properly signed".
- **Sebep:** Ekip/sertifika adı "Serhat Önal". Bulut imzası adı NFD biçiminde (O + U+0308) yazıyor, sertifikada NFC (C3 96) var; imza gereksinimi tutmuyor.
- **Çözüm:** Yerel "iPhone Distribution: Serhat Önal (UL2V6DD422)" sertifikasıyla dışa aktarım: `build/exportOptions-local.plist` (`method: app-store-connect`, `signingStyle: automatic`, `signingCertificate: 2F9FF344B5B9823552B29712040ABA77FFEDC69C`, `teamID: UL2V6DD422`). Sertifika 10 Ağustos 2027'de doluyor.
- **Naybors'ta uygulama:** Aynı plist `build/exportOptions-local.plist` olarak kopyalanır (içeriği RELEASE_CHECKLIST'te). Dışa aktarımdan sonra `codesign --verify --deep --strict --verbose=2 <Naybors.app>` "satisfies its Designated Requirement" demeli. Xcode Organizer'ın "Distribute App → Upload" yolu (bulut imzası) **kullanılmaz**.

### B-4. "Missing Compliance" — şifreleme sorusu

- **Sorun:** Her yüklemede derleme "Missing Compliance" durumunda bekliyor, soru elle yanıtlanıyordu.
- **Sebep:** `Info.plist`'te şifreleme beyanı yoktu.
- **Çözüm:** `ITSAppUsesNonExemptEncryption: false`.
- **Naybors'ta uygulama:** `app.json` → `ios.infoPlist.ITSAppUsesNonExemptEncryption: false`. Denetim: `/usr/libexec/PlistBuddy -c "Print :ITSAppUsesNonExemptEncryption" ios/Naybors/Info.plist` → `false`.

### B-5. Aynı derleme numarası ikinci kez yüklenemez

- **Sorun:** Aynı `buildNumber` ile ikinci yükleme reddedilir.
- **Sebep:** App Store Connect sürüm + derleme numarasını tekil tutar.
- **Çözüm:** Her arşivden önce `ios.buildNumber` artırılıp `prebuild` çalıştırılır.
- **Naybors'ta uygulama:** `app.json` → `ios.buildNumber` (metin, "1", "2", …) ve `android.versionCode` (tam sayı) her yüklemede birlikte artırılır; iki platformda aynı sayıyı tutmak izlemeyi kolaylaştırır. Artırdıktan sonra `prebuild` şart, yoksa eski numara arşive girer.

### B-6. Uygulama adı alınmış olabilir

- **Sorun:** "Echo Trail" ve "Follow the sound" adları alınmıştı; ad kod yazıldıktan sonra değişti. Pengolo'nun adı da sonradan değişti (Kayan Penguenler → Pengolo) ve bundle kimliği, URL şeması, site yolu, ürün öneki peşinden değişti.
- **Sebep:** Ad App Store Connect'te önceden denenmedi. Her dildeki ad ayrı ayrı benzersiz olmalı.
- **Çözüm:** Açıklayıcı ek ("Echo Trail: Sound Maze"); Türkçe ad için yedek belirlendi.
- **Naybors'ta uygulama:** App Store Connect kaydı 4 Aralık 2026'da "Naybors" adıyla açıldı ("Naybor" adı kullanılamadı; Apple ID 6842786077). Mağaza adları "Naybors: Picky Neighbors" (EN) ve "Naybors: Kaç Komşu?" (TR); Play Console'da da ad denenmeli. Yedekler `docs/store/app-store.md` bölüm 1'de. Bundle kimliği `com.serhatonal.naybor` de aynı anda ayrılır.

### B-7. `codesign` anahtar zinciri onayı ister

- **Sorun:** Arka plan kabuğundan dışa aktarım `errSecInternalComponent` verdi.
- **Sebep:** Özel anahtara erişim için anahtar zinciri onayı gerekiyor; arka plan kabuğu pencereyi gösteremiyor.
- **Çözüm:** Kullanıcı dışa aktarımı bir kez kendi Terminal'inde çalıştırıp "Always Allow" dedi; sonraki çalıştırmalar sorunsuz.
- **Naybors'ta uygulama:** İlk `xcodebuild -exportArchive` sahibinin Terminal'inde çalıştırılır. Aynı sertifika Pengolo için zaten onaylandıysa pencere çıkmayabilir.

### B-8. Xcode sürümü ve sertifika sınırı

- **Sorun:** Expo SDK 58, Xcode 26.4 ve üstünü ister. Xcode'un "Manage Certificates → + Apple Distribution" düğmesi "UNIX[No such file or directory]" hatası verdi ve anahtarsız iki sertifika bıraktı; hesap dağıtım sertifikası sınırına dayandı.
- **Sebep:** Anahtar zinciri arama listesinde ölü `eas-build-*.keychain` kayıtları vardı.
- **Çözüm:** Ölü kayıtlar silindi; yeni sertifika üretilmedi, var olan yerel sertifika kullanıldı (B-3).
- **Naybors'ta uygulama:** Yeni dağıtım sertifikası **oluşturma**; var olanı kullan. Mac'te Xcode 27.2 kurulu. Sertifika 10 Ağustos 2027'de yenilenmeli; yenilenince `exportOptions-local.plist` içindeki SHA-1 bütün oyunlarda değişir.

### B-9. Derleme bayrakları arşive sızmamalı

- **Sorun:** `EXPO_PUBLIC_TEST_ADS=1` tanımlıyken alınan arşiv test reklamı, `EXPO_PUBLIC_SCREENSHOT_MODE=1` tanımlıyken alınan arşiv kendi kendine oynayan bölümleri içerir.
- **Sebep:** `EXPO_PUBLIC_*` değişkenleri derleme anında koda gömülür; kabukta ya da `.env` dosyasında unutulmuş bir değer yayına gider.
- **Çözüm:** Arşivden önce değişkenlerin tanımsız olduğu denetlenir.
- **Naybors'ta uygulama:** Arşiv ve `bundleRelease` öncesi: `env | grep EXPO_PUBLIC_` boş dönmeli; depoda `.env*` dosyası varsa içine bakılır. Naybors'ta beklenen bayraklar: `EXPO_PUBLIC_TEST_ADS`, `EXPO_PUBLIC_SCREENSHOT_MODE`.

### B-10. IPA'yı vermeden önce içinden doğrula

- **Sorun:** Hatalar ancak Transporter'da ya da incelemede ortaya çıkıyordu.
- **Sebep:** Üretilen paket denetlenmiyordu.
- **Çözüm:** Üç denetim: imza yetkileri, `Info.plist`, `codesign --verify --deep --strict`.
- **Naybors'ta uygulama:** RELEASE_CHECKLIST'teki "IPA doğrulama" bölümü; hiçbiri atlanmaz.

### B-11. İlk satın alma ürünü ve Game Center kayıtları sürüme eklenmeli

- **Sorun:** Ürün ya da Game Center kaydı oluşturulmuş ama sürüm sayfasına eklenmemişse inceleyen fiyat yerine "—" görür, liderlik tabloları mağazada görünmez.
- **Sebep:** App Store Connect bunları ilk seferde sürümle birlikte incelemeye alır; ekleme elle yapılır.
- **Çözüm:** Kontrol listesine iki ayrı madde eklendi.
- **Naybors'ta uygulama:** 1.0.0 sürüm sayfasında "In-App Purchases and Subscriptions" altında `noads` seçilir; "Game Center" altında 3 liderlik tablosu ve 29 başarım eklenir.

### B-12. TestFlight akışı

- **Sorun:** Dış testçiler için yeni sürüm numarasının ilk derlemesi yaklaşık bir gün beta incelemesinde bekler.
- **Sebep:** Dış test beta incelemesine tabi; iç test değil.
- **Çözüm:** İç grup her derlemeyi otomatik alır; dış gruba `asc builds add-groups --group <kimlik> --submit --confirm` ile gönderilir.
- **Naybors'ta uygulama:** İç test grubu ("IT") otomatik dağıtımla kurulur. Dış test gerekiyorsa sürüm numarasını değiştirmeden derleme numarasını artırmak beklemeyi dakikalara indirir.

### B-13. Ön sipariş ve sürüm zamanlaması

- **Sorun:** Ön siparişteki uygulamada AdMob "no fill" döner; ön sipariş sürerken onaylanan yeni sürüm, ön sipariş verenlere doğrudan gider.
- **Sebep:** Mağaza kaydı canlı değilken AdMob reklam vermez.
- **Çözüm:** Pengolo notu "The app is in pre-order, so AdMob may return no fill" diyor.
- **Naybors'ta uygulama:** Ön sipariş kullanılacaksa notun 8. başlığındaki cümle "the app is in pre-order" olarak güncellenir.

---

## C. Google Play

### C-1. Kişisel hesap: 12 testçi, 14 gün

- **Sorun:** Yeni kişisel geliştirici hesabı, uygulamayı herkese açmadan önce en az 12 testçiyle 14 gün kapalı test yapmak zorunda.
- **Sebep:** Play politikası.
- **Çözüm:** Pengolo'da testçiler erkenden toplandı.
- **Naybors'ta uygulama:** Play Console hesabı aynı kişisel hesap. Kapalı test kanalı ilk AAB ile hemen açılır; 12 testçi e-postası listeye eklenir; 14 günün başlangıcı takvime yazılır. Testçilerin sürümü kurmuş (opt-in) olması gerekir.

### C-2. "App content" beyanları ve "Incomplete advertising ID declaration"

- **Sorun:** Beyanlar eksikken sürüm incelemeye gönderilemedi.
- **Sebep:** AdMob pakete `com.google.android.gms.permission.AD_ID` iznini kendisi ekliyor; reklam kimliği beyanı doldurulmamıştı.
- **Çözüm:** Bütün beyanlar dolduruldu; reklam kimliği beyanı ile veri güvenliği formu tutarlı yapıldı. Beyanlar API'ye kapalı, Console'dan elle girildi.
- **Naybors'ta uygulama:** `docs/store/google-play.md` bölüm 5 her beyanın yanıtını verir: gizlilik politikası, uygulama erişimi, reklam, içerik derecelendirmesi, hedef kitle, reklam kimliği, veri güvenliği.

### C-3. `versionCode` her yüklemede artmalı

- **Sorun:** Aynı `versionCode` ikinci kez yüklenemiyor, başka bir test kanalına bile.
- **Sebep:** Play kuralı.
- **Çözüm:** Her AAB'den önce artırıldı; görünen sürüm adı iki platformda aynı tutuldu.
- **Naybors'ta uygulama:** `app.json` → `android.versionCode`. iOS `buildNumber` ile birlikte artır (B-5).

### C-4. Release derlemesi açılışta çöküyor — R8 keep kuralı

- **Sorun:** Debug'da sorunsuz çalışan Pengolo, Release APK'da açılışta çöktü.
- **Sebep:** AdMob, WorkManager'ın eski bir sürümünü getiriyor; R8 onun Room veritabanı sınıfının kurucusunu siliyor.
- **Çözüm:** `expo-build-properties` ile keep kuralı.
- **Naybors'ta uygulama:** `app.json` → `plugins` → `["expo-build-properties", { "android": { "extraProguardRules": "-keep class * extends androidx.room.RoomDatabase { <init>(); }" } }]`. Mağazaya gidecek derleme **Release olarak gerçek cihazda** açılır; debug derlemesi bu hatayı göstermez.

### C-5. Release lint'i kıran `locales` dosyaları

- **Sorun:** `locales/*.json` içindeki iOS anahtarları (`CFBundleDisplayName`, `NS…UsageDescription`) Android release lint'ini kırdı.
- **Sebep:** Expo düz JSON'daki anahtarları Android `strings.xml`'e de yazıyor; geçersiz kaynak adları lint hatası veriyor.
- **Çözüm:** Dosyalar `{ "ios": { … }, "android": { … } }` biçimine çevrildi.
- **Naybors'ta uygulama:** `locales/en.json` ve `locales/tr.json` bu biçimde (depoda öyle). Yeni anahtar eklerken doğru bölüme yaz: iOS izin metinleri `ios` altına, `app_name` `android` altına.

### C-6. Test satın almaları gerçek para çekebilir

- **Sorun:** Test kanalında olmak satın almayı ücretsiz yapmıyor.
- **Sebep:** Yalnızca "License testing" listesindeki hesaplar test kartı görür.
- **Çözüm:** Testçiler listeye eklendi.
- **Naybors'ta uygulama:** Play Console → Settings → License testing → testçi e-postaları. Satın alma penceresinde "Test card, always approves" yazmıyorsa onaylama.

### C-7. Test sürümünde gerçek reklam = geçersiz trafik

- **Sorun:** Testçilerin gerçek reklam izlemesi, uygulama mağazada yokken gelir oluşturur; AdMob hesabı kapanabilir.
- **Sebep:** Test derlemesi gerçek reklam birimlerini kullanıyor.
- **Çözüm:** Test derlemelerinde Google'ın test birimleri ya da AdMob'da kayıtlı test cihazları. Tersten'de aile cihazları için reklamsız derleme yapılandırması eklendi.
- **Naybors'ta uygulama:** Kapalı test derlemeleri `EXPO_PUBLIC_TEST_ADS=1` ile alınır (test birimleri) **ya da** testçi cihazları AdMob → Settings → Test devices'a eklenir. Üretime gidecek derleme bu bayrak **olmadan** alınır (B-9). İkisini karıştırmamak için AAB dosya adına `-testads` eklenir.

### C-8. Kimlikler baştan küçük harf ve kalıcı

- **Sorun:** Play ürün kimliklerinde büyük harf kabul etmiyor; `pengoloGame` öneki kullanılamadı. Paket adı ilk yüklemeden sonra değiştirilemiyor.
- **Sebep:** Kimlikler iOS'a göre seçilmişti.
- **Çözüm:** Play ürün kimlikleri öneksiz (`noads`, `coins.small`).
- **Naybors'ta uygulama:** Paket adı `com.serhatonal.naybor` (tamamı küçük harf, iki mağazada aynı). Ürün: iOS `com.serhatonal.naybor.noads`, Play `noads`. Eşleme `src/services/store/` içinde platforma göre yapılır. Paket adı ilk AAB yüklenmeden önce sahibince onaylanmalı.

### C-9. Play Games yapılandırması yayınlanmalı, Saved Games açılmalı

- **Sorun:** Giriş ve başarımlar çalışırken Play Games ekranları açılmıyor, bulut yedeği "Sending…"de kalıyordu.
- **Sebep:** Play Games yapılandırması taslaktaydı ve Saved Games kapalıydı.
- **Çözüm:** İkisi de Console'dan açılıp yayınlanınca düzeldi (27 Kasım 2026).
- **Naybors'ta uygulama:** Play Console → Play Games Services → Configuration → **Saved Games: On** → **Publish**. Proje kimliği `app.json` → `["./plugins/withPlayGames", { "projectId": "<kimlik>" }]`.

### C-10. Orta ve düşük sınıf cihazlar

- **Sorun:** Üst sınıf telefonda akıcı olan Pengolo, Galaxy A21'de takılıyordu (boşta ana iş parçacığı %64–94; dokunuştan harekete ~320 ms).
- **Sebep:** Sürekli yeniden çizilen tuvaller, boşta animasyonlar.
- **Çözüm:** Hafif grafik modu (4 GB ve altı bellekli Android'de kendiliğinden açılır), odakta olmayan ekranın animasyonlarının durdurulması; ölçüm %9 ve ~95 ms'ye indi.
- **Naybors'ta uygulama:** Release APK Galaxy A21'de (SM-A215U) denenir: tahtaya dokunuş gecikmesi, harita kaydırma, bölüm sonu animasyonu. Boşta zıplama/gülümseme animasyonları yalnızca odaktaki ekranda çalışır; "hareketi azalt" ayarına uyar.

### C-11. Console uyarıları: edge-to-edge ve yön kısıtı

- **Sorun:** "Deprecated APIs for edge-to-edge" ve "Remove orientation restrictions" uyarıları.
- **Sebep:** İlki çoğunlukla kütüphanelerden; ikincisi Android 16'da geniş ekranlarda yön kilidinin yok sayılmasından.
- **Çözüm:** İkisi de engelleyici değil. Oyun olarak işaretlenen uygulamalar zorunlu döndürmenin dışında tutulur.
- **Naybors'ta uygulama:** `plugins/withAndroidGameCategory.js` uygulamayı `android:appCategory="game"` olarak işaretler; `app.json` → `plugins` listesinde olmalı. Uyarılar okunur, panik yapılmaz.

### C-12. Play API tuzakları

- **Sorun:** (a) Hiç sürüm yokken `fastlane supply` mağaza girişini yükleyemedi. (b) Taslak uygulamada commit "izin yok" dedi. (c) Eski `inappproducts` API'si kapalı. (d) Beyanlar API'ye kapalı. (e) Play Games yapılandırma API'si service account kabul etmiyor. (f) İkon yükleme `gamesconfiguration` API'sinden kaldırılmış. (g) Yeni dil eklemeden önce Play Games projesine o dil eklenmeli.
- **Sebep:** Play API'lerinin kısıtları.
- **Çözüm:** (a) Kendi betiği (`scripts/play/play_listing.py`). (b) Service account'a "Edit and delete draft apps" izni. (c) Yeni ürün API'si (`play_products.py`). (d) Console'dan elle. (e) Sahibinin hesabıyla OAuth. (f) İkonlar Console'dan elle. (g) Önce dil eklenir.
- **Naybors'ta uygulama:** Pengolo'nun `scripts/play/` betikleri paket adı parametresiyle Naybors için de çalışır. Service account anahtarı `~/.android-keys/play-publisher.json` (depo dışı); Naybors uygulamasına Console'dan erişim verilmeli. Başarım ikonları `docs/store/achievement-icons/` altından elle yüklenir.

### C-13. Android'de gereksiz izinler

- **Sorun:** Kütüphaneler pakete kullanılmayan izinler ekliyor (ses kaydı, depolama, pencere üstü çizim).
- **Sebep:** Bağımlılıkların manifest birleştirmesi.
- **Çözüm:** `android.blockedPermissions` ve `allowBackup: false`.
- **Naybors'ta uygulama:** `app.json` → `android.blockedPermissions: ["android.permission.RECORD_AUDIO", "android.permission.READ_EXTERNAL_STORAGE", "android.permission.WRITE_EXTERNAL_STORAGE", "android.permission.SYSTEM_ALERT_WINDOW"]`, `android.allowBackup: false`. Denetim: `aapt2 dump permissions app-release.aab` ya da Play Console'un "App bundle explorer → Permissions" sayfası; beklenen izinler INTERNET, ACCESS_NETWORK_STATE, AD_ID, VIBRATE, BILLING ve reklam SDK'sının birkaç izni.

### C-14. Araç zinciri ayrıntıları

- **Sorun:** `adb` PATH'te değil; brew'deki `avdmanager` çalışmıyor; ilk Android derlemesi ~13 dakika sürüyor.
- **Sebep:** Araç zinciri elle kuruldu.
- **Çözüm:** `JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home`, SDK `~/Library/Android/sdk`; `adb` tam yolla (`~/Library/Android/sdk/platform-tools/adb`); `avdmanager` için `$ANDROID_HOME/cmdline-tools/latest/bin`.
- **Naybors'ta uygulama:** RELEASE_CHECKLIST'teki Android tarifi bu yolları kullanır.

### C-15. Yerel modül hataları görünür olmalı

- **Sorun:** Play Games çağrıları sessizce başarısız oluyordu; neden anlaşılamıyordu.
- **Sebep:** Yerel modül hatayı yutuyordu.
- **Çözüm:** Modül hataları `PenguinPlayGames` etiketiyle logcat'e yazıyor.
- **Naybors'ta uygulama:** `modules/game-center/android` hataları sabit bir etiketle (`NayborPlayGames`) logcat'e yazmalı. Sorun gidermede: `adb logcat -s NayborPlayGames`.

### C-16. Katlanır telefonlar ve kareye yakın ekranlar

- **Sorun:** Galaxy Fold 7'nin iç ekranında Pengolo'nun başlığı Oyna düğmesinin altında kalıyordu.
- **Sebep:** Tablet düzeni kareye yakın oranı hesaba katmıyordu.
- **Çözüm:** İçerik ölçülen alana sığdırıldı.
- **Naybors'ta uygulama:** Tahta ve ana ekran ölçülen alana göre ölçeklenir (sabit yükseklik varsayımı yok). Emülatörde bir katlanır profil (ör. "7.6 Fold-in") ile ana ekran, tahta ve bölüm sonu kartı denenir.

### C-17. Play üretim incelemesi henüz yaşanmadı

- **Sorun:** Rehberdeki Play bölümü kurulum ve kapalı test sürecine dayanıyor; üretim incelemesinden çıkan ders yok.
- **Sebep:** Pengolo Android hâlâ test kanallarında.
- **Çözüm:** —
- **Naybors'ta uygulama:** Üretim incelemesinden bir dönüş gelirse bu belgeye yeni ders olarak eklenir. En olası konular: veri güvenliği formu ile SDK davranışının uyuşmazlığı, hedef kitle beyanı, reklam biçimleri (banner'ın oyun düğmelerine yakınlığı).

---

## D. Reklam / AdMob

### D-1. Yeni reklam birimleri yayına kadar reklam vermez

- **Sorun:** İnceleyen kişi reklam görmez; ekran kaydında da reklam olmaz.
- **Sebep:** AdMob, uygulama mağazada yayınlanıp mağaza kaydına bağlanana kadar "no fill" döner.
- **Çözüm:** Ret sebebi değil; ret sebebi olabilecek şey tepkisiz düğme (A-6). Durum inceleme notuna yazıldı.
- **Naybors'ta uygulama:** Notun 8. başlığı. Kod A-6'daki beş kurala uyar.

### D-2. Reklam başlatma mağazayı beklememeli

- **Sorun:** Echo Trail build 2'de StoreKit yavaşken izleme penceresi ve reklam yüklemesi hiç başlamıyordu.
- **Sebep:** "Reklamsız mı?" yanıtı beklenmeden reklam başlatılmıyordu.
- **Çözüm:** En çok 3 saniye beklenir; sonra reklam akışı başlar, satın alma sonradan öğrenilirse reklamlar kapatılır.
- **Naybors'ta uygulama:** `src/services/ads.ts`: `noads` durumu önce cihazdaki kayıttan (MMKV) okunur, mağaza yanıtı en çok 3 saniye beklenir.

### D-3. `app-ads.txt` alan adının kökünde olmalı

- **Sorun:** Echo Trail'in sitesi `serhaton.github.io/echo-trail` altındaydı; AdMob `app-ads.txt` dosyasını bulamadı.
- **Sebep:** AdMob dosyayı mağaza kaydındaki Marketing URL'nin alan adının kökünde arar; alt klasöre bakmaz.
- **Çözüm:** Site `serhaton.com` alan adına taşındı (Echo Trail 1.0.1); dosya `serhaton.com/app-ads.txt` adresinde, `serhaton.github.io` deposundan yayınlanıyor ve bütün oyunlar için ortak.
- **Naybors'ta uygulama:** Marketing URL `https://serhaton.com/naybor/…`. Kökteki dosyada `google.com, pub-4475107857161348, DIRECT, f08c47fec0942fa0` satırı zaten var; aynı yayıncı kimliği kullanıldığı için yeni satır gerekmez. `docs/app-ads.txt` yalnızca başvuru kopyasıdır. Yayından sonra AdMob → Apps → View all apps → app-ads.txt → "Check for updates" (24 saate kadar sürer).

### D-4. Yayından sonra AdMob'da yapılacaklar

- **Sorun:** Uygulama yayınlandıktan sonra da reklam gelmiyordu.
- **Sebep:** AdMob'daki uygulama, mağaza kaydına bağlanmamıştı; AdMob'un kendi incelemesi bekliyordu.
- **Çözüm:** AdMob → uygulama → "Add store" ile mağaza kaydına bağlandı; AdMob incelemesi beklendi.
- **Naybors'ta uygulama:** Yayın günü: iOS ve Android AdMob uygulamalarını mağaza kayıtlarına bağla; app-ads.txt durumunu denetle; G içerik sınırını (A-13) yeniden gör.

### D-5. Reklam durumunu sahada görebilmek

- **Sorun:** "Reklam neden gelmiyor?" sorusu gerçek cihazda yanıtlanamıyordu.
- **Sebep:** SDK durumu görünmüyordu.
- **Çözüm:** Echo Trail: Ayarlar başlığına uzun basınca gizli "AD STATUS" dökümü (izleme durumu, SDK durumu, her biçimin son yükleme sonucu ve hatası).
- **Naybors'ta uygulama:** Ayarlar'da sürüm numarasına uzun basınca aynı döküm (banner, tam ekran, ödüllü). Yalnızca metin gösterir, hiçbir şeyi değiştirmez; geliştirici menüsü sayılmaz ama yine de inceleme notunda anılmaz ve işlev sunmaz.

### D-6. Geliştirme derlemesinde reklam kapatılamıyor gibi görünür

- **Sorun:** Expo dev-client'ın yüzen dişlisi, ödüllü reklamın sağ üstteki kapatma (✕) düğmesinin üstüne geliyor.
- **Sebep:** Yalnızca geliştirme derlemesine özgü.
- **Çözüm:** Release derlemesinde dişli yok; sorun değil.
- **Naybors'ta uygulama:** Reklam akışı Release derlemesinde denenir; geliştirme derlemesindeki bu görüntü hata olarak kaydedilmez.

### D-7. SKAdNetwork kimlikleri

- **Sorun:** `app.json` yalnızca Google'ın kendi SKAdNetwork kimliğini içeriyordu.
- **Sebep:** Google, reklam ortakları için daha uzun bir liste yayımlıyor; eksikse doluluk düşer.
- **Çözüm:** Echo Trail'de açık madde olarak kaldı; Pengolo'da da yalnızca `cstr6suwn9.skadnetwork` var.
- **Naybors'ta uygulama:** `app.json` → `react-native-google-mobile-ads` → `skAdNetworkItems`: en azından `cstr6suwn9.skadnetwork`; yayından önce Google'ın güncel listesi eklenir (ret sebebi değil, gelir konusu).

### D-8. Reklam sıklığı kuralları tek dosyada ve notla aynı

- **Sorun:** Pengolo'da sıklık üç kez değişti (ilk 10 bölüm/3 bölümde bir → ilk 8 bölüm/2 bölümde bir/65 sn); inceleme notu her seferinde güncellenmek zorunda kaldı.
- **Sebep:** Sayılar hem kodda hem notta.
- **Çözüm:** Sayılar tek dosyada (`ads.config.ts`), kural saf fonksiyonda (`adPolicy.ts`), testli.
- **Naybors'ta uygulama:** `src/services/ads.config.ts` → `interstitial: { freeLevels: 9, everyLevels: 3, minGapMs: 120000 }` (10. bölümden önce yok; en sık 3 tamamlanan bölümde bir **ve** en az 120 sn arayla; yalnızca başarıyla biten bölümden sonraki geçişte). Banner: giriş, öğretici bölümler 1–8, karakter kartları, Ayarlar ve satın alma ekranında yok. Baştan başlatma **hiçbir zaman** reklam göstermez. Bu sayılar değişirse inceleme notu, destek ve gizlilik sayfaları da değişir.

### D-9. İzin akışı: UMP → ATT → SDK

- **Sorun:** İzin alınmadan reklam isteği yapılması hem yasal hem mağaza sorunu.
- **Sebep:** SDK erken başlatılıyor.
- **Çözüm:** Pengolo: izin formu ve izleme izni tamamlanmadan reklam yüklenmez; Ayarlar'da tercihleri yeniden açan satır var.
- **Naybors'ta uygulama:** `src/services/adConsent.ts`: `AdsConsent.requestInfoUpdate()` → `AdsConsent.loadAndShowConsentFormIfRequired()` → iOS'ta `requestTrackingPermissionsAsync()` → `mobileAds().initialize()`. Ayarlar → "Gizlilik seçenekleri" `AdsConsent.showPrivacyOptionsForm()` çağırır ve yalnızca `privacyOptionsRequirementStatus === REQUIRED` iken görünür. AdMob panelinde "Privacy & messaging" altında Avrupa düzenlemeleri mesajı **oluşturulup yayınlanmalı**; yoksa form hiç çıkmaz. Deneme: AdMob'da test cihazı + "debug geography: EEA".

### D-10. Banner oyun düğmelerine yanaşmamalı

- **Sorun:** Önceki oyunlarda banner yoktu; Naybors'ta ilk kez var. AdMob politikası, kazara tıklamaya yol açan yerleşimi (etkileşimli öğelere bitişik banner) geçersiz trafik sayar.
- **Sebep:** Yeni reklam biçimi.
- **Çözüm:** (Önceki ders yok; AdMob yerleşim politikasından.)
- **Naybors'ta uygulama:** Uyarlanabilir banner ekranın en altında, güvenli alanın içinde; üstündeki en yakın düğmeyle (geri al, ipucu) arasında belirgin boşluk; banner alanı sabit yükseklikte ayrılır ki reklam gelince yerleşim zıplamasın. Reklamsız sürümde alan tamamen kalkar.

### D-11. Reklam sırasında oyun durmalı

- **Sorun:** Echo Trail'de reklam dönüşünde eğim kontrolü kayıyordu. Pengolo'nun kontrol listesi, müziğin reklam sırasında susmasını ayrı bir deneme maddesi yaptı.
- **Sebep:** Reklam açılınca oyun durumu dondurulmuyordu.
- **Çözüm:** Echo Trail'de dönüşte durum yeniden alınır; Pengolo'da reklam açılınca müzik susar.
- **Naybors'ta uygulama:** Tam ekran ve ödüllü reklam açılınca müzik durur, bölüm süresi ölçümü (Hızlı Eller başarımı için 15 sn) duraklar; kapanınca sürer.

### D-12. Kopyalanan projede başka oyunun reklam kimlikleri kalmasın

- **Sorun:** Naybors'un `src/services/ads.config.ts` dosyasında (4 Aralık 2026) Pengolo'nun gerçek reklam birimleri duruyor (`…/5702326651`, `…/7346580814`, `…/9234101883`, `…/2205659104`); banner birimi hiç yok.
- **Sebep:** Dosya Pengolo'dan uyarlandı.
- **Çözüm:** —
- **Naybors'ta uygulama:** Naybors için AdMob'da iki uygulama (iOS, Android) ve her biri için üç birim (banner, interstitial, rewarded) oluşturulana kadar gerçek birim alanları **boş** bırakılır ya da Google'ın test birimleri kullanılır. Pengolo'nun kimlikleriyle yayın yapılırsa gelir yanlış uygulamaya yazılır ve politika ihlali sayılabilir. `app.json` → `react-native-google-mobile-ads` → `iosAppId` / `androidAppId` de Naybors'a ait olmalı (geliştirmede Google'ın örnek kimlikleri: iOS `ca-app-pub-3940256099942544~1458002511`, Android `ca-app-pub-3940256099942544~3347511713`). Denetim: `grep -rn "ca-app-pub-4475107857161348" src app.json` çıktısındaki her kimlik AdMob'daki Naybors kayıtlarıyla karşılaştırılır.

### D-13. Ödüllü reklam her zaman oyuncunun seçimi

- **Sorun:** Apple ve Google, ödüllü reklamın kendiliğinden açılmasını ya da ödülün belirsiz olmasını kabul etmez.
- **Sebep:** —
- **Çözüm:** Pengolo ve Echo Trail'de ödüllü video yalnızca düğmeyle, ödülü düğmenin üstünde yazılı olarak açılır; ürün notları bunu açıklar.
- **Naybors'ta uygulama:** Beş ödül (+3 geri alma, +3 ipucu, kurtarma, çift puan, ikinci günlük deneme) düğmede açıkça yazar; video yarıda kapatılırsa ya da internet yoksa ödül verilmez ve bunu söyleyen kısa bir mesaj çıkar. Reklamsız sürümü alan oyuncuda da ödüllü videolar isteğe bağlı kalır; ürün açıklaması ve not bunu söyler.

---

## E. Uygulama içi satın alma

### E-1. Test sürümünde satın alma çalışmıyorsa çoğu zaman hesap eksiktir

- **Sorun:** Ürünler yüklenmiyor, fiyat yerine "—" görünüyor.
- **Sebep:** Paid Apps sözleşmesi, vergi formu ya da banka bilgisi "Active" değil; ya da ürün "Ready to Submit" değil (fiyat, her dilde ad ve açıklama, inceleme ekran görüntüsü eksik).
- **Çözüm:** Hesap işleri tamamlandı; ürünler eksiksiz dolduruldu.
- **Naybors'ta uygulama:** App Store Connect → Business → Paid Apps "Active" (Pengolo için zaten öyleyse Naybors'a da geçerli). `noads` ürünü: fiyat, EN + TR ad ve açıklama, inceleme ekran görüntüsü, inceleme notu (`docs/store/app-store.md` bölüm 11). Play'de ödeme profili ve ürünün "Active" durumu.

### E-2. İlk ürün sürümle birlikte gönderilir

- Bkz. B-11. **Naybors'ta uygulama:** 1.0.0 sürüm sayfasında `noads` seçili olmalı.

### E-3. "Geri yükle" önce mağazayla eşitlenmeli

- **Sorun:** Pengolo'da "Satın alımları geri yükle" yerel kayıt eksikken alınmış ürünü "yok" gösteriyordu.
- **Sebep:** Geri yükleme yalnızca cihazdaki kayda bakıyordu.
- **Çözüm:** Build 9: önce mağazayla eşitlenir (iOS'ta `AppStore.sync`); hesapta ürün yoksa bunu söyleyen ayrı bir mesaj çıkar.
- **Naybors'ta uygulama:** `src/services/store/`: geri yükleme `expo-iap` üzerinden mağazadan güncel satın alımları ister, sonra `noads` hakkını yazar. Üç ayrı sonuç mesajı: "geri yüklendi", "bu hesapta satın alım bulunamadı", "mağazaya ulaşılamadı". Düğme hem Ayarlar'da hem satın alma ekranında.

### E-4. Ürün yüklenemezse uygulama takılmamalı

- **Sorun:** Mağaza yanıt vermeyince satın alma ekranı boş ya da dönen çarkla kalıyordu.
- **Sebep:** Hata durumu tasarlanmamıştı.
- **Çözüm:** Fiyat gelmediyse anlaşılır mesaj; düğme devre dışı; yeniden dene.
- **Naybors'ta uygulama:** Satın alma ekranı: fiyat yüklenene kadar kısa bir "yükleniyor", yüklenemezse "Mağazaya şu an ulaşılamıyor. Daha sonra yeniden dene." ve "Yeniden dene". Uçak modunda denenir.

### E-5. Ürün inceleme görseli ve notu

- **Sorun:** Ürün, inceleme ekran görüntüsü olmadan "Ready to Submit" olmuyor; inceleyen ürünü bulamazsa soruyor.
- **Sebep:** —
- **Çözüm:** Her ürün için "nerede bulunur, ne değiştirir, ne değiştirmez, nasıl doğrulanır, geri yükleme nerede" notu; satın alma ekranının ham görüntüsü.
- **Naybors'ta uygulama:** `docs/store/app-store.md` bölüm 11'deki not. Görsel: satın alma ekranının iPhone ya da iPad görüntüsü (fiyat görünebilir; bu görsel mağaza sayfasında yayınlanmaz).

### E-6. Reklamsız ürünün kapsamı net yazılmalı

- **Sorun:** "Reklamsız" alan oyuncu ödüllü video düğmelerini görünce "reklam hâlâ var" diye yorum yazabilir; Apple da ürünün ne yaptığını sorar.
- **Sebep:** Kapsam belirsiz.
- **Çözüm:** Pengolo ve Echo Trail notları: "Optional rewarded videos remain available… always started by the player."
- **Naybors'ta uygulama:** Ürün açıklaması, satın alma ekranı metni, destek ve koşullar sayfaları aynı cümleyi söyler: banner ve bölüm arası reklam kalkar, günde 3 ücretsiz ipucu gelir, geri alma sınırsız olur, ödüllü videolar isteğe bağlı kalır.

### E-7. Satın almanın satıldığı yer kısıtlı ekranlarda olmamalı

- **Sorun:** Oyun Treni'nde satın alma çocuğa görünmemeliydi (çocuk kategorisi).
- **Sebep:** Çocuk kategorisi kuralı.
- **Çözüm:** Ebeveyn kapısı.
- **Naybors'ta uygulama:** Naybors çocuk kategorisinde olmadığı için ebeveyn kapısı gerekmez. Yine de satın alma teklifi öğretici bölümlerde (1–8) ve bölüm ortasında açılmaz; yalnızca Ayarlar'dan ve reklamla ilgili yerlerdeki sakin bir bağlantıdan.

### E-8. Fiyat gösterimi

- **Sorun:** Pengolo'da fiyatlar iki satıra bölünüyor, kuruşlu görünüyordu.
- **Sebep:** Yerel biçim uzun.
- **Çözüm:** Fiyatlar tek satır; mağazanın verdiği yerelleştirilmiş metin kullanılır.
- **Naybors'ta uygulama:** Fiyat her zaman mağazadan gelen `displayPrice` ile gösterilir; kodda sabit fiyat yazılmaz. Düğme dar ekranda ve Türkçe'de ("Reklamları Kaldır — ₺…") taşmamalı.

---

## F. Game Center / Play Games

### F-1. Giriş penceresi kapatılınca oyun sonsuza dek bekliyordu

- **Sorun:** Pengolo 1.1.0'da Ayarlar'dan Game Center'a giriş yaparken pencere kapatılırsa satır sonsuza dek bekliyordu.
- **Sebep:** Giriş çağrısının zaman aşımı yoktu; pencere kapatılınca geri çağrı gelmiyor.
- **Çözüm:** 1.1.1: giriş çağrısı en çok 6 saniye bekler; satır "Giriş yapılıyor…" gösterir ve her durumda toparlanır; Ayarlar'dan dönüşte durum yenilenir.
- **Naybors'ta uygulama:** `src/services/gameCenter.ts`: giriş 6 saniyelik zaman aşımıyla sarılır; uygulama ön plana dönünce durum yeniden sorulur.

### F-2. Giriş hiçbir zaman zorunlu değil

- **Sorun:** Girişi zorlayan ya da her açılışta soran oyun hem rahatsız eder hem "hesap gerekiyor" izlenimi verir.
- **Sebep:** —
- **Çözüm:** Pengolo: giriş istemi sıraya kondu; oyun girişsiz tam çalışır; Game Center açılamazsa kısa bir not gösterilir.
- **Naybors'ta uygulama:** Giriş istemi öğretici bölümlerden sonra en çok bir kez çıkar; reddedilirse yalnızca Ayarlar'dan yeniden denenir. Liderlik tablosu düğmesine girişsiz basılırsa kısa bir açıklama gösterilir. İnceleme notu: "Game Center sign-in is optional and never forced."

### F-3. Oyuncu adı boş gelebilir

- **Sorun:** Ayarlar'da oyuncu adı yerine boş satır.
- **Sebep:** Hizmet adı her zaman döndürmüyor.
- **Çözüm:** Ad yoksa "Giriş yapıldı" yazılır.
- **Naybors'ta uygulama:** Aynı yedek metin iki dilde.

### F-4. Game Center kayıtları sürüme eklenmeli; yetki açık olmalı

- **Sorun:** Kayıtlar oluşturuldu ama App Store'da görünmedi.
- **Sebep:** Sürüm sayfasına eklenmemişti (B-11). Ayrıca yetki olmadan giriş çalışmaz.
- **Çözüm:** Kayıtlar `asc` aracıyla oluşturuldu (`scripts/appstore/game_center.py`), sonraki sürüme eklendi.
- **Naybors'ta uygulama:** `app.json` → `ios.entitlements["com.apple.developer.game-center"]: true`. Kimlikler ve metinler `docs/store/game-services.md`. 3 tablo + 29 başarım 1.0.0 sürümüne eklenir.

### F-5. Play Games: yayın, Saved Games, OAuth, ikonlar

- Bkz. C-9 ve C-12. **Naybors'ta uygulama:** ayrı Cloud projesi; OAuth istemci dosyaları `~/.android-keys/` altında; ikonlar elle.

### F-6. Başarım bildirimi işe yaramalı

- **Sorun:** Başarım bildirimine dokununca hiçbir şey olmuyordu.
- **Sebep:** —
- **Çözüm:** Pengolo: bildirime dokununca başarımlar ekranı açılır.
- **Naybors'ta uygulama:** Oyun içi başarım bildirimi dokunulabilir; girişliyse Game Center / Play Games başarım ekranını, değilse oyun içi listeyi açar.

### F-7. Skorlar ve başarımlar çevrimdışı kazanılırsa sonra gönderilmeli

- **Sorun:** Oyun internetsiz oynanıyor; o sırada kazanılan başarım kaybolabilir.
- **Sebep:** Gönderim anlık yapılıyordu.
- **Çözüm:** Pengolo'da başarım eşitleme katmanı: yerel kayıt esas, hizmete gönderim sonradan yinelenir.
- **Naybors'ta uygulama:** `src/services/achievementSync.ts`: başarımlar ve en iyi skorlar önce cihazda saklanır; giriş yapıldığında ve uygulama açıldığında bekleyenler gönderilir. Günlük seri saat değişikliğiyle şişirilemez (`src/services/clock.ts`).

### F-8. Kimlikler iki platformda aynı adla tutulmalı

- **Sorun:** Play Games kendi kimliklerini (`CgkI…`) üretir; Game Center kimlikleri serbest metindir. Eşleme dağınık kalınca hata çıkıyor.
- **Sebep:** —
- **Çözüm:** Pengolo: 21 kimlik betikle oluşturuldu ve tek yapılandırma dosyasına yazıldı.
- **Naybors'ta uygulama:** Mantıksal kimlikler `nb_ach_*` ve `nb_lb_*` (liste `docs/store/game-services.md`). Game Center'da aynen kullanılır; Play Games'in ürettiği kimlikler `src/services/playGames.config.ts` içinde bu adlara eşlenir.

---

## G. iCloud ve bulut yedeği

### G-1. Boş CloudKit yetkisi

- Bkz. B-2. **Naybors'ta uygulama:** `plugins/withKvsOnlyICloud.js`, iki geçiş; `codesign` denetimi.

### G-2. Yalnızca anahtar-değer deposu

- **Sorun:** iCloud Documents ya da CloudKit kullanmak kapsayıcı, ek yetki ve ek inceleme sorusu getirir.
- **Sebep:** —
- **Çözüm:** Pengolo yalnızca `NSUbiquitousKeyValueStore` kullanıyor; inceleme notunda "We cannot access this data" cümlesi var.
- **Naybors'ta uygulama:** İlerleme tek bir sıkıştırılmış kayıt olarak anahtar-değer deposuna yazılır (`src/services/icloudKVS.ts`); toplam sınır 1 MB, anahtar başına 1 MB. 360 bölümün yıldız ve puanı bu sınırın çok altında kalmalı; kayıt boyutu testle denetlenir. iCloud kapalıysa oyun aynı çalışır.

### G-3. Birleştirme: iki cihaz, bir hesap

- **Sorun:** Aynı hesaba bağlı iki cihazın ilerlemesi birbirini ezebilir.
- **Sebep:** "Son yazan kazanır" ilerleme kaybettirir.
- **Çözüm:** Pengolo'da cüzdan için cihaz başına belge ve aynı işlemi iki kez saymayan bir işlem defteri tasarlandı; ilerleme alan alan birleştirilir.
- **Naybors'ta uygulama:** Bulut kaydı gelince bölüm bölüm en iyi değer alınır; "İlerlemeyi sıfırla" bir sıfırlama damgası yazar ki eski kayıt başka cihazdan geri gelmesin. Naybors'ta para birimi olmadığı için işlem defteri gerekmez.

### G-4. Android karşılığı: Play Games kayıtlı oyunlar

- **Sorun:** Saved Games kapalıyken yedek "gönderiliyor"da kalıyordu (C-9). Ayrıca Android'in kendi otomatik yedeği ilerlemeyi başka cihaza taşıyıp birleştirmeyi karıştırabilir.
- **Sebep:** —
- **Çözüm:** Saved Games açıldı; `allowBackup: false`.
- **Naybors'ta uygulama:** `src/services/playGamesCloud.ts`; `app.json` → `android.allowBackup: false`. Play Games'e giriş yoksa yedek yok; Ayarlar'daki yedek satırı bunu açıkça söyler. Destek ve gizlilik sayfaları iki platformu ayrı anlatır (Pengolo'da 27 Kasım'da sayfalar Android'i kapsayacak biçimde güncellenmişti).

---

## H. Derleme ve yayın tuzakları

### H-1. `prebuild` sırası: iOS ve Android aynı anda çalıştırılmaz

- **Sorun:** İki `expo prebuild --clean` aynı anda çalışınca biri diğerinin dosyalarını okurken çöktü.
- **Sebep:** İkisi de aynı ara dosyalara dokunuyor.
- **Çözüm:** `prebuild`'ler sırayla, derlemeler paralel.
- **Naybors'ta uygulama:** Önce `npx expo prebuild --platform ios --clean`, bitince `npx expo prebuild --platform android --clean`. Sonra `xcodebuild` ve `gradlew` aynı anda çalışabilir.

### H-2. `prebuild` `package.json`'ı değiştirir

- **Sorun:** Oyun Treni'nde `prebuild` `package.json` içindeki `"ios"` betiğini yeniden yazdı.
- **Sebep:** Expo, betikleri `expo run:*` biçimine çevirir.
- **Çözüm:** `git checkout package.json`.
- **Naybors'ta uygulama:** `package.json` betikleri zaten `expo run:ios` / `expo run:android` biçiminde; yine de `prebuild` sonrası `git diff package.json` ile bak.

### H-3. Her `prebuild` sonrası üretilen dosyaları denetle

- **Sorun:** Eklenti ayarı doğru olsa da bir bağımlılık güncellemesi `UIBackgroundModes` ya da izin metnini geri getirebilir.
- **Sebep:** `ios/` ve `android/` her seferinde yeniden üretilir.
- **Çözüm:** Denetim `prebuild`'in parçası sayılır.
- **Naybors'ta uygulama:** RELEASE_CHECKLIST'teki "prebuild sonrası" blok (Info.plist, yetkiler, AndroidManifest).

### H-4. `build/` klasörü araçları şaşırtır ve depoya girmemeli

- **Sorun:** `build/sim` varken `tsc` ve lint oradaki kaynakları da taradı; Pengolo'da modülün Gradle çıktıları yanlışlıkla depoya girdi (commit `d9a8924` ile çıkarıldı).
- **Sebep:** Yok sayma kuralları eksikti.
- **Çözüm:** `.gitignore`: `/build`, `/ios`, `/android`, modül derleme çıktıları. Test yapılandırmasında `/build/`, `/ios/`, `/android/` yok sayılır.
- **Naybors'ta uygulama:** `package.json` → `jest.testPathIgnorePatterns` zaten bunları içeriyor. Depo açılınca `.gitignore`'a `/build/`, `/ios/`, `/android/`, `modules/**/android/build/`, `*.jks`, `*.ipa`, `*.aab`, `.env*` eklenir; `tsconfig.json` → `exclude: ["build", "ios", "android"]`.

### H-5. Geçici derleme hatası: "Scanning for @ExpoModule classes didn't complete"

- **Sorun:** `xcodebuild` bu hatayla durdu.
- **Sebep:** Geçici.
- **Çözüm:** Yeniden derle.
- **Naybors'ta uygulama:** Bir kez yeniden dene; yinelenirse `ios/build` ve DerivedData temizlenir.

### H-6. Xcode 27'de Simulator.app yok

- **Sorun:** Simülatör penceresi bulunamadı.
- **Sebep:** Xcode 27'de pencere `Xcode.app/Contents/Applications/DeviceHub.app`.
- **Çözüm:** O uygulama açılır.
- **Naybors'ta uygulama:** Simülatör derlemesi: `xcodebuild -workspace ios/Naybors.xcworkspace -scheme Naybors -configuration Release -sdk iphonesimulator -derivedDataPath build/sim` (Metro gerekmez).

### H-7. Gizli anahtarlar depoda durmaz

- **Sorun:** İmza anahtarı, service account dosyası ve şifreler depoya girerse geri alınamaz.
- **Sebep:** —
- **Çözüm:** Yükleme anahtarı `~/.android-keys/`, şifreler `~/.gradle/gradle.properties`, service account `~/.android-keys/play-publisher.json`.
- **Naybors'ta uygulama:** `~/.android-keys/naybor-upload.jks`; `~/.gradle/gradle.properties` içinde `NAYBOR_UPLOAD_STORE_FILE`, `NAYBOR_UPLOAD_KEY_ALIAS`, `NAYBOR_UPLOAD_STORE_PASSWORD`, `NAYBOR_UPLOAD_KEY_PASSWORD`; `plugins/withReleaseSigning.js` bağlar. Bu değerler yoksa release derlemesi debug anahtarıyla imzalanır ve Play'e yüklenemez. Play App Signing açık; yükleme anahtarının yedeği alınır.

### H-8. Git ve GitHub kişisel hesapla

- **Sorun:** Makinenin genel git kimliği iş e-postası; herkese açık depoda görünmemeli. Etkin `gh` hesabının oyun depolarına yazma izni yok.
- **Sebep:** İki hesap aynı makinede.
- **Çözüm:** Depo yerelinde `user.email serhaton@gmail.com`; `gh` için `GH_TOKEN=$(gh auth token --user serhaton) gh …`; etkin hesap değiştirilmez.
- **Naybors'ta uygulama:** Naybors henüz git deposu değil. Depo açılınca ilk iş: `git config user.name "Serhat Önal"`, `git config user.email serhaton@gmail.com`. GitHub Pages `serhaton` hesabındaki depodan, `docs/` klasöründen yayınlanır.

### H-9. Site yolu değişirse uygulama yeni derleme ister

- **Sorun:** Echo Trail'in adresleri `serhaton.github.io`'dan `serhaton.com`'a taşınınca 1.0.1 çıkarmak gerekti; Pengolo'da site yolu (`/sliding-penguens/1.0/` mi `/pengolo` mu) belirsiz kaldı.
- **Sebep:** Gizlilik bağlantısı uygulamaya gömülü; mağaza adresleri de aynı yolu kullanıyor.
- **Çözüm:** Adres tek dosyada (`src/services/links.ts`); yol kalıcı seçildi.
- **Naybors'ta uygulama:** Kalıcı yol baştan sabit: `https://serhaton.com/naybor/<tr|en>/…`, sürüm numarası klasörü yok. `links.ts` içindeki `SITE` bu adrese çevrilmeli (H-13). Sayfa adları (`privacy.html`, `support.html`, `terms.html`) değiştirilmez.

### H-10. Stil dosyası önbelleği

- **Sorun:** Pengolo sitesinde stil değişikliği tarayıcı önbelleği yüzünden görünmedi.
- **Sebep:** GitHub Pages CSS'i önbelleğe alıyor.
- **Çözüm:** Bağlantıya sürüm etiketi (`style.css?v=…`).
- **Naybors'ta uygulama:** `docs/assets/style.css` önemli biçimde değişirse sayfalardaki bağlantıya `?v=2` gibi bir etiket eklenir (sekiz sayfa + kök sayfa).

### H-11. Sürüm numarası uygulamada görünsün

- **Sorun:** Testçi geri bildirimlerinde hangi derlemenin denendiği anlaşılmıyordu.
- **Sebep:** —
- **Çözüm:** Pengolo ve Tersten: sürüm ve derleme numarası Ayarlar'ın altında.
- **Naybors'ta uygulama:** `src/services/appVersion.ts`; Ayarlar'ın en altında "1.0.0 (1)". Destek sayfası oyuncudan bu numarayı ister.

### H-12. Yeni yerel kod yeni derleme ister

- **Sorun:** Yalnızca JS değişikliği sanılan bir düzeltme, yerel modül değiştiği için önceki pakette yoktu (Pengolo Android derleme 11).
- **Sebep:** Yerel modül ve eklenti değişiklikleri `prebuild` + tam derleme ister.
- **Çözüm:** Hangi değişikliğin hangi derlemede olduğu commit mesajına yazıldı.
- **Naybors'ta uygulama:** `plugins/`, `modules/` ya da `app.json` değişince iki platform da yeniden `prebuild` edilip derlenir.

### H-13. Kopyalanan projede eski oyunun izleri

- **Sorun:** Naybors'un `src/services/links.ts` dosyasında `SITE = 'https://serhaton.com/sliding-penguens/1.0'` duruyor; reklam yapılandırması için bkz. D-12. Pengolo'nun ad değişikliğinde de eski adın hiçbir yerde kalmaması istenmişti.
- **Sebep:** Dosyalar Pengolo'dan uyarlandı.
- **Çözüm:** —
- **Naybors'ta uygulama:** Gönderimden önce: `grep -rniE "pengolo|penguin|penguen|sliding-penguens|echotrail|oyuntreni" src app plugins modules locales app.json` boş dönmeli (yorum satırları dahil temizlenir; logcat etiketi `NayborPlayGames`).

### H-14. Hareketi azalt ve yazı boyutu

- **Sorun:** Pengolo'da sistemin "hareketi azalt" ayarı animasyonları beklenmedik biçimde kapattı; Tersten'de sistem yazı boyutu yerleşimi bozdu.
- **Sebep:** Varsayılan davranış oyuna uymuyor.
- **Çözüm:** Pengolo: `ReducedMotionConfig` ile animasyonlar sistem ayarından bağımsız yönetildi. Tersten 1.1: yazılar sistem yazı boyutunu izlemiyor.
- **Naybors'ta uygulama:** Oynanış için gerekli animasyonlar (eve gitme, uyuma) kısaltılmış hâlde çalışır; süs animasyonları "hareketi azalt" açıkken kapanır. Yazı ölçeği üst sınırla sınırlandırılır (`maxFontSizeMultiplier`), en büyük ayarda tahta ve düğmeler taşmamalı.

### H-15. İlk açılış tanıtımı atlanabilir ve yeniden izlenebilir olmalı

- **Sorun:** TestFlight geri bildirimi: oyuncular özellikleri bulamıyordu; tanıtım eklendi ama inceleyen için engel olmamalı.
- **Sebep:** —
- **Çözüm:** Pengolo: sekiz sayfalık tanıtım, "Skip" ile atlanır, Ayarlar'dan yeniden izlenir; inceleme notu "tap Skip to pass it" der.
- **Naybors'ta uygulama:** Giriş ve karakter kartları atlanabilir; Albüm'den yeniden okunur. Notun 4. başlığı öğretici bölümleri anlatır.

### H-16. Hesap işleri kod kadar zaman alır

- **Sorun:** Apple'da sözleşme, vergi ve banka; Play'de kimlik doğrulama, ödeme profili ve testçi kuralı günler sürdü.
- **Sebep:** —
- **Çözüm:** Bu işler koddan önce başlatıldı.
- **Naybors'ta uygulama:** Hesaplar hazır (Pengolo için kuruldu). Naybors'a özgü olanlar: App Store Connect kaydı, Play Console kaydı, AdMob'da iki uygulama ve altı birim, Play Games Cloud projesi, yükleme anahtarı.

---

## I. Ekran görüntüleri ve mağaza metinleri

### I-1. Fiyat yok (2.3.7)

- Bkz. A-9. **Naybors'ta uygulama:** satın alma ekranı sette yok.

### I-2. Çalışan uygulamadan (2.3.3)

- Bkz. A-8. **Naybors'ta uygulama:** altı sahne, hepsi oyun içi.

### I-3. Ad uyumu (2.3.8) ve ad benzersizliği

- Bkz. A-3 ve B-6.

### I-4. Başlıklarda uygulama adı olmasın

- **Sorun:** Echo Trail'in adı değişince ekran görüntüsü başlıkları yeniden üretilmek zorunda kalacaktı.
- **Sebep:** Başlıklarda ad geçiyordu.
- **Çözüm:** Başlıklar adı içermiyor.
- **Naybors'ta uygulama:** `docs/store/screenshots.md` içindeki 12 başlığın hiçbirinde "Naybors" yok.

### I-5. Saydamlık ve biçim

- **Sorun:** Alfa kanallı PNG reddedilir.
- **Sebep:** Apple ve Play (ekran görüntüsü, feature graphic) saydamlık kabul etmez.
- **Çözüm:** Görseller RGB olarak kaydedildi.
- **Naybors'ta uygulama:** Üretim betiği `convert("RGB")` ile kaydeder. Denetim: `sips -g hasAlpha docs/screenshots/**/*.png` → hepsi `no`.

### I-6. Türkçe ekler aramada eşleşmez

- **Sorun:** Türkçe adda "Penguen Bulmacası" yazınca "bulmaca" araması eşleşmedi.
- **Sebep:** Apple Türkçe ekleri ayıramıyor.
- **Çözüm:** "Penguen Bulmaca Oyunu": kelimeler yalın.
- **Naybors'ta uygulama:** Türkçe alt başlık "Zeka ve mantık bulmaca oyunu"; anahtar kelimeler yalın hâlde ("sayı", "sayma", "oyunlar", "oyunları" ayrı ayrı).

### I-7. Anahtar kelimelerde tekrar ve boşluk

- **Sorun:** Adda geçen kelimeyi anahtar kelimelere yazmak 100 karakteri boşa harcar.
- **Sebep:** Apple ad, alt başlık ve anahtar kelimeleri kendisi birleştirir.
- **Çözüm:** Tekrar yok, virgülden sonra boşluk yok.
- **Naybors'ta uygulama:** Betik denetledi (EN 96, TR 97 karakter; tekrar yok).

### I-8. Açıklama aramada sayılmaz; ilk paragraf ikna içindir

- **Sorun:** Anahtar kelimeleri açıklamaya doldurmak işe yaramıyor.
- **Sebep:** Apple açıklamayı aramada kullanmıyor (Play kullanıyor).
- **Çözüm:** "Devamı"ndan önce görünen ilk paragraf oyunun ne olduğunu ve en çok aranan özellikleri söyler.
- **Naybors'ta uygulama:** İlk satır slogan, ikinci paragraf kural. Play açıklaması aynı metin, Apple'a özgü satırlar olmadan.

### I-9. "kids / çocuk" kelimeleri kullanılmaz

- **Sorun:** Çocuk kategorisinde olmayan oyunun metninde "çocuklar için" yazması Apple'da 1.3 / 2.3, Play'de Families sorusu açar.
- **Sebep:** —
- **Çözüm:** Pengolo anahtar kelimelerinden "kids" ve "çocuk" bilerek çıkarıldı.
- **Naybors'ta uygulama:** Mağaza metinleri, anahtar kelimeler, görseller ve site "çocuklar için" demez; "aile" / "family" kullanılabilir.

### I-10. Tanıtım metni sürüm göndermeden değişir

- **Sorun:** —
- **Sebep:** Promotional Text, yeni sürüm göndermeden değiştirilebilen tek metin alanı.
- **Çözüm:** Duyurular oraya yazılır.
- **Naybors'ta uygulama:** `docs/store/app-store.md` bölüm 2; günlük bulmaca etkinlikleri ve yeni dünya duyuruları için kullanılır.

### I-11. Mağaza metinleri depoda, uzunlukları betikle

- **Sorun:** Panelde yazılan metin kaybolur, sınır aşımı son anda fark edilir.
- **Sebep:** —
- **Çözüm:** Pengolo: `scripts/appstore/metadata/<dil>.json` + `metadata.py --check`; Echo Trail: `scripts/check-store-text.py`.
- **Naybors'ta uygulama:** Metinler `docs/store/*.md` içinde, her sınırlı alanın yanında sayısı yazılı. Metin değişince sayı yeniden hesaplanır. Dikkat: Pengolo'da `appstore.md` ile `metadata/tr.json` arasında Türkçe ad farklı kalmış ("Penguen Bulmaca Oyunu" / "Penguen Bulmacası"); **tek kaynak** kuralı Naybors'ta `docs/store/` klasörüdür.

### I-12. Header ve Search Results görselleri (2.3.14)

- **Sorun:** Ekim 2026'da gelen yeni görsel alanları için ayrı kural var.
- **Sebep:** Kural 2.3.14: içerik uygulamayla ilgili olmalı, her kitleye uygun olmalı, fiyat ve doğrulanamayan iddia içermemeli.
- **Çözüm:** Echo Trail ve Oyun Treni için iki dilde üretildi (3840 × 1646, 3840 × 2560, 5244 × 2950).
- **Naybors'ta uygulama:** İlk sürüm için zorunlu değil. Üretilirse "en iyi", "1 numara", fiyat ve ödül iddiası olmaz; başlık güvenli alanın içinde kalır.

### I-13. Önizleme videoları

- **Sorun:** Video kurgu ve ses ölçüleri reddedilebilir.
- **Sebep:** —
- **Çözüm:** Pengolo: 886 × 1920 (iPhone) ve 1200 × 1600 (iPad), 24–29 sn, H.264, stereo AAC; oyunun kendi müziğiyle, efekt sesleri olmadan; yüklemeden önce biri sesli izlendi.
- **Naybors'ta uygulama:** İlk sürümde video yok. Eklenecekse aynı ölçüler; video yalnızca oyun içi görüntü içerir.

### I-14. İkon ve açılış görseli

- **Sorun:** Saydam ikon reddedilir; App Store ikonu derlemeden alınır.
- **Sebep:** —
- **Çözüm:** 1024 × 1024, saydamlık yok.
- **Naybors'ta uygulama:** `assets/icon.png` 1024 × 1024, alfa yok; Android için ayrı `adaptiveIcon.foregroundImage` ve arka plan rengi. Play mağaza ikonu 512 × 512.

---

## Özet kontrol tablosu

Gönderimden önce her satır "tamam" olmalı. Ayrıntılı adımlar ve komutlar [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md) içinde.

| # | Denetim | Nasıl | Ders |
|---|---|---|---|
| 1 | `Info.plist`'te `UIBackgroundModes` yok | `grep -c UIBackgroundModes ios/Naybors/Info.plist` → 0 | A-1 |
| 2 | Mikrofon, Face ID, kamera, konum metni yok; izleme metni iki dilde | `grep -E "NSMicrophone\|NSFaceID\|NSCamera\|NSLocation" …` boş | A-2, B-1 |
| 3 | Cihazdaki ad "Naybors" | `CFBundleDisplayName`, `app_name` | A-3 |
| 4 | Kids / Made for Kids / Designed for Families seçilmedi; hedef kitle 13+ | Panel | A-4 |
| 5 | İnceleme notu dokuz başlıklı, ≤ 4000, cihazlar dolu | `docs/store/app-store.md` | A-5, A-16 |
| 6 | Reklam yokken hiçbir düğme tepkisiz değil, hiçbir geçiş beklemiyor | Uçak modunda dene | A-6, D-1, D-2 |
| 7 | Release derlemesi iPad'de ve en büyük iPhone'da denendi | Cihaz / simülatör | A-7 |
| 8 | Ekran görüntüleri oyun içi, fiyatsız, reklamsız, alfasız | Gözle + `sips` | A-8, A-9, I-5 |
| 9 | Ayarlar'da Gizlilik politikası ve Gizlilik seçenekleri çalışıyor | Yayın derlemesi | A-10, D-9 |
| 10 | Geliştirici rotaları ve "yakında" ekranları yok | `grep` + derin bağlantı | A-11, A-12 |
| 11 | Reklam içerik sınırı G (kod + AdMob paneli) | Kod, panel | A-13 |
| 12 | UMP → ATT → SDK; iOS'ta izinler intro bitince, SDK 8. bölümden sonra | Temiz kurulum | A-14, D-9 |
| 13 | App Privacy yanıtları girildi ve **Publish** edildi | Panel | A-15 |
| 14 | Ekran kaydı not ile tutarlı | İzle | A-17 |
| 15 | Nottaki arayüz yazıları ve reklam sayıları güncel | Karşılaştır | A-18, D-8 |
| 16 | Puanlama isteği ile reklam aynı geçişte değil | Kod testi | A-19 |
| 17 | İmza yetkilerinde CloudKit yok | `codesign -d --entitlements -` | B-2, G-1 |
| 18 | Yerel sertifikayla dışa aktarıldı; imza doğrulandı | `codesign --verify --deep --strict` | B-3 |
| 19 | `ITSAppUsesNonExemptEncryption = false` | PlistBuddy | B-4 |
| 20 | `buildNumber` ve `versionCode` artırıldı, `prebuild` çalıştı | `app.json` | B-5, C-3 |
| 21 | Uygulama adı iki dilde, iki mağazada alındı | Panel | B-6 |
| 22 | `EXPO_PUBLIC_*` tanımsız | `env \| grep EXPO_PUBLIC_` | B-9 |
| 23 | `noads` "Ready to Submit" ve sürüme ekli; Game Center kayıtları sürüme ekli | Panel | B-11, E-1, F-4 |
| 24 | 12 testçi / 14 gün kapalı test tamam | Play Console | C-1 |
| 25 | Play "App content" beyanlarının hepsi dolu; reklam kimliği = veri güvenliği | Panel | C-2 |
| 26 | R8 keep kuralı var; Release APK gerçek cihazda açılıyor | `app.json`, Galaxy A21 | C-4, C-10 |
| 27 | `locales/*.json` `{ios, android}` biçiminde | Dosya | C-5 |
| 28 | Testçiler License testing listesinde; test derlemesi gerçek reklam göstermiyor | Console, AdMob | C-6, C-7 |
| 29 | Play Games yayınlandı, Saved Games açık | Console | C-9 |
| 30 | Android izinleri temiz; `allowBackup: false`; oyun kategorisi işaretli | Bundle explorer | C-11, C-13 |
| 31 | `app-ads.txt` kökte; AdMob uygulamaları mağazaya bağlı (yayından sonra) | Tarayıcı, AdMob | D-3, D-4 |
| 32 | Reklam kimlikleri Naybors'a ait; Pengolo izi yok | `grep` | D-12, H-13 |
| 33 | Banner düğmelere yanaşmıyor; yerleşim zıplamıyor | Gözle | D-10 |
| 34 | Geri yükleme mağazayla eşitleniyor; üç ayrı mesaj | Sandbox | E-3 |
| 35 | Ürün yüklenemezse anlaşılır mesaj | Uçak modu | E-4 |
| 36 | Game Center girişi takılmıyor; giriş zorunlu değil | Pencereyi kapat | F-1, F-2 |
| 37 | `prebuild`'ler sırayla; sonrası denetimler yapıldı | Tarif | H-1, H-3 |
| 38 | Gizli anahtarlar depo dışında; git kimliği kişisel | `git config`, `.gitignore` | H-7, H-8 |
| 39 | Site adresleri kalıcı ve uygulamadaki bağlantıyla aynı | `links.ts` | H-9 |
| 40 | Mağaza metinlerinde "kids / çocuk", fiyat, iddia yok | Metin | I-9, I-12 |
