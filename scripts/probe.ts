// Deney: her dünyanın tarifinde ROB dağılımı nasıl? (geliştirme aracı)
import { WORLDS, compile, createRng, createSolver, generate, measure, attemptSeed, SHAPES } from '../src/engine';

for (const world of WORLDS) {
  for (const count of [world.count[0], world.count[1]]) {
    const [w, h] = world.boards[1];
    const robs: number[] = [];
    let unreliable = 0, nulls = 0;
    const t0 = Date.now();
    for (let a = 0; a < 600; a++) {
      const seed = attemptSeed(world.id * 1000 + count, a);
      const rng = createRng(seed);
      const shape = SHAPES[a % 3 === 0 ? Math.floor(rng() * SHAPES.length) : 0]!;
      const level = generate({ w, h, count, kinds: world.kinds, rocks: world.rocks[1] > 0 ? 2 : 0, shape, spread: rng(), purity: rng() }, rng);
      if (!level) { nulls++; continue; }
      const c = compile(level);
      const m = measure(c, createSolver(c, 400_000), createRng(seed + 1), 300);
      if (!m.reliable) { unreliable++; continue; }
      robs.push(m.rob);
    }
    robs.sort((a, b) => a - b);
    const q = (p: number) => robs[Math.floor((robs.length - 1) * p)];
    console.log(`W${world.id} ${w}x${h} n=${count}: p10=${q(0.1)} p50=${q(0.5)} p90=${q(0.9)} max=${q(1)} null=${nulls} unrel=${unreliable} ${(Date.now() - t0)}ms`);
  }
}
