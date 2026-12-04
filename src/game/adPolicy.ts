/**
 * Reklam kuralları (saf hesap; sayılar services/ads.config.ts'te).
 *
 * Geçiş reklamı yalnızca bir seviye başarıyla bitip "sonraki"ye geçilirken
 * gösterilir. Asla: başarısızlıkta, "Baştan"da, geri almada, ödüllü reklamdan
 * hemen sonra, yeni karakter tanışmasından hemen önce ya da sonra, puanlama
 * isteğiyle aynı anda.
 */
import { TUTORIAL_LEVELS } from '@/engine';
import { adsConfig } from '@/services/ads.config';

export interface InterstitialContext {
  /** Az önce bitirilen seviyenin numarası. */
  levelNumber: number;
  /** Son geçiş reklamından (ya da oturum başından) beri bitirilen seviye sayısı, bu dahil. */
  levelsSinceLast: number;
  /** Son tam ekran reklamdan (geçiş ya da ödüllü) beri geçen süre (ms); hiç yoksa Infinity. */
  msSinceLastFullscreen: number;
  /** Oyuncu "Reklamları kaldır"ı aldı mı? */
  noAds: boolean;
  /** Bu seviye sonunda ödüllü reklam izlendi mi (ör. "puanı ikiye katla")? */
  rewardedJustShown: boolean;
  /** Bitirilen ya da sıradaki seviye yeni bir karakterle tanıştırıyor mu? */
  nearCharacterIntro: boolean;
  /** Bu seviye sonunda puanlama penceresi istendi mi? */
  reviewAsked: boolean;
}

export function shouldShowInterstitial(context: InterstitialContext): boolean {
  const rule = adsConfig.interstitial;
  if (context.noAds) return false;
  if (context.levelNumber < rule.firstLevel) return false;
  if (context.rewardedJustShown || context.nearCharacterIntro || context.reviewAsked) return false;
  if (context.levelsSinceLast < rule.everyLevels) return false;
  return context.msSinceLastFullscreen >= rule.minGapMs;
}

export type BannerPlace = 'game' | 'map' | 'intro' | 'card' | 'settings' | 'shop' | 'home' | 'album';

/** Banner yalnızca oyun ekranında ve dünya haritasında; öğretici seviyelerde (1–8) yok. */
export function shouldShowBanner(options: { place: BannerPlace; noAds: boolean; levelNumber?: number; adsStarted: boolean }): boolean {
  if (options.noAds || !options.adsStarted) return false;
  if (options.place === 'map') return true;
  if (options.place !== 'game') return false;
  return options.levelNumber === undefined || options.levelNumber > TUTORIAL_LEVELS;
}

/** İzin soruları ve reklam SDK'sı bu kadar seviye bitirildikten sonra başlar (intro ve öğreticide soru sorulmaz). */
export function shouldStartAds(completedLevels: number): boolean {
  return completedLevels >= adsConfig.startAfterLevels;
}
