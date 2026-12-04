/**
 * Release derlemesini Play yükleme anahtarıyla (upload key) imzalar.
 *
 * `android/` her prebuild'de yeniden üretildiği için imza ayarı burada durur.
 * Anahtarın yolu ve şifreleri depoda değil, makinedeki `~/.gradle/gradle.properties`
 * dosyasında tutulur:
 *
 *   NAYBOR_UPLOAD_STORE_FILE=/Users/.../naybor-upload.jks
 *   NAYBOR_UPLOAD_KEY_ALIAS=naybor-upload
 *   NAYBOR_UPLOAD_STORE_PASSWORD=...
 *   NAYBOR_UPLOAD_KEY_PASSWORD=...
 *
 * Bu değerler yoksa release derlemesi eskisi gibi debug anahtarıyla imzalanır
 * (emülatörde denemek için yeterli, Play'e yüklenemez).
 */
const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = '// naybor-release-signing';

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (mod) => {
    let gradle = mod.modResults.contents;
    if (gradle.includes(MARKER)) return mod;

    gradle = gradle.replace(
      /signingConfigs\s*\{/,
      `signingConfigs {
        ${MARKER}
        if (project.hasProperty('NAYBOR_UPLOAD_STORE_FILE')) {
            release {
                storeFile file(NAYBOR_UPLOAD_STORE_FILE)
                storePassword NAYBOR_UPLOAD_STORE_PASSWORD
                keyAlias NAYBOR_UPLOAD_KEY_ALIAS
                keyPassword NAYBOR_UPLOAD_KEY_PASSWORD
            }
        }`
    );

    // buildTypes.release içindeki debug imzasını, anahtar varsa release imzasıyla değiştir.
    gradle = gradle.replace(
      /(release\s*\{[^{}]*?)signingConfig\s*=?\s*signingConfigs\.debug/,
      `$1signingConfig = project.hasProperty('NAYBOR_UPLOAD_STORE_FILE') ? signingConfigs.release : signingConfigs.debug`
    );

    mod.modResults.contents = gradle;
    return mod;
  });
};
