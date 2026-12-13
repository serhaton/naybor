/**
 * Mağaza puanlama isteği (iOS'ta StoreKit'in, Android'de Google Play'in kendi penceresi).
 *
 * Ne zaman sorulacağı game/reviewPolicy.ts'te; burada yalnızca pencere açılır
 * ve kaç kez sorulduğu cihazda tutulur. Pencereyi gösterip göstermemeye mağaza
 * karar verir; TestFlight sürümünde ve Play'in dahili test kanalında çıkmayabilir.
 */
import * as StoreReview from 'expo-store-review';

import { SCREENSHOT_MODE } from '@/config';
import { shouldAskForReview, type ReviewContext } from '@/game/reviewPolicy';
import { useSettings } from '@/store/settings';

import { track } from './analytics';
import { links, openLink } from './links';

export const review = {
  /** Kural tutuyorsa pencereyi ister; istendiyse `true` döner. Asla hata fırlatmaz. */
  async maybeAsk(trigger: ReviewContext['trigger']): Promise<boolean> {
    if (SCREENSHOT_MODE) return false;
    const { reviewAsked, reviewLastAt, noteReviewAsked } = useSettings.getState();
    const now = Date.now();
    if (!shouldAskForReview({ trigger, asked: reviewAsked, lastAskedAt: reviewLastAt, now })) return false;
    try {
      if (!(await StoreReview.isAvailableAsync())) return false;
      noteReviewAsked(now);
      track('review_prompt', { trigger: trigger.type });
      await StoreReview.requestReview();
      return true;
    } catch {
      return false;
    }
  },

  /** Ayarlar'daki "Bizi puanla": mağaza sayfası biliniyorsa orası, yoksa sistemin penceresi. */
  async openStorePage(): Promise<void> {
    const url = links.storeReview();
    if (url) {
      openLink(url);
      return;
    }
    try {
      if (await StoreReview.isAvailableAsync()) await StoreReview.requestReview();
    } catch {
      // yok say
    }
  },
};
