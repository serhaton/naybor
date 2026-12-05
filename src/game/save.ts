/**
 * Kayıt biçimi (sürümlü) ve saf işlemleri: temizleme, birleştirme, türetilen
 * sayılar. Depo (store/progress.ts) ve bulut eşitlemesi bunları kullanır.
 *
 * Bozuk ya da eski bir kayıt asla çökertmez: `sanitizeSave` tanımadığı her şeyi
 * atar, eksikleri varsayılanla doldurur.
 */
import { CHARACTER_KINDS, KINDS, LEVEL_COUNT, type Kind } from '@/engine';

export const SAVE_VERSION = 1;

export interface DailyResult {
  stars: number;
  score: number;
  /** Paylaşım için: hamle hamle sonuç ("g" doğru, "u" geri alındı, "h" ipucu). */
  trail: string;
  tries: number;
}

export interface SaveData {
  v: number;
  /** Sıfırlama sayacı: "İlerlemeyi sıfırla" bunu artırır; büyük olan kayıt diğerini tümüyle ezer. */
  epoch: number;
  /** Seviye → en iyi yıldız (1–3). */
  stars: Record<string, number>;
  /** Seviye → en iyi puan. */
  scores: Record<string, number>;
  /** Tanışılan türler (Albüm). */
  met: Kind[];
  /** Tür → eve gönderilen sayısı. */
  home: Partial<Record<Kind, number>>;
  /** Usta zorluğunda bitirilen kampanya seviyeleri (numaralar, sıralı). */
  hard: number[];
  /** Kazanılan başarımlar. */
  achievements: string[];
  /** Günün Bulmacası sonuçları: tarih → sonuç (son 400 gün). */
  daily: Record<string, DailyResult>;
  /** En uzun günlük seri. */
  bestStreak: number;
  counters: {
    /** Basılı tutarak inceleme sayısı. */
    inspects: number;
    /** Geri almadan bitirilen seviye sayısı. */
    noUndoWins: number;
    /** Ulaşılan en yüksek çarpan. */
    maxCombo: number;
    /** En hızlı bitiş (ms); 0 = yok. */
    fastestMs: number;
    /** Bir seviye 10+ kez baştan denenip bitirildi mi? */
    stubborn: number;
    /** Sonsuz modda bitirilen tahta sayısı. */
    endlessWins: number;
    /** Usta zorluğunda hiç boşa hamle ve ipucu olmadan bitirilen seviye sayısı. */
    hardFlawless: number;
  };
  /** Son değişiklik (ms). */
  updatedAt: number;
}

