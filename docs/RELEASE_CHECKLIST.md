# Naybors — gönderim öncesi kontrol listesi

App Store ve Google Play'e gönderimden önce adım adım yapılacaklar. Her maddenin yanındaki kod (A-1, C-4…) [REVIEW_LESSONS.md](REVIEW_LESSONS.md) içindeki dersi gösterir. Komutlar depo kökünden çalıştırılır.

Yerel derleme tarifleri Pengolo, Echo Trail ve Oyun Treni'nde çalışan tariflerin Naybors'a uyarlanmış hâlidir; Naybors'ta henüz çalıştırılmadı. İlk çalıştırmada bir adım farklı davranırsa bu belge düzeltilir.

## 0. Bir kez yapılacaklar (hesap ve kimlikler)

- [ ] **Ad:** App Store Connect'te "Naybors: Picky Neighbors" (English U.S.) ve "Naybors: Kaç Komşu?" (Turkish) adlarıyla kayıt açıldı; Play Console'da aynı adlar denendi. (B-6)
- [ ] **Kimlik:** bundle kimliği ve Android paket adı `com.serhatonal.naybor` onaylandı. İlk AAB'den sonra değiştirilemez. (C-8)
- [ ] **AdMob:** iki uygulama (iOS, Android) ve her biri için üç birim (banner, interstitial, rewarded) oluşturuldu. Uygulama kimlikleri `app.json` → `react-native-google-mobile-ads` → `iosAppId` / `androidAppId`; birimler `src/services/ads.config.ts`. Pengolo'dan kalan kimlikler silindi. (D-12)
- [ ] **AdMob içerik sınırı:** iki uygulamada da Ad content rating = G. (A-13)
- [ ] **AdMob izin mesajı:** Privacy & messaging → European regulations mesajı oluşturuldu ve yayınlandı (iki uygulama için). (D-9)
- [ ] **Satın alma:** `com.serhatonal.naybor.noads` (App Store, Non-Consumable) ve `noads` (Play, tek seferlik ürün) oluşturuldu; fiyat, iki dilde ad ve açıklama, inceleme görseli ve notu girildi. (E-1)
- [ ] **Game Center:** 3 liderlik tablosu + 33 başarım oluşturuldu ([store/game-services.md](store/game-services.md)). (F-4)
- [ ] **Play Games:** ayrı Cloud projesi; kimlikler oluşturuldu ve `src/services/playGames.config.ts` içine yazıldı; proje kimliği `plugins/withPlayGames` ayarında; Türkçe dili eklendi; Saved Games açık; yapılandırma **yayınlandı**; ikonlar Console'dan yüklendi. (C-9, C-12)
- [ ] **Android yükleme anahtarı:** `~/.android-keys/naybor-upload.jks` üretildi ve yedeklendi; `~/.gradle/gradle.properties` içinde dört satır var (aşağıda). (H-7)
- [ ] **Play testçileri:** 12 testçi kapalı test listesinde ve License testing listesinde; 14 günün başlangıcı takvimde. (C-1, C-6)
- [ ] **Site:** `https://serhaton.com/naybor/` açılıyor; `https://serhaton.com/app-ads.txt` içinde `google.com, pub-4475107857161348, DIRECT, f08c47fec0942fa0` satırı var. (D-3)
- [ ] **Git:** depo açıldıysa `git config user.email` → `serhaton@gmail.com`. (H-8)

`~/.gradle/gradle.properties` (depo dışı):

```properties
NAYBOR_UPLOAD_STORE_FILE=/Users/serhatonal/.android-keys/naybor-upload.jks
NAYBOR_UPLOAD_KEY_ALIAS=naybor-upload
NAYBOR_UPLOAD_STORE_PASSWORD=...
NAYBOR_UPLOAD_KEY_PASSWORD=...
```

Anahtarı üretmek için (bir kez):

