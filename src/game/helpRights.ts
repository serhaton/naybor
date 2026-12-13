/**
 * Günlük yardım hakları (saf hesap; kalıcı kayıt store/settings.ts'te).
 *
 * Her gün (yerel gece yarısı) ipucu ve geri alma için ayrı ayrı ücretsiz hak
 * verilir (sayılar HELP'te; ipucu "Reklamları kaldır" sahiplerine daha çok). Hak bitince oyuncu isterse ödüllü reklam izler ve o türe
 * HELP.perAd hak eklenir. Reklamla gelen haklar da o günün sonunda düşer.
 * Öğretici seviyeler ve sayılmayan alıştırma turları havuzu kullanmaz.
 */
import { HELP } from '@/engine';

export type HelpKind = 'hint' | 'undo';

export interface HelpPool {
  /** Sayaçların ait olduğu gün (YYYY-AA-GG, yerel). */
  day: string;
  used: Record<HelpKind, number>;
  /** Bugün reklamla kazanılan ek haklar. */
  bonus: Record<HelpKind, number>;
}

export function emptyPool(day = ''): HelpPool {
  return { day, used: { hint: 0, undo: 0 }, bonus: { hint: 0, undo: 0 } };
}

/** Gün değiştiyse sayaçlar sıfırlanır. */
function forDay(pool: HelpPool, day: string): HelpPool {
  return pool.day === day ? pool : emptyPool(day);
}

/** Bir türün günlük ücretsiz hakkı. */
export function freePerDay(kind: HelpKind, noAds: boolean): number {
  if (kind === 'undo') return HELP.freeUndosPerDay;
  return noAds ? HELP.freeHintsPerDayNoAds : HELP.freeHintsPerDay;
}

export function helpLeft(pool: HelpPool, kind: HelpKind, day: string, free: number): number {
  const today = forDay(pool, day);
  return Math.max(0, free + today.bonus[kind] - today.used[kind]);
}

/** Bir hak harcar (hakkın olup olmadığını çağıran denetler). */
export function spendHelp(pool: HelpPool, kind: HelpKind, day: string): HelpPool {
  const today = forDay(pool, day);
  return { ...today, used: { ...today.used, [kind]: today.used[kind] + 1 } };
}

/** Ödüllü reklam izlendi: o türe ek hak. */
export function grantHelp(pool: HelpPool, kind: HelpKind, day: string, amount: number = HELP.perAd): HelpPool {
  const today = forDay(pool, day);
  return { ...today, bonus: { ...today.bonus, [kind]: today.bonus[kind] + amount } };
}

/** Diskten okunan değeri doğrular; bozuksa boş havuz. */
export function parsePool(value: unknown): HelpPool {
  if (typeof value !== 'object' || value === null) return emptyPool();
  const raw = value as Partial<HelpPool>;
  const count = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0);
  return {
    day: typeof raw.day === 'string' ? raw.day : '',
    used: { hint: count(raw.used?.hint), undo: count(raw.used?.undo) },
    bonus: { hint: count(raw.bonus?.hint), undo: count(raw.bonus?.undo) },
  };
}
