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
  /** Bu seviyeye kadar (dahil) geri alma sınırsızdır. */
  unlimitedUndoUntil: 20,
  freeUndosPerLevel: 3,
  undosPerAd: 3,
  /** Reklam yüklenemezse verilen teselli. */
  consolationUndos: 1,
  freeHintsPerDay: 1,
  freeHintsPerDayNoAds: 3,
} as const;

/** Bir hamleden sonraki çarpan: süre içindeyse bir artar, değilse 1'e döner. */
export function nextCombo(previousCombo: number, msSincePrevious: number | null): number {
  if (msSincePrevious === null || msSincePrevious > SCORE.comboWindowMs) return 1;
  return Math.min(SCORE.maxCombo, previousCombo + 1);
}

export function removalPoints(combo: number): number {
  return SCORE.perCharacter * combo;
}

export interface Assist {
  undos: number;
  hints: number;
  /** Kurtar kullanıldı mı? İpucu gibi sayılır. */
  rescues: number;
}

/** 3 = geri alma ve ipucu yok; 2 = en çok 3 geri alma, ipucu yok; 1 = bitirdi. */
export function starsFor(assist: Assist): 1 | 2 | 3 {
  if (assist.hints > 0 || assist.rescues > 0) return 1;
  if (assist.undos === 0) return 3;
  return assist.undos <= 3 ? 2 : 1;
}

export function levelBonus(stars: number): number {
  return stars * SCORE.perStar;
}

/** Seviyenin toplam puanı: hamle puanları + yıldız ödülü; "ikiye katla" hepsini ikiler. */
export function finalScore(movePoints: number, stars: number, doubled: boolean): number {
  const total = movePoints + levelBonus(stars);
  return doubled ? total * 2 : total;
}