```bash
keytool -genkeypair -v -storetype JKS -keystore ~/.android-keys/naybor-upload.jks \
  -alias naybor-upload -keyalg RSA -keysize 2048 -validity 10000
```

## 1. Her sürümde: kod ve yapılandırma

- [ ] `npx tsc --noEmit`, `npx expo lint` ve `npm test` temiz. (`build/` altındaki satırlar yok sayılır; H-4)
- [ ] `npx expo-doctor` temiz.
- [ ] Sürüm numaraları artırıldı: `app.json` → `version` (iki platformda aynı ad, ör. `1.0.0`), `ios.buildNumber` (metin) ve `android.versionCode` (tam sayı). Aynı numara ikinci kez yüklenemez. (B-5, C-3)
- [ ] `app.json` denetimi:
  - `name: "Naybors"`, `orientation: "portrait"`, `ios.supportsTablet: true`, `ios.requireFullScreen: true`
  - `ios.bundleIdentifier` ve `android.package`: `com.serhatonal.naybor`; `ios.appleTeamId: "UL2V6DD422"`
  - `ios.infoPlist.ITSAppUsesNonExemptEncryption: false` (B-4)
  - `ios.entitlements["com.apple.developer.game-center"]: true` (F-4)
  - `["expo-audio", { "microphonePermission": false, "enableBackgroundPlayback": false }]` (A-1, A-2)
  - `"./plugins/withKvsOnlyICloud"`, `"@nauverse/expo-cloud-settings"`, `["./plugins/withKvsOnlyICloud", { "pass": 2 }]` bu sırayla (B-2)
  - `["expo-build-properties", { "android": { "extraProguardRules": "-keep class * extends androidx.room.RoomDatabase { <init>(); }" } }]` (C-4)
  - `"./plugins/withAndroidGameCategory"`, `"./plugins/withReleaseSigning"`, `["./plugins/withPlayGames", { "projectId": "…" }]` (C-11, H-7, C-9)
  - `android.blockedPermissions` (RECORD_AUDIO, READ/WRITE_EXTERNAL_STORAGE, SYSTEM_ALERT_WINDOW), `android.allowBackup: false` (C-13)
  - `react-native-google-mobile-ads`: Naybors'un uygulama kimlikleri, `delayAppMeasurementInit: true`, `userTrackingUsageDescription`, `skAdNetworkItems` (A-14, D-7)
  - `expo-tracking-transparency`: `userTrackingPermission` (İngilizce varsayılan; Türkçesi `locales/tr.json` → `ios.NSUserTrackingUsageDescription`)
  - Firebase: `ios.googleServicesFile` ve `android.googleServicesFile` → `./firebase/…`; `"@react-native-firebase/app"`, `"@react-native-firebase/analytics"`; `expo-build-properties` → `"ios": { "useFrameworks": "dynamic" }`
  - `["expo-notifications", { "icon": "./assets/notification-icon.png", "enableRemoteNotifications": false }]` (yalnızca yerel bildirim; push yetkisi eklenmesin)
- [ ] Firebase dosyaları yerinde (depoda yok, `.gitignore`): `ls firebase/` → `GoogleService-Info.plist` ve `google-services.json`, ikisi de `naybors-977a5` projesinin. Yoksa Firebase konsolundan indirilir.
- [ ] Yeni bir olay parametresi eklendiyse GA tanımları güncel: `python3 scripts/analytics/ga_definitions.py --dry-run` → "Eklenecek: 0".
- [ ] `locales/en.json` ve `locales/tr.json` `{ "ios": {…}, "android": {…} }` biçiminde. (C-5)
- [ ] Eski oyunların izi yok: (H-13, D-12)

```bash
grep -rniE "pengolo|penguin|penguen|sliding-penguens|echotrail|oyuntreni" src app plugins modules locales app.json
grep -rn "ca-app-pub-" src app.json    # her kimlik AdMob'daki Naybors kaydıyla aynı mı?
```

