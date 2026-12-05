/**
 * Seçim: bir tarif için tohumlu adaylar üretir, çözücüyle ölçer ve hedef
 * aralığa giren ilk adayı alır. Hiçbiri girmezse aralığa en yakın olanı.
 * Tohumlar sabittir: üretim tekrarlanabilir. Bütçeler düğüm ve deneme sayısıdır
 * (süre değil), bu yüzden aynı girdi her cihazda aynı seviyeyi verir.
 */
import { compile } from './board';
import { generate, type GenSpec, type Shape } from './generator';
import { freeTiles, measure, type Metrics } from './metrics';
import { createRng } from './rng';
import { createSolver } from './solver';
import type { Kind, Level } from './types';

export interface SelectOptions {
  shapes?: readonly Shape[];
  rob: readonly [number, number];
  attempts?: number;
  playouts?: number;
  solverBudget?: number;
  /** En az bu kadar tuzak olsun. */
  minTraps?: number;
  /** "Bedava" karakterlerin en çok oranı (0–1). */
  maxFreeRatio?: number;
  /** Başlangıçta en az / en çok hazır karakter. */
  minReady?: number;
  /** En az bu kadar derin tuzak olsun. */
  minDeepTraps?: number;
  /** "Büyük sayıdan başla" taktiği en az bu oranda (%) başarısız olsun. */
  minGreedy?: number;
  /** En az bu kadar farklı karakter türü olsun. */
  minKinds?: number;
  /** Tek bir türün en çok payı (0–1). */
  maxShare?: number;
  /** Bu türlerin her biri en az bir kez bulunsun. */
  require?: readonly Kind[];
  /** Ölçümün (rastgele oynanışların) tohumu; verilmezse aday tohumundan türetilir. */
  metricsSeed?: number;
  onAttempt?: (attempt: number) => void;
}

export interface Selected {
  level: Level;
  metrics: Metrics;
  seed: number;
  attempt: number;
  shape: Shape;
  /** Hedef aralığa girdi mi? */
  inRange: boolean;
}

export function attemptSeed(baseSeed: number, attempt: number): number {
  return (Math.imul(baseSeed, 7919) + 101 + Math.imul(attempt, 104729)) >>> 0;
}

export function selectLevel(spec: GenSpec, baseSeed: number, options: SelectOptions): Selected | null {
  const attempts = options.attempts ?? 60;
  const playouts = options.playouts ?? 300;
  const shapes = options.shapes ?? ['full'];
  const [lo, hi] = options.rob;
  let best: Selected | null = null;
  let bestDistance = Infinity;

  for (let attempt = 0; attempt < attempts; attempt++) {
    options.onAttempt?.(attempt);
    const seed = attemptSeed(baseSeed, attempt);
    const rng = createRng(seed);
    const shape = shapes[Math.floor(rng() * shapes.length)] as Shape;
    // Düğmeler aday başına rastgeledir: dağılım kolaydan zora bütün aralığı kaplasın.
    const spread = spec.spread ?? rng();
    const purity = spec.purity ?? rng();
    const level = generate({ ...spec, shape, spread, purity }, rng);
    if (!level) continue;
    if (!passesMix(level, options)) continue;
    const compiled = compile(level);
    if (options.maxFreeRatio !== undefined && freeTiles(compiled) / compiled.n > options.maxFreeRatio) continue;
    const solver = createSolver(compiled, options.solverBudget ?? 400_000);
    const metrics = measure(compiled, solver, createRng(options.metricsSeed ?? seed ^ 0x9e3779b9), playouts);
    if (!metrics.reliable) continue;
    if (options.minTraps !== undefined && metrics.traps < options.minTraps) continue;
    if (options.minDeepTraps !== undefined && metrics.deepTraps < options.minDeepTraps) continue;
    if (options.minGreedy !== undefined && metrics.greedy < options.minGreedy) continue;
    if (options.minReady !== undefined && metrics.readyAtStart < options.minReady) continue;
    const distance = metrics.rob < lo ? lo - metrics.rob : metrics.rob > hi ? metrics.rob - hi : 0;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = { level, metrics, seed, attempt, shape, inRange: distance === 0 };
      if (distance === 0) break;
    }
  }
  return best;
}

function passesMix(level: Level, options: SelectOptions): boolean {
  const counts = new Map<Kind, number>();
  let characters = 0;
  for (const tile of level.tiles) {
    counts.set(tile.kind, (counts.get(tile.kind) ?? 0) + 1);
    if (tile.kind !== 'kaya') characters++;
  }
  if (options.require && !options.require.every((kind) => counts.has(kind))) return false;
  const kinds = [...counts.keys()].filter((kind) => kind !== 'kaya');
  if (options.minKinds !== undefined && kinds.length < options.minKinds) return false;
  if (options.maxShare !== undefined) {
    for (const kind of kinds) if ((counts.get(kind) as number) / characters > options.maxShare) return false;
  }
  return true;
}

/** Kampanya seviyelerinde ölçümün tohumu: test aynı sayıyı yeniden hesaplar. */
export function metricsSeedFor(levelId: number): number {
  return Math.imul(levelId, 0x9e3779b1) >>> 0;
}
