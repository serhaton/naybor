/**
 * Çeviri katmanı.
 *
 *   const { t, language } = useTranslation();
 *   t('home.level', { n: 12 })  →  "Bölüm 12" / "Level 12"
 *
 * Ayrı bir sağlayıcı (Provider) yok: dil, ayarlar deposundan ve cihazın dil
 * listesinden türetilir. Depo değişince bu kancayı kullanan her bileşen
 * kendiliğinden yeniden çizilir.
 */
import { getLocales } from 'expo-localization';
import { useCallback } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';

import { useSettings } from '@/store/settings';

import { en } from './en';
import { interpolate, resolveLanguage, type Language } from './locale';
import { tr, type TranslationKey, type Translations } from './tr';

export * from './locale';
export type { TranslationKey } from './tr';

const dictionaries: Record<Language, Translations> = { tr, en };

export type TranslateFn = (
  key: TranslationKey,
  params?: Record<string, string | number>,
) => string;

function translate(
  language: Language,
  key: TranslationKey,
  params?: Record<string, string | number>,
): string {
  return interpolate(dictionaries[language][key], params);
}

/**
 * Cihazın dil listesi, tek bir genel dinleyiciyle izlenir. expo-localization'ın
 * `useLocales` kancası burada bilerek kullanılmıyor: her bileşende (her karoda)
 * ayrı bir yerel olay dinleyicisi açıyor ve kapanan ekranlar bellekte kalıyordu
 * (bellek dökümüyle ölçüldü; uzun oturumda Android uygulamayı kapatıyordu).
 * Kullanıcı dili sistem ayarlarından değiştirip dönünce liste yenilenir.
 */
const deviceCodes = (): string => getLocales().map((l) => l.languageCode ?? '').join(',');
const useDeviceLocales = create<{ codes: string }>(() => ({ codes: deviceCodes() }));
AppState.addEventListener('change', (state) => {
  if (state !== 'active') return;
  const codes = deviceCodes();
  if (codes !== useDeviceLocales.getState().codes) useDeviceLocales.setState({ codes });
});

/** Bileşenler için: dil değişince yeniden çizer. */
export function useTranslation(): { t: TranslateFn; language: Language } {
  const preference = useSettings((s) => s.language);
  const codes = useDeviceLocales((s) => s.codes);
  const language = resolveLanguage(preference, codes.split(','));
  const t = useCallback<TranslateFn>(
    (key, params) => translate(language, key, params),
    [language],
  );
  return { t, language };
}

/** React dışındaki kod için (servisler, paylaşım kartı metni vb.). */
export function getLanguage(): Language {
  return resolveLanguage(
    useSettings.getState().language,
    getLocales().map((l) => l.languageCode),
  );
}

export const t: TranslateFn = (key, params) => translate(getLanguage(), key, params);
