/** Seviyeye özel ipucu balonları ve tanışma sırası (saf veri). */
import { FIRST_LEVEL_OF, KINDS, type Kind, type Level } from '@/engine';
import type { TranslationKey } from '@/i18n';

const KIND_TIPS: Partial<Record<number, TranslationKey>> = {
  6: 'tip.8',
  [FIRST_LEVEL_OF.kiki]: 'tip.kiki',
  8: 'tip.6',
  9: 'tip.7',
  11: 'tip.trap',
  [FIRST_LEVEL_OF.durbi]: 'tip.durbi',
  [FIRST_LEVEL_OF.kaya]: 'tip.kaya',
  [FIRST_LEVEL_OF.pofu]: 'tip.pofu',
  [FIRST_LEVEL_OF.puf]: 'tip.puf',
  [FIRST_LEVEL_OF.zipzip]: 'tip.zipzip',
};

/** Bu seviyede tahtanın üstünde duran balonun metni (yoksa null). */
export function tipFor(levelId: number): TranslationKey | null {
  if (levelId >= 1 && levelId <= 5) return `tip.${levelId}` as TranslationKey;
  return KIND_TIPS[levelId] ?? null;
}

/** İlk seviyelerde parmak doğru hamleyi gösterir. */
export const POINTER_LEVELS = 3;
/** Bu seviyede parmak "basılı tut" hareketini gösterir. */
export const HOLD_LEVEL = 5;

/** Tahtadaki, oyuncunun henüz tanışmadığı türler (tanışma kartı sırasıyla). */
export function unmetKinds(level: Level, met: readonly Kind[]): Kind[] {
  const present = new Set(level.tiles.map((tile) => tile.kind));
  return KINDS.filter((kind) => present.has(kind) && !met.includes(kind));
}

/** Seviye yeni bir karakter tanıştırıyor mu (ya da hemen sonraki mi)? Reklam kuralı için. */
export function nearCharacterIntro(levelId: number): boolean {
  const firsts = Object.values(FIRST_LEVEL_OF);
  return firsts.includes(levelId) || firsts.includes(levelId + 1);
}
