/**
 * Naybor oyun motoru: türler. Motor saf TypeScript'tir; React Native'e ya da
 * herhangi bir platform modülüne bağlı değildir (testler ve seviye üretim
 * betiği aynı kodu Node'da çalıştırır).
 */

/** Tahtadaki karakter türleri. `kaya` karakter değil engeldir: alınmaz, saymaz. */
export const KINDS = ['bobo', 'kiki', 'durbi', 'kaya', 'pofu', 'puf', 'zipzip'] as const;
export type Kind = (typeof KINDS)[number];

/** Alınabilen (tahtadan çıkan) türler. */
export const CHARACTER_KINDS = ['bobo', 'kiki', 'durbi', 'pofu', 'puf', 'zipzip'] as const;
export type CharacterKind = (typeof CHARACTER_KINDS)[number];

export interface Tile {
  /** Sütun (0 = sol). */
  x: number;
  /** Satır (0 = üst). */
  y: number;
  kind: Kind;
  /** İstek: karnındaki sayı. Kaya için 0 ve anlamsızdır. */
  want: number;
}

export interface Level {
  w: number;
  h: number;
  tiles: Tile[];
  /** Bilinen bir çözüm: `tiles` dizinleri, alınma sırasıyla. Kayalar yer almaz. */
  solution: number[];
}

/** Bir türün alabileceği en büyük istek. */
export const MAX_WANT: Record<Kind, number> = {
  bobo: 4,
  kiki: 4,
  durbi: 4,
  kaya: 0,
  pofu: 8,
  puf: 4,
  zipzip: 8,
};

/** Çözücü tek bir 32 bitlik maske kullanır: bir seviyede en çok bu kadar alınabilir karakter olabilir. */
export const MAX_CHARACTERS = 30;
