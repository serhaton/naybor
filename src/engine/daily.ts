/**
 * Günün Bulmacası ve Sonsuz mod: aynı üretici cihazda çalışır.
 *
 * Günün Bulmacası tarihten tohumlanır ve bütçeler süre değil deneme/düğüm
 * sayısıdır: aynı tarih her cihazda aynı tahtayı verir.
 */
import type { GenSpec, Shape } from './generator';
import { seedFromString } from './rng';
import { selectLevel, type Selected } from './select';
import type { CharacterKind } from './types';

const DAILY_SHAPES: readonly Shape[] = ['full', 'full', 'diamond', 'corners', 'cross', 'frame2', 'stripes', 'hourglass'];

/** Haftanın gününe göre kadro ve zorluk: pazartesi hafif, pazar en zoru. */
const DAILY_CASTS: readonly { kinds: Partial<Record<CharacterKind, number>>; rocks: number; rob: readonly [number, number]; count: number; board: readonly [number, number] }[] = [
  { kinds: { bobo: 4, kiki: 4, pofu: 3 }, rocks: 1, rob: [55, 72], count: 14, board: [5, 6] }, // Pazar
  { kinds: { bobo: 5, kiki: 5 }, rocks: 0, rob: [25, 40], count: 10, board: [5, 5] }, // Pazartesi
  { kinds: { bobo: 4, kiki: 4, durbi: 3 }, rocks: 0, rob: [30, 45], count: 11, board: [5, 5] },
  { kinds: { bobo: 4, kiki: 3, durbi: 3 }, rocks: 2, rob: [35, 50], count: 12, board: [5, 6] },
  { kinds: { bobo: 3, kiki: 3, pofu: 3, puf: 2 }, rocks: 0, rob: [40, 55], count: 12, board: [5, 6] },
  { kinds: { bobo: 3, kiki: 3, durbi: 2, zipzip: 3 }, rocks: 1, rob: [45, 60], count: 13, board: [5, 6] },
  { kinds: { bobo: 3, kiki: 3, durbi: 2, pofu: 2, puf: 2, zipzip: 2 }, rocks: 2, rob: [50, 65], count: 14, board: [6, 6] }, // Cumartesi
];

export interface DailyPuzzle extends Selected {
  dateKey: string;
}

/** `dateKey`: YYYY-AA-GG (oyuncunun yerel günü). */
export function dailyPuzzle(dateKey: string): DailyPuzzle | null {
  const [year, month, day] = dateKey.split('-').map(Number) as [number, number, number];
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const cast = DAILY_CASTS[weekday] as (typeof DAILY_CASTS)[number];
  const spec: GenSpec = { w: cast.board[0], h: cast.board[1], count: cast.count, kinds: cast.kinds, rocks: cast.rocks };
  const chosen = selectLevel(spec, seedFromString(`naybor-daily-${dateKey}`), {
    shapes: DAILY_SHAPES,
    rob: cast.rob,
    attempts: 400,
    playouts: 120,
    solverBudget: 150_000,
    minTraps: 2,
    minKinds: 2,
    maxShare: 0.6,
    maxFreeRatio: 0.2,
  });
  return chosen ? { ...chosen, dateKey } : null;
}

export const ENDLESS_DIFFICULTIES = ['easy', 'medium', 'hard', 'master'] as const;
export type EndlessDifficulty = (typeof ENDLESS_DIFFICULTIES)[number];

const ENDLESS: Record<EndlessDifficulty, { rob: readonly [number, number]; count: readonly [number, number]; board: readonly [number, number] }> = {
  easy: { rob: [15, 35], count: [8, 11], board: [5, 5] },
  medium: { rob: [35, 55], count: [11, 14], board: [5, 6] },
  hard: { rob: [55, 75], count: [14, 18], board: [6, 6] },
  master: { rob: [75, 95], count: [18, 22], board: [6, 7] },
};

/** Sonsuz mod: oyuncunun tanıştığı türlerle, seçilen zorlukta bir tahta. */
export function endlessPuzzle(difficulty: EndlessDifficulty, known: readonly CharacterKind[], rocks: boolean, seed: number): Selected | null {
  const config = ENDLESS[difficulty];
  const kinds: Partial<Record<CharacterKind, number>> = {};
  for (const kind of known) kinds[kind] = kind === 'bobo' || kind === 'kiki' ? 3 : 2.5;
  if (Object.keys(kinds).length === 0) kinds.bobo = 1;
  const count = config.count[0] + (seed % (config.count[1] - config.count[0] + 1));
  return selectLevel(
    { w: config.board[0], h: config.board[1], count, kinds, rocks: rocks ? seed % 3 : 0 },
    seed,
    {
      shapes: DAILY_SHAPES,
      rob: config.rob,
      attempts: 400,
      playouts: 120,
      solverBudget: 150_000,
      minTraps: 1,
      minKinds: Math.min(2, Object.keys(kinds).length),
      maxShare: Object.keys(kinds).length > 1 ? 0.65 : 1,
      maxFreeRatio: 0.2,
    },
  );
}
