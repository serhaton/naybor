/**
 * Günün Bulmacası'nın cihazdaki küçük durumu: üretilmiş tahta (aynı gün içinde
 * yeniden üretmemek için), ilk açılış anı ve ilk çözümün süresi.
 * Buluta gitmez.
 */
import { dailyPuzzle, type Level } from '@/engine';
import { kv } from '@/services/storage';
import type { Assist } from '@/store/settings';

const PUZZLE_KEY = 'daily.puzzle.v1';
const START_KEY = 'daily.start.v1';
const TIME_KEY = 'daily.time.v1';

/** O günün tahtası: önbellekte varsa oradan, yoksa üretilir (aynı tarih her cihazda aynı tahtayı verir). */
export function loadDailyLevel(dateKey: string): Level | null {
  try {
    const cached = kv.getString(PUZZLE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached) as { dateKey: string; level: Level };
      if (parsed.dateKey === dateKey && Array.isArray(parsed.level?.tiles)) return parsed.level;
    }
  } catch {
    // Bozuk önbellek: yeniden üretilir.
  }
  const puzzle = dailyPuzzle(dateKey);
  if (!puzzle) return null;
  try {
    kv.set(PUZZLE_KEY, JSON.stringify({ dateKey, level: puzzle.level }));
  } catch {
    // yok say
  }
  return puzzle.level;
}

/**
 * Bulmacanın ilk açıldığı an (ms). Süre buradan ölçülür: çıkıp yeniden girmek ya
 * da baştan başlamak saati sıfırlamaz. Bulmaca çözülünce `endDailyRun` ile silinir;
 * sonraki turlar alıştırmadır, süre tutulmaz.
 */
export function dailyStartedAt(dateKey: string, now: number): number {
  try {
    const saved = JSON.parse(kv.getString(START_KEY) ?? 'null') as { dateKey: string; at: number } | null;
    if (saved && saved.dateKey === dateKey && typeof saved.at === 'number' && saved.at <= now) return saved.at;
  } catch {
    // Bozuk kayıt: saat şimdi başlar.
  }
  kv.set(START_KEY, JSON.stringify({ dateKey, at: now }));
  return now;
}

export function endDailyRun(): void {
  kv.remove(START_KEY);
}

export interface DailyTime {
  dateKey: string;
  /** Bulmacanın bitirildiği zorluk kademesi (hangi tabloya girdiği). */
  assist: Assist;
  /** İlk çözümün süresi: ilk açılıştan bitişe (ms). */
  ms: number;
  /** Oyun servisine gönderildi mi? */
  sent: boolean;
}

/** Bugünkü bitiş süresi (yoksa null). */
export function loadDailyTime(dateKey: string): DailyTime | null {
  try {
    const saved = JSON.parse(kv.getString(TIME_KEY) ?? 'null') as DailyTime | null;
    if (saved && saved.dateKey === dateKey && typeof saved.ms === 'number' && (saved.assist === 'easy' || saved.assist === 'normal' || saved.assist === 'master')) return saved;
  } catch {
    // yok say
  }
  return null;
}

export function saveDailyTime(time: DailyTime): void {
  kv.set(TIME_KEY, JSON.stringify(time));
}

/**
 * Günün ilk çözümünün süresini kaydeder. Sonraki turlar sayılmaz: bugün için
 * kayıt varsa o kalır.
 */
export function recordDailyTime(dateKey: string, assist: Assist, ms: number): DailyTime {
  const previous = loadDailyTime(dateKey);
  if (previous) return previous;
  const next: DailyTime = { dateKey, assist, ms, sent: false };
  saveDailyTime(next);
  return next;
}