- [ ] "Yakında" ekranı, işlevsiz düğme, geliştirici rotası yok. (A-11, A-12)

```bash
grep -rniE "yakında|coming soon" src app locales
```

- [ ] `src/services/links.ts` → `https://serhaton.com/naybor/<dil>/privacy.html`. (A-10, H-9)
- [ ] Reklam kuralı sayıları (`src/services/ads.config.ts`) inceleme notu, destek ve gizlilik sayfalarıyla aynı: 1–8 reklamsız (öğretici 1–6), 10. bölümden önce tam ekran yok, en sık 3 bölümde bir, en az 120 sn. (D-8)

## 2. iOS: arşiv ve IPA

### 2.1 Hazırlık

```bash
env | grep EXPO_PUBLIC_          # boş dönmeli (B-9)
ls -a | grep -E '^\.env'         # varsa içine bak
npx expo prebuild --platform ios --clean
git diff --stat package.json     # prebuild betikleri değiştirdiyse geri al (H-2)
```

iOS ve Android `prebuild` aynı anda çalıştırılmaz; biri bitince diğeri başlar. (H-1)

### 2.2 `prebuild` sonrası denetim (her seferinde)

```bash
PL=ios/Naybors/Info.plist
grep -c UIBackgroundModes "$PL"                                   # 0 (A-1)
grep -E "NSMicrophone|NSFaceID|NSCamera|NSLocation|NSPhotoLibrary|NSContacts|NSMotion|NSBluetooth" "$PL"   # boş (A-2)
/usr/libexec/PlistBuddy -c "Print :NSUserTrackingUsageDescription" "$PL"       # amaca özel metin
/usr/libexec/PlistBuddy -c "Print :ITSAppUsesNonExemptEncryption" "$PL"        # false (B-4)
/usr/libexec/PlistBuddy -c "Print :CFBundleDisplayName" "$PL"                  # Naybors (A-3)
/usr/libexec/PlistBuddy -c "Print :CFBundleShortVersionString" "$PL"
/usr/libexec/PlistBuddy -c "Print :CFBundleVersion" "$PL"
/usr/libexec/PlistBuddy -c "Print :GADApplicationIdentifier" "$PL"             # Naybors'un iOS AdMob kimliği
cat ios/Naybors/Naybors.entitlements                                # CloudKit / icloud-container yok (B-2); aps-environment yok (push yok)
ls ios/Naybors/GoogleService-Info.plist                            # Firebase yapılandırması kopyalandı
ls ios/Naybors/Supporting/*.lproj 2>/dev/null                      # en ve tr InfoPlist.strings
```

### 2.3 Arşiv

```bash
xcodebuild -workspace ios/Naybors.xcworkspace -scheme Naybors -configuration Release \
  -destination "generic/platform=iOS" -archivePath build/Naybors.xcarchive \
  -allowProvisioningUpdates DEVELOPMENT_TEAM=UL2V6DD422 CODE_SIGN_STYLE=Automatic archive
```

"Scanning for @ExpoModule classes didn't complete" hatası geçicidir; yeniden çalıştır. (H-5)

### 2.4 Dışa aktarım (yerel sertifika; bulut imzası kullanılmaz)

