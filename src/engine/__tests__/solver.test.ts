import { compile, countOf, createRng, createSolver, generate, measure, readyMask, verifySolution, type Compiled, type Level } from '..';

/** Karşılaştırma için kaba kuvvet: hafıza ve budama yok. */
function bruteSolvable(c: Compiled, present: number): boolean {
  if (present === 0) return true;
  for (let bit = 0; bit < c.n; bit++) {
    if (present & (1 << bit) && countOf(c, bit, present) === (c.want[bit] as number)) {
      if (bruteSolvable(c, present & ~(1 << bit))) return true;
    }
  }
  return false;
}

describe('çözücü', () => {
  test('küçük tahtalarda kaba kuvvetle her konumda aynı yanıtı verir', () => {
    const rng = createRng(2026);
    let checked = 0;
    for (let round = 0; round < 80; round++) {
      const level = generate({ w: 4, h: 4, count: 7, kinds: { bobo: 1, kiki: 1, durbi: 1, pofu: 1, zipzip: 1, puf: 1 }, rocks: round % 2, spread: rng() }, rng);
      if (!level) continue;
      const c = compile(level);
      const solver = createSolver(c);
      for (let present = 0; present <= c.full; present++) {
        expect(solver.solvable(present)).toBe(bruteSolvable(c, present));
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(5000);
  });

  test('çözümsüz konumu tanır: iki karakter birbirini bekliyor', () => {
    // İki Bobo yan yana, ikisi de 0 istiyor: ikisi de 1 sayıyor, hiçbiri alınamaz.
    const level: Level = { w: 2, h: 1, tiles: [{ x: 0, y: 0, kind: 'bobo', want: 0 }, { x: 1, y: 0, kind: 'bobo', want: 0 }], solution: [] };
    const c = compile(level);
    const solver = createSolver(c);
    expect(solver.solvable(c.full)).toBe(false);
    expect(solver.solve(c.full)).toBeNull();
    expect(solver.hint(c.full)).toBe(-1);
  });

  test('solve geçerli bir sıra, hint o sıranın doğru bir ilk hamlesini verir', () => {
    const rng = createRng(5);
    for (let round = 0; round < 40; round++) {
      const level = generate({ w: 6, h: 6, count: 16, kinds: { bobo: 1, kiki: 1, durbi: 1, pofu: 1 }, rocks: 2 }, rng);
      if (!level) continue;
      const c = compile(level);
      const solver = createSolver(c);
      const path = solver.solve(c.full);
      expect(path).not.toBeNull();
      expect(verifySolution(c, (path as number[]).map((bit) => c.tileOf[bit] as number))).toBe(true);
      const hint = solver.hint(c.full);
      expect(readyMask(c, c.full) & (1 << hint)).not.toBe(0);
      expect(solver.solvable(c.full & ~(1 << hint))).toBe(true);
    }
  });

  test('bütçe yetmezse "bilinmiyor" der, yanlış yanıt vermez', () => {
    const level = generate({ w: 6, h: 7, count: 22, kinds: { bobo: 1, kiki: 1, durbi: 1, pofu: 1, zipzip: 1 } }, createRng(1)) as Level;
    const c = compile(level);
    const tiny = createSolver(c, 3);
    const answer = tiny.solvable(c.full);
    expect(answer === null || answer === true).toBe(true);
  });

  test('yalnızca Bobo\'lardan oluşan tahtada tuzak olmaz (tasarım bulgusu)', () => {
    const rng = createRng(11);
    for (let round = 0; round < 150; round++) {
      const level = generate({ w: 5, h: 5, count: 6 + (round % 8), kinds: { bobo: 1 }, spread: rng() }, rng);
      if (!level) continue;
      const c = compile(level);
      const metrics = measure(c, createSolver(c), createRng(round), 60);
      expect(metrics.traps).toBe(0);
      expect(metrics.rob).toBe(0);
    }
  });
});
