/**
 * Uygulamadan açılan dış adresler. Sitenin yolu değişirse yalnızca config.ts
 * (ve docs/store içindeki adresler) güncellenir.
 */
import { Linking, Platform } from 'react-native';

import { SITE_URL, STORE_LINKS, SUPPORT_EMAIL } from '@/config';
import type { Language } from '@/i18n';

export const links = {
  privacy: (language: Language) => `${SITE_URL}/${language}/privacy.html`,
  support: (language: Language) => `${SITE_URL}/${language}/support.html`,
  terms: (language: Language) => `${SITE_URL}/${language}/terms.html`,
  email: `mailto:${SUPPORT_EMAIL}`,
  /** Mağazadaki puanlama sayfası; kimlik henüz yoksa null. */
  storeReview: (): string | null => {
    if (Platform.OS === 'android') return `market://details?id=${STORE_LINKS.androidPackage}`;
    return STORE_LINKS.appleId ? `itms-apps://apps.apple.com/app/id${STORE_LINKS.appleId}?action=write-review` : null;
  },
};

/** Adresi açar; açılamazsa sessizce vazgeçer. */
export function openLink(url: string | null): void {
  if (!url) return;
  Linking.openURL(url).catch(() => {});
}