`build/exportOptions-local.plist` (Pengolo ve Oyun Treni'ndekiyle aynı; `build/` git dışında):

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>method</key>
  <string>app-store-connect</string>
  <key>destination</key>
  <string>export</string>
  <key>teamID</key>
  <string>UL2V6DD422</string>
  <key>signingCertificate</key>
  <string>2F9FF344B5B9823552B29712040ABA77FFEDC69C</string>
  <key>signingStyle</key>
  <string>automatic</string>
  <key>uploadSymbols</key>
  <true/>
  <key>manageAppVersionAndBuildNumber</key>
  <false/>
</dict>
</plist>
```

```bash
xcodebuild -exportArchive -archivePath build/Naybors.xcarchive -exportPath build/export \
  -exportOptionsPlist build/exportOptions-local.plist -allowProvisioningUpdates
```

- Sertifika: yerel "iPhone Distribution: Serhat Önal (UL2V6DD422)", 10 Ağustos 2027'de doluyor. Bulut imzası "Ö" harfi yüzünden 409 "Invalid Signature" verir. (B-3)
- İlk çalıştırmada anahtar zinciri onayı gerekebilir: komutu kendi Terminal'inde çalıştır, "Always Allow" de. (B-7)
- Xcode'dan yeni dağıtım sertifikası üretme; hesap sınırda. (B-8)

### 2.5 IPA doğrulama (Transporter'dan önce)

```bash
rm -rf build/ipa-check && mkdir -p build/ipa-check
unzip -q build/export/Naybors.ipa -d build/ipa-check
APP=build/ipa-check/Payload/Naybors.app

codesign -d --entitlements - "$APP"
# OLMAMALI: com.apple.developer.icloud-services, icloud-container-identifiers, icloud-container-environment
# OLMALI:   com.apple.developer.game-center, com.apple.developer.ubiquity-kvstore-identifier

codesign --verify --deep --strict --verbose=2 "$APP"
# "valid on disk" ve "satisfies its Designated Requirement"

plutil -p "$APP/Info.plist" | grep -E "UIBackgroundModes|NSMicrophone|NSFaceID|NSCamera|NSLocation"   # boş
plutil -p "$APP/Info.plist" | grep -E "CFBundleShortVersionString|CFBundleVersion|CFBundleDisplayName|ITSAppUsesNonExemptEncryption|NSUserTrackingUsageDescription|GADApplicationIdentifier"
```

- [ ] Yetkilerde CloudKit yok. (B-2)
- [ ] İmza doğrulandı. (B-3)
- [ ] `UIBackgroundModes`, mikrofon, Face ID metni yok. (A-1, A-2)
- [ ] Sürüm ve derleme numarası beklenen değerde; görünen ad "Naybors".
- [ ] Transporter ile yüklendi; "Missing Compliance" çıkmadı; ITMS-90683 e-postası gelmedi. (B-1, B-4)

### 2.6 Simülatör için Release derlemesi (iPad denemesi ve ekran görüntüleri)

```bash
xcodebuild -workspace ios/Naybors.xcworkspace -scheme Naybors -configuration Release \
  -sdk iphonesimulator -derivedDataPath build/sim
```

Metro gerekmez. Xcode 27'de simülatör penceresi `Xcode.app/Contents/Applications/DeviceHub.app`. `build/sim` varken `tsc` ve lint oradaki kaynakları da tarar. (H-4, H-6)

## 3. Android: AAB

### 3.1 Hazırlık

```bash
export JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home
export ANDROID_HOME=~/Library/Android/sdk
env | grep EXPO_PUBLIC_          # üretim için boş; kapalı test için yalnızca EXPO_PUBLIC_TEST_ADS=1 (C-7)
grep NAYBOR_UPLOAD_ ~/.gradle/gradle.properties | cut -d= -f1     # dört satır
npx expo prebuild --platform android --clean      # iOS prebuild bittikten sonra (H-1)
```

### 3.2 `prebuild` sonrası denetim

```bash
M=android/app/src/main/AndroidManifest.xml
grep -c 'android:appCategory="game"' "$M"                 # 1 (C-11)
grep -c 'android:allowBackup="false"' "$M"                # 1 (C-13)
grep -E "RECORD_AUDIO|EXTERNAL_STORAGE|SYSTEM_ALERT_WINDOW" "$M"   # yalnızca tools:node="remove" satırları
grep -n "com.google.android.gms.ads.APPLICATION_ID" -A1 "$M"       # Naybors'un Android AdMob kimliği
grep -n "naybor-release-signing" android/app/build.gradle  # imza eklentisi çalıştı (H-7)
grep -n "RoomDatabase" android/app/proguard-rules.pro      # keep kuralı (C-4)
grep -n "versionCode\|versionName" android/app/build.gradle
```

### 3.3 Derleme

```bash
cd android
./gradlew :app:bundleRelease                                      # Play'e gidecek AAB
./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a   # cihazda denemek için APK
cd ..
ls -lh android/app/build/outputs/bundle/release/app-release.aab
```

İlk derleme yaklaşık 13 dakika sürer. Release'e özgü lint hatası derlemeyi durdurursa önce `locales/*.json` biçimine bak. (C-5)

### 3.4 Doğrulama

```bash
# İmza: debug değil, yükleme anahtarı olmalı
keytool -printcert -jarfile android/app/build/outputs/bundle/release/app-release.aab | grep -E "Owner|SHA256"
keytool -list -v -keystore ~/.android-keys/naybor-upload.jks -alias naybor-upload | grep SHA256
# iki SHA256 aynı olmalı; "CN=Android Debug" görünüyorsa gradle.properties eksik

# Gerçek cihazda Release APK (adb PATH'te değil; C-14)
~/Library/Android/sdk/platform-tools/adb install -r android/app/build/outputs/apk/release/app-release.apk
~/Library/Android/sdk/platform-tools/adb logcat -s NayborPlayGames AndroidRuntime
```

- [ ] Release APK Galaxy A21'de açıldı, çökme yok; bir bölüm oynandı. (C-4, C-10)
- [ ] AAB yükleme anahtarıyla imzalı.
- [ ] `versionCode` Play'deki son yüklemeden büyük. (C-3)
- [ ] Play Console → App bundle explorer → Permissions: beklenmeyen izin yok. Beklenenler: INTERNET, VIBRATE, MODIFY_AUDIO_SETTINGS, AD_ID, ACCESS_NETWORK_STATE, ACCESS_WIFI_STATE, WAKE_LOCK, POST_NOTIFICATIONS, RECEIVE_BOOT_COMPLETED (hatırlatma ve Firebase) ve kütüphanelerin kendi izinleri. (C-13)
- [ ] Kapalı teste giden derleme gerçek reklam göstermiyor. (C-7)

## 4. Gerçek cihaz denemeleri (Release derlemesiyle, iki platformda)

- [ ] **Temiz kurulum akışı:** giriş → bölüm 1–8 (reklam yok, banner yok) → 8. bölümden sonra izin formu (yalnızca gereken bölgede) → iOS izleme penceresi → reklam SDK'sı. İlk açılışta hiçbir izin penceresi yok. (A-14, D-9)
- [ ] **Reklam yokken:** uçak modunda bölüm bitir, ipucu ve geri alma düğmelerine bak, bölüm geç. Tepkisiz düğme, bekleyen geçiş, boş kutu yok. Hak bitmişken ödüllü video iste: "İnternet bağlantısı yok" mesajı çıkar, hiçbir hak verilmez. (A-6)
- [ ] **Reklam varken** (test birimleriyle): banner oyun ekranında ve haritada; giriş, bölüm 1–8, karakter kartı, Ayarlar ve satın alma ekranında yok. Tam ekran reklam 10. bölümden önce yok; en sık 3 bölümde bir ve en az 120 sn arayla; yalnızca biten bölümden sonra. Baştan başlatma reklam göstermiyor. (D-8, D-10)
- [ ] **Ödüllü videolar:** +3 geri alma, +3 ipucu, kurtarma, çift puan, ikinci günlük deneme; yarıda kapatınca ödül yok. (D-13)
- [ ] **Günlük haklar:** ipucu günde 1 (Reklamları Kaldır ile 3), geri alma günde 3; öğretici 1–6, alıştırma turu ve Reklamları Kaldır sahiplerinde geri alma ∞. Ertesi gün (yerel gece yarısı) sayaçlar yenilenir.
- [ ] **Günlük hatırlatma:** Günün Bulmacası'nı çöz → sonuç penceresinde "Her gün hatırlatayım mı?" → izin penceresi → açık. Ayarlar → Günlük hatırlatma kapat/aç. Cihaz saatini 18:59'a alıp bulmacayı çözmeden bekle → 19:00'da bildirim gelir, dokununca Günün Bulmacası açılır; çözülmüş günde gelmez.
- [ ] **Günün Bulmacası saati:** tanışma kartı çıkan bir günde kartlar açıkken sayaç 0:00'da durur, son kart kapanınca başlar. "Bugün N. sıradasın" rozetine dokununca bugünün tablosu açılır.
- [ ] **Firebase:** uygulamayı `-FIRDebugEnabled` ile aç (`xcrun devicectl device process launch … -- -FIRDebugEnabled`; Android: `adb shell setprop debug.firebase.analytics.app com.serhatonal.naybor`) → Firebase → DebugView'da `level_start`, `level_complete`, `help_used`, ekranlar ve kullanıcı özellikleri görünür. Sonra `-FIRDebugDisabled` ile kapat.
- [ ] **Satın alma** (sandbox / License testing): satın al → banner ve tam ekran reklam kalkar, günde 3 ipucu, geri alma ∞; uygulamayı sil-kur → Ayarlar → Satın alımları geri yükle → geri gelir. Hesapta ürün yokken ayrı mesaj. Uçak modunda anlaşılır mesaj. (E-3, E-4)
- [ ] **Game Center / Play Games:** giriş penceresini kapat → satır toparlanıyor; girişsiz oyun tam çalışıyor; girişliyken skor ve başarım gidiyor; liderlik tablosu açılıyor. (F-1, F-2, C-9)
- [ ] **Bulut yedeği:** bir cihazda ilerle, ikinci cihazda (ya da sil-kur) ilerleme geliyor; "İlerlemeyi sıfırla" sonrası eski kayıt geri gelmiyor. (G-3)
- [ ] **Ses:** sessiz anahtarı, başka uygulamadan müzik, reklam sırasında susma, arka plana geçince durma. (A-20)
- [ ] **Ayarlar:** Gizlilik politikası Safari/Chrome'da doğru dili açıyor; Gizlilik seçenekleri formu yeniden açıyor (AB test coğrafyasında); dil değişimi; sürüm numarası görünüyor. (A-10, H-11)
- [ ] **iPad:** 11" ve 13"; tahta, harita, kartlar, satın alma ekranı, banner. (A-7)
- [ ] **En büyük ve en küçük telefon; katlanır profil; sistem yazı boyutu en büyük; "hareketi azalt" açık.** (C-16, H-14)
- [ ] **Derin bağlantı:** `naybor://dev/...` ana ekrana dönüyor. (A-11)
- [ ] **Puanlama isteği:** 12. bölümden sonra 3 yıldızlı bitirişte isteniyor; o geçişte reklam yok. (A-19)

## 5. App Store Connect

- [ ] Metinler girildi: ad, alt başlık, tanıtım metni, açıklama, anahtar kelimeler, yenilikler, üç adres; iki dilde. ([store/app-store.md](store/app-store.md))
- [ ] Kategori: Games → Puzzle, Family. **Kids / Made for Kids seçilmedi.** (A-4)
- [ ] Yaş derecelendirmesi anketi dolduruldu (beklenen 4+).
- [ ] **App Privacy** yanıtları girildi ve **Publish** edildi; Privacy Policy URL iki dilde. (A-15)
- [ ] Ekran görüntüleri: iPhone 6.9" (1320 × 2868), iPhone 6.3" (1206 × 2622), iPad 13" (2064 × 2752); iki dilde; oyun içi, fiyatsız, reklamsız, alfasız. ([store/screenshots.md](store/screenshots.md); A-8, A-9)
- [ ] `noads` "Ready to Submit" ve sürüm sayfasında "In-App Purchases and Subscriptions" altında seçili. (B-11)
- [ ] Game Center: 3 tablo + 33 başarım sürüme eklendi. (B-11)
- [ ] App Review Information: iletişim bilgileri; not yapıştırıldı, `[DEVICES AND OS VERSIONS]` dolduruldu, uzunluk ≤ 4000; ekran kaydı eklendi (ya da cümle silindi). (A-5, A-16, A-17)
- [ ] Nottaki arayüz yazıları ve sayılar uygulamayla karşılaştırıldı. (A-18)
- [ ] Derleme seçildi; "Manually release this version" tercih edildi (yayın günü AdMob işleri için).
- [ ] Paid Apps sözleşmesi, vergi ve banka "Active". (E-1)

## 6. Google Play Console

- [ ] Mağaza girişi: başlık, kısa ve tam açıklama, ikon (512), feature graphic (1024 × 500), telefon / 7" / 10" görüntüleri; `en-US` ve `tr-TR`. ([store/google-play.md](store/google-play.md))
- [ ] Kategori: Game → Puzzle; iletişim e-postası ve web sitesi.
- [ ] **App content** beyanlarının hepsi dolu: Privacy policy, App access, Ads (Yes), Content rating, Target audience (13+; Families yok), News (No), Data safety, Government (No), Financial (None), Health (None), Advertising ID (Yes). (C-2)
- [ ] Reklam kimliği beyanındaki amaçlar veri güvenliği formundaki "Device or other IDs" satırıyla aynı. (C-2)
- [ ] Ürün `noads` etkin; fiyatı App Store ile aynı kademede.
- [ ] Play Games yapılandırması yayınlandı; Saved Games açık. (C-9)
- [ ] **Kapalı test:** 12 testçi katıldı ve 14 gün doldu → "Apply for production access". (C-1)
- [ ] Console uyarıları okundu (edge-to-edge, yön kısıtı): engelleyici değil. (C-11)

## 7. Yayın günü ve sonrası

- [ ] AdMob: iki uygulama mağaza kayıtlarına bağlandı (Apps → App settings → Add store). (D-4)
- [ ] AdMob: app-ads.txt → "Check for updates"; 24 saat içinde "Authorized". (D-3)
- [ ] Site: `docs/tr/index.html` ve `docs/en/index.html` içindeki `data-store` düğmelerine mağaza bağlantıları yazıldı, "Yakında / Coming soon" notları kaldırıldı ([README.md](README.md)).
- [ ] Site: `docs/get/index.html` içindeki `LIVE` değerleri yayına giren mağaza için `true` yapıldı (paylaşım bağlantısı o cihazlarda doğrudan mağazaya gider; `false` iken siteye düşer).
- [ ] Gerçek reklam birimleriyle reklam geldiği mağaza sürümünde görüldü (Ayarlar'daki reklam durumu dökümü; D-5).
- [ ] İncelemeden bir dönüş geldiyse [REVIEW_LESSONS.md](REVIEW_LESSONS.md) içine yeni ders olarak yazıldı.

## 8. Güncelleme gönderirken ek olarak

- [ ] İnceleme notunun 1. başlığına değişiklik listesi ve "No new permissions, SDKs, purchases or external links." (doğruysa). (A-21)
- [ ] Yeni eklenti ya da SDK eklendiyse: bölüm 2.2 ve 3.2 denetimleri, App Privacy ve Data safety yeniden gözden geçirildi. (A-2, A-15)
- [ ] AdMob SDK'sı yükseldiyse `PrivacyInfo.xcprivacy` dosyaları yeniden okundu. (A-15)
- [ ] Yeni görsel ya da metin "kids / çocuk", fiyat ya da iddia içermiyor. (I-9)
