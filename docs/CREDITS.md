# Naybors — Credits / Emeği geçenler

Naybors is designed and developed by Serhat Önal. © 2026 Serhat Önal.

Naybors'u Serhat Önal tasarladı ve geliştirdi. © 2026 Serhat Önal.

## Fonts

Yazı tipleri. Both families are embedded in the app through the `@expo-google-fonts` packages and are also loaded from Google Fonts on the website. İki aile de uygulamaya `@expo-google-fonts` paketleriyle gömülüdür; site aynı aileleri Google Fonts'tan yükler.

| Font | Used for / Kullanım | Authors / Tasarımcılar | Licence / Lisans | Package / Paket |
|---|---|---|---|---|
| **Baloo 2** | Headings, numbers on the characters, buttons / Başlıklar, karakterlerin üstündeki sayılar, düğmeler | Ek Type (Baloo Project Authors) | SIL Open Font License 1.1 | `@expo-google-fonts/baloo-2` |
| **Nunito** | Body text / Gövde metni | Vernon Adams, Cyreal, Jacques Le Bailly (Nunito Project Authors) | SIL Open Font License 1.1 | `@expo-google-fonts/nunito` |

The font files are distributed unmodified. The full licence text ships with each package (`LICENSE_FONT`) and is available at <https://openfontlicense.org>. The packages' own wrapper code is MIT-licensed.

Yazı tipi dosyaları değiştirilmeden dağıtılır. Lisans metni her paketin içindeki `LICENSE_FONT` dosyasındadır; paketlerin sarmalayıcı kodu MIT lisanslıdır.

## Sounds and music

Sesler ve müzik.

All sound effects and music in Naybors are original. They are synthesised procedurally (sine waves, seeded noise and envelopes) by `scripts/generate-sounds.mjs` in this repository; no third-party recordings or samples are used, so no external licence applies.

Naybors'taki bütün ses efektleri ve müzikler özgündür. Bu depodaki `scripts/generate-sounds.mjs` betiğiyle yordamsal olarak (sinüs dalgaları, tohumlu gürültü ve zarflarla) sentezlenir; üçüncü taraf kayıt ya da örnek (sample) kullanılmamıştır, bu yüzden dış bir lisans söz konusu değildir.

## Characters and art

Karakterler ve çizimler.

Bobo, Kiki, Dürbi (Durbi), Kaya (Rocky), Pofu, Puf and Zıpzıp (Zipzip), the worlds, the board, the app icon, the achievement icons and the store artwork are original work created for this game. The characters are drawn in code (vector shapes); no third-party artwork, stock images or licensed characters are used.

Bobo, Kiki, Dürbi, Kaya, Pofu, Puf ve Zıpzıp; dünyalar, tahta, uygulama ikonu, başarım ikonları ve mağaza görselleri bu oyun için üretilmiş özgün çalışmalardır. Karakterler kodla (vektör şekillerle) çizilir; üçüncü taraf çizim, stok görsel ya da lisanslı karakter kullanılmamıştır.

All 360 levels are generated offline by the game's own generator and verified by its solver.

360 bölümün tamamı oyunun kendi üreticisiyle çevrimdışı üretilmiş ve çözücüsüyle doğrulanmıştır.

## Libraries

Kütüphaneler. Naybors is built with the following open-source software. Licences are as declared in each package (checked on 4 December 2026 against the installed versions). Lisanslar paketlerin kendi beyanlarından alınmıştır (kurulu sürümlerde 4 Aralık 2026'da denetlendi).

| Library / Kütüphane | Purpose / Ne için | Licence / Lisans |
|---|---|---|
| [Expo](https://expo.dev) SDK 58 (`expo` and the `expo-*` modules listed below) | App framework, native project generation | MIT |
| [React](https://react.dev) 19 | UI library | MIT |
| [React Native](https://reactnative.dev) 0.88 | Native runtime for iOS and Android | MIT |
| `expo-router` | File-based navigation | MIT |
| `expo-audio` | Sound effects and music (foreground only) | MIT |
| `expo-haptics` | Haptic feedback | MIT |
| `expo-localization` | Device language | MIT |
| `expo-store-review` | The system rating prompt | MIT |
| `expo-tracking-transparency` | iOS tracking permission prompt | MIT |
| `expo-font`, `expo-asset`, `expo-splash-screen`, `expo-status-bar`, `expo-system-ui`, `expo-constants`, `expo-linking`, `expo-build-properties`, `expo-dev-client` | Fonts, assets, splash screen and build configuration | MIT |
| `expo-iap` | In-app purchase (StoreKit, Google Play Billing) | MIT |
| `react-native-google-mobile-ads` | Google AdMob ads and the consent form | Apache-2.0 |
| `@nauverse/expo-cloud-settings` | iCloud key-value storage | MIT |
| `zustand` | State management | MIT |
| `react-native-mmkv`, `react-native-nitro-modules` | On-device storage | MIT |
| `react-native-reanimated`, `react-native-worklets` | Animations | MIT |
| `react-native-gesture-handler` | Touch gestures (tap, long press) | MIT |
| `react-native-svg` | Vector drawing of the characters and the board | MIT |
| `react-native-screens`, `react-native-safe-area-context` | Native screens and safe areas | MIT |
| `@expo-google-fonts/baloo-2`, `@expo-google-fonts/nunito` | Font packaging | MIT (code), OFL-1.1 (fonts) |

The Google Mobile Ads SDK and the Google User Messaging Platform SDK that `react-native-google-mobile-ads` links against are proprietary software from Google, used under Google's terms. Game Center, iCloud and StoreKit are Apple services; Google Play Games Services and Google Play Billing are Google services.

`react-native-google-mobile-ads` paketinin bağlandığı Google Mobile Ads SDK ve Google User Messaging Platform SDK, Google'ın kendi koşullarıyla kullanılan kapalı kaynaklı yazılımlardır. Game Center, iCloud ve StoreKit Apple hizmetleridir; Google Play Games Services ve Google Play Billing Google hizmetleridir.

The full licence texts of the open-source packages are included with their distributions in `node_modules/<package>/LICENSE`.

Açık kaynaklı paketlerin tam lisans metinleri `node_modules/<paket>/LICENSE` dosyalarındadır.

Apple, App Store, iPhone, iPad, iCloud and Game Center are trademarks of Apple Inc. Google Play, Android and AdMob are trademarks of Google LLC.
