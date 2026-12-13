/** Puan, seri çarpanı ve yıldız hesabı (saf fonksiyonlar). */

export const SCORE = {
  /** Çıkan her karakterin taban puanı. */
  perCharacter: 10,
  /** Seri: iki doğru hamle arası en çok bu kadar süre (ms). */
  comboWindowMs: 2500,
  maxCombo: 5,
  /** Seviye sonunda yıldız başına. */
  perStar: 100,
} as const;

export const HELP = {
  /** Her gün verilen ücretsiz haklar (src/game/helpRights.ts). İpucu: "Reklamları kaldır" sahiplerine 3 (mağazada vaat edildi). */
  freeHintsPerDay: 1,
  freeHintsPerDayNoAds: 3,
  freeUndosPerDay: 3,
  /** Ödüllü reklam başına o türe eklenen hak. */
  perAd: 3,
} as const;

/** Bir hamleden sonraki çarpan: süre içindeyse bir artar, değilse 1'e döner. */
export function nextCombo(previousCombo: number, msSincePrevious: number | null): number {
  if (msSincePrevious === null || msSincePrevious > SCORE.comboWindowMs) return 1;
  return Math.min(SCORE.maxCombo, previousCombo + 1);
}

export function removalPoints(combo: number): number {
  return SCORE.perCharacter * combo;
}

/** Yıldız eşikleri: isabet = gereken hamle / yapılan bütün hamleler. */
export const STARS = { three: 0.9, two: 0.7 } as const;

export interface Assist {
  /** Tahtadaki karakter sayısı (temizlemek için gereken hamle). */
  total: number;
  /** Boşa giden hamleler: geri alınanlar ve baştan başlatılan denemelerdekiler. */
  wasted: number;
  hints: number;
  /** Kurtar kullanıldı mı? İpucu gibi sayılır. */
  rescues: number;
}

/**
 * İsabete göre: %90 ve üstü 3, %70 ve üstü 2, altı 1 yıldız. İpucu ya da kurtarma
 * kullanıldıysa 1. Küçük tahtalarda (9 karakter ve altı) 3 yıldız hatasız oyun demektir.
 */
export function starsFor(assist: Assist): 1 | 2 | 3 {
  if (assist.hints > 0 || assist.rescues > 0) return 1;
  const accuracy = assist.total / Math.max(1, assist.total + assist.wasted);
  return accuracy >= STARS.three ? 3 : accuracy >= STARS.two ? 2 : 1;
}

export function levelBonus(stars: number): number {
  return stars * SCORE.perStar;
}

/** Seviyenin toplam puanı: hamle puanları + yıldız ödülü; "ikiye katla" hepsini ikiler. */
export function finalScore(movePoints: number, stars: number, doubled: boolean): number {
  const total = movePoints + levelBonus(stars);
  return doubled ? total * 2 : total;
}
