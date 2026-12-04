/**
 * Günün Bulmacası'nın cihazdaki küçük durumu: üretilmiş tahta (aynı gün içinde
 * yeniden üretmemek için) ve "ikinci deneme" hakkı. Buluta gitmez.
 */
import { dailyPuzzle, type Level } from '@/engine';
import { kv } from '@/services/storage';

const PUZZLE_KEY = 'daily.puzzle.v1';
const TRY_KEY = 'daily.second.v1';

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

/** Bugün ikinci deneme hakkı kullanıldı mı? */
export function secondTryUsed(dateKey: string): boolean {
  return kv.getString(TRY_KEY) === dateKey;
}

export function markSecondTry(dateKey: string): void {
  kv.set(TRY_KEY, dateKey);
}