export function emptySave(): SaveData {
  return {
    v: SAVE_VERSION,
    epoch: 0,
    stars: {},
    scores: {},
    met: ['bobo'],
    home: {},
    hard: [],
    achievements: [],
    daily: {},
    bestStreak: 0,
    counters: { inspects: 0, noUndoWins: 0, maxCombo: 1, fastestMs: 0, stubborn: 0, endlessWins: 0, hardFlawless: 0 },
    updatedAt: 0,
  };
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const num = (value: unknown, fallback = 0): number => (typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback);
const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

/** Dışarıdan (disk, bulut) gelen her şeyi güvenli bir kayda çevirir. Asla hata fırlatmaz. */
export function sanitizeSave(input: unknown): SaveData {
  const save = emptySave();
  if (!isObject(input)) return save;

  const levelMap = (source: unknown, max: number): Record<string, number> => {
    const out: Record<string, number> = {};
    if (!isObject(source)) return out;
    for (const [key, value] of Object.entries(source)) {
      const id = Number(key);
      if (!Number.isInteger(id) || id < 1 || id > LEVEL_COUNT) continue;
      const n = Math.floor(num(value));
      if (n > 0) out[String(id)] = Math.min(max, n);
    }
    return out;
  };
  save.stars = levelMap(input.stars, 3);
  save.scores = levelMap(input.scores, 1_000_000);
  // Puanı olan ama yıldızı olmayan seviye olmaz (ve tersi).
  for (const key of Object.keys(save.scores)) if (!save.stars[key]) delete save.scores[key];

  if (Array.isArray(input.met)) {
    for (const kind of input.met) if ((KINDS as readonly unknown[]).includes(kind) && !save.met.includes(kind as Kind)) save.met.push(kind as Kind);
  }
  // Sıra kararlı olsun: birleştirme sıradan bağımsız aynı kaydı versin.
  save.met.sort((x, y) => KINDS.indexOf(x) - KINDS.indexOf(y));
  if (isObject(input.home)) {
    for (const kind of CHARACTER_KINDS) {
      const n = Math.floor(num(input.home[kind]));
      if (n > 0) save.home[kind] = n;
    }
  }
  if (Array.isArray(input.achievements)) {
    save.achievements = [...new Set(input.achievements.filter((id): id is string => typeof id === 'string' && id.length < 64))].sort();
  }
  if (Array.isArray(input.hard)) {
    save.hard = [...new Set(input.hard.filter((id): id is number => Number.isInteger(id) && id >= 1 && id <= 360))].sort((x, y) => x - y);
  }
  if (isObject(input.daily)) {
    const keys = Object.keys(input.daily).filter((key) => DATE_KEY.test(key)).sort().slice(-400);
    for (const key of keys) {
      const entry = input.daily[key];
      if (!isObject(entry)) continue;
      const stars = Math.min(3, Math.floor(num(entry.stars)));
      if (stars < 1) continue;
      save.daily[key] = {
        stars,
        score: Math.floor(num(entry.score)),
        trail: typeof entry.trail === 'string' ? entry.trail.slice(0, 80) : '',
        tries: Math.max(1, Math.floor(num(entry.tries, 1))),
      };
    }
  }
  save.bestStreak = Math.floor(num(input.bestStreak));
  if (isObject(input.counters)) {
    const c = input.counters;
    save.counters = {
      inspects: Math.floor(num(c.inspects)),
      noUndoWins: Math.floor(num(c.noUndoWins)),
      maxCombo: Math.min(5, Math.max(1, Math.floor(num(c.maxCombo, 1)))),
      fastestMs: Math.floor(num(c.fastestMs)),
      stubborn: Math.floor(num(c.stubborn)),
      endlessWins: Math.floor(num(c.endlessWins)),
      hardFlawless: Math.floor(num(c.hardFlawless)),
    };
  }
  save.updatedAt = num(input.updatedAt);
  save.epoch = num(input.epoch);
  return save;
}

/** Metinden kayıt: bozuksa boş kayıt döner. */
export function parseSave(text: string | null | undefined): SaveData {
  if (!text) return emptySave();
  try {
    return sanitizeSave(JSON.parse(text));
  } catch {
    return emptySave();
  }
}

/**
 * İki kaydı birleştirir (bu cihaz + bulut). İlerleme asla geri gitmez: her
 * alanda büyük olan kazanır, listeler birleşir. Sıra önemli değildir.
 */
export function mergeSaves(a: SaveData, b: SaveData): SaveData {
  // Sıfırlanmış kayıt, sıfırlama öncesinin kopyasıyla (ör. buluttaki) geri dolmaz.
  if (a.epoch !== b.epoch) return a.epoch > b.epoch ? a : b;
  const maxMap = (x: Record<string, number>, y: Record<string, number>) => {
    const out: Record<string, number> = { ...x };
    for (const [key, value] of Object.entries(y)) out[key] = Math.max(out[key] ?? 0, value);
    return out;
  };
  const daily: Record<string, DailyResult> = { ...a.daily };
  for (const [key, entry] of Object.entries(b.daily)) {
    const mine = daily[key];
    if (!mine || entry.stars > mine.stars || (entry.stars === mine.stars && entry.score > mine.score)) daily[key] = entry;
  }
  const home: Partial<Record<Kind, number>> = {};
  for (const kind of CHARACTER_KINDS) {
    const n = Math.max(a.home[kind] ?? 0, b.home[kind] ?? 0);
    if (n > 0) home[kind] = n;
  }
  const fastest = [a.counters.fastestMs, b.counters.fastestMs].filter((ms) => ms > 0);
  return sanitizeSave({
    v: SAVE_VERSION,
    epoch: a.epoch,
    stars: maxMap(a.stars, b.stars),
    scores: maxMap(a.scores, b.scores),
    met: [...new Set([...a.met, ...b.met])],
    home,
    hard: [...a.hard, ...b.hard],
    achievements: [...new Set([...a.achievements, ...b.achievements])],
    daily,
    bestStreak: Math.max(a.bestStreak, b.bestStreak),
    counters: {
      inspects: Math.max(a.counters.inspects, b.counters.inspects),
      noUndoWins: Math.max(a.counters.noUndoWins, b.counters.noUndoWins),
      maxCombo: Math.max(a.counters.maxCombo, b.counters.maxCombo),
      fastestMs: fastest.length > 0 ? Math.min(...fastest) : 0,
      stubborn: Math.max(a.counters.stubborn, b.counters.stubborn),
      endlessWins: Math.max(a.counters.endlessWins, b.counters.endlessWins),
      hardFlawless: Math.max(a.counters.hardFlawless, b.counters.hardFlawless),
    },
    updatedAt: Math.max(a.updatedAt, b.updatedAt),
  });
}

// --- Türetilen sayılar ---

export function completedCount(save: SaveData): number {
  return Object.keys(save.stars).length;
}

/** Oynanabilir en ileri seviye: bitirilen en yüksek seviyenin bir fazlası. */
export function highestUnlocked(save: SaveData): number {
  let highest = 0;
  for (const key of Object.keys(save.stars)) highest = Math.max(highest, Number(key));
  return Math.min(LEVEL_COUNT, highest + 1);
}

export function totalStars(save: SaveData): number {
  let total = 0;
  for (const value of Object.values(save.stars)) total += value;
  return total;
}

/** Toplam puan: her seviyenin en iyi puanı + Günün Bulmacası puanları. */
export function totalScore(save: SaveData): number {
  let total = 0;
  for (const value of Object.values(save.scores)) total += value;
  for (const entry of Object.values(save.daily)) total += entry.score;
  return total;
}

export function totalHome(save: SaveData): number {
  let total = 0;
  for (const value of Object.values(save.home)) total += value ?? 0;
  return total;
}

export function worldStars(save: SaveData, world: number): number {
  let total = 0;
  for (let id = (world - 1) * 40 + 1; id <= world * 40; id++) total += save.stars[String(id)] ?? 0;
  return total;
}

export function worldCompleted(save: SaveData, world: number): number {
  let total = 0;
  for (let id = (world - 1) * 40 + 1; id <= world * 40; id++) if (save.stars[String(id)]) total++;
  return total;
}
