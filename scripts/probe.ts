// Deney: plandaki tariflerle ROB ve "büyük sayıdan başla" dağılımı nasıl? (geliştirme aracı)
//   npx tsx scripts/probe.ts 12 55 130
import { attemptSeed, compile, createRng, createSolver, generate, measure, planLevel } from '../src/engine';

const ids = process.argv.slice(2).map(Number).filter((n) => n >= 1);
for (const id of ids.length > 0 ? ids : [12, 30, 55, 90, 130, 210, 290, 350]) {
  const plan = planLevel(id);
  const rows: { rob: number; greedy: number }[] = [];
  const started = Date.now();
  for (let a = 0; a < 600; a++) {
    const seed = attemptSeed(id * 1000, a);
    const rng = createRng(seed);
    const shape = plan.shapes[Math.floor(rng() * plan.shapes.length)];
    const level = generate({ ...plan.spec, shape, spread: rng(), purity: rng() }, rng);
    if (!level) continue;
    const c = compile(level);
    const m = measure(c, createSolver(c, 400_000), createRng(seed + 1), 300);
    if (m.reliable) rows.push({ rob: m.rob, greedy: m.greedy });
  }
  const robs = rows.map((r) => r.rob).sort((x, y) => x - y);
  const q = (p: number) => robs[Math.floor((robs.length - 1) * p)];
  const fits = rows.filter((r) => r.rob >= plan.rob[0] && r.rob <= plan.rob[1] && r.greedy >= plan.minGreedy).length;
  console.log(`Seviye ${id} (${plan.role}, ${plan.spec.w}x${plan.spec.h}, n=${plan.spec.count}): ROB p10=${q(0.1)} p50=${q(0.5)} p90=${q(0.9)}; hedefe uyan ${fits}/${rows.length}; ${Date.now() - started} ms`);
}
