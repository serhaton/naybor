import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  FIRST_LEVEL_OF,
  LEVEL_COUNT,
  MAX_WANT,
  compile,
  createRng,
  createSolver,
  measure,
  metricsSeedFor,
  TUTORIAL_LEVELS,
  planLevel,
  unpackLevel,
  verifySolution,
  type Kind,
  type PackedLevel,
} from '..';

const packs: PackedLevel[] = [];
for (let world = 1; world <= 9; world++) {
  packs.push(...(JSON.parse(readFileSync(join(__dirname, '..', '..', '..', 'assets', 'levels', `world${world}.json`), 'utf8')) as PackedLevel[]));
}

describe('360 seviye', () => {
  test('tam 360 seviye var, numaralar 1–360 ve sıralı', () => {
    expect(packs).toHaveLength(LEVEL_COUNT);
    packs.forEach((packed, index) => expect(packed.id).toBe(index + 1));
  });

  test('aynı tahta iki kez kullanılmamış', () => {
    expect(new Set(packs.map((p) => JSON.stringify(p.t))).size).toBe(LEVEL_COUNT);
  });

  test.each(packs.map((packed) => [packed.id, packed] as const))('seviye %i: çözülebilir, plana ve hedef aralığa uygun', (id, packed) => {
    const plan = planLevel(id);
    const level = unpackLevel(packed);
    const c = compile(level);

    // Tahta planla aynı boyutta, karakter sayısı aynı, istekler tür sınırları içinde.
    expect([level.w, level.h]).toEqual([plan.spec.w, plan.spec.h]);
    expect(c.n).toBe(plan.spec.count);
    for (const tile of level.tiles) {
      expect(tile.want).toBeGreaterThanOrEqual(0);
      expect(tile.want).toBeLessThanOrEqual(MAX_WANT[tile.kind]);
      // Hiçbir tür, tanışma seviyesinden önce görünmez.
      expect(id).toBeGreaterThanOrEqual(FIRST_LEVEL_OF[tile.kind as Kind]);
    }
    if (plan.introduces) expect(level.tiles.some((tile) => tile.kind === plan.introduces)).toBe(true);

    // Kayıtlı çözüm kurallara uyuyor ve çözücü de çözülebilir diyor.
    expect(verifySolution(c, level.solution)).toBe(true);
    const solver = createSolver(c, 600_000);
    expect(solver.solvable(c.full)).toBe(true);

    // Ölçümler yeniden hesaplanınca kayıttakiyle aynı ve hedef aralıkta.
    const metrics = measure(c, solver, createRng(metricsSeedFor(id)), 300);
    expect(metrics.reliable).toBe(true);
    expect([metrics.rob, metrics.traps, metrics.deepTraps, metrics.trapDepth, metrics.greedy]).toEqual([...packed.m]);
    expect(metrics.rob).toBeGreaterThanOrEqual(plan.rob[0]);
    expect(metrics.rob).toBeLessThanOrEqual(plan.rob[1]);
    expect(metrics.traps).toBeGreaterThanOrEqual(plan.minTraps);
    expect(metrics.deepTraps).toBeGreaterThanOrEqual(plan.minDeepTraps);
    expect(metrics.greedy).toBeGreaterThanOrEqual(plan.minGreedy);
  });

  test('öğretici seviyeler yalnızca Bobo ve tuzaksız', () => {
    for (const packed of packs.slice(0, TUTORIAL_LEVELS)) {
      expect(packed.t.every((t) => t[2] === 0)).toBe(true);
      expect(packed.m[0]).toBe(0);
    }
  });

  test('bütün türler ilk 81 seviyede gelir; aralarında en çok 20 seviye var', () => {
    const firsts = Object.values(FIRST_LEVEL_OF).sort((a, b) => a - b);
    expect(firsts[firsts.length - 1]).toBeLessThanOrEqual(81);
    for (let i = 1; i < firsts.length; i++) expect((firsts[i] as number) - (firsts[i - 1] as number)).toBeLessThanOrEqual(20);
  });

  test('"büyük sayıdan başla" taktiği normal ve büyük seviyelerin çoğunda çıkmaza girer', () => {
    const hard = packs.filter((p) => p.r === 'n' || p.r === 'b' || p.r === 'z');
    expect(hard.every((p) => p.m[4] >= 50)).toBe(true);
  });

  test('dünya ortalamaları yükselen bir eğri çizer', () => {
    const means = Array.from({ length: 9 }, (_, world) => {
      const slice = packs.slice(world * 40, world * 40 + 40);
      return slice.reduce((sum, p) => sum + p.m[0], 0) / slice.length;
    });
    for (let world = 1; world < 9; world++) expect(means[world] as number).toBeGreaterThan(means[world - 1] as number);
  });
});
