/**
 * 360 seviyeyi üretir, çözücüyle ölçer ve assets/levels/world<N>.json olarak yazar.
 *
 *   npm run levels:generate            # hepsi
 *   npm run levels:generate -- 3 4     # yalnızca 3. ve 4. dünya
 *
 * Tohumlar sabittir (seviye numarası): aynı kod her çalıştırmada aynı seviyeleri
 * verir. Bir seviye hedef aralığa giremezse betik hata koduyla biter; o zaman
 * src/engine/plan.ts'teki tarif ya da aralık ayarlanır.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { LEVELS_PER_WORLD, WORLD_COUNT, firstLevelOfWorld, metricsSeedFor, packLevel, planLevel, selectLevel, type PackedLevel } from '../src/engine';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'levels');
mkdirSync(OUT, { recursive: true });

const ROLE_CODE = { tutorial: 'u', teach: 't', normal: 'n', big: 'b', breather: 'r', brain: 'z' } as const;
const only = process.argv.slice(2).map(Number).filter((n) => n >= 1 && n <= WORLD_COUNT);
let failures = 0;

for (let world = 1; world <= WORLD_COUNT; world++) {
  if (only.length > 0 && !only.includes(world)) continue;
  const packed: PackedLevel[] = [];
  const seen = new Set<string>();
  const started = Date.now();
  for (let id = firstLevelOfWorld(world); id < firstLevelOfWorld(world) + LEVELS_PER_WORLD; id++) {
    const plan = planLevel(id);
    const chosen = selectLevel(plan.spec, id, {
      shapes: plan.shapes,
      rob: plan.rob,
      attempts: 30000,
      playouts: 300,
      solverBudget: 600_000,
      minTraps: plan.minTraps,
      minDeepTraps: plan.minDeepTraps,
      minGreedy: plan.minGreedy,
      maxFreeRatio: plan.role === 'tutorial' ? 1 : 0.2,
      minKinds: plan.minKinds,
      maxShare: plan.maxShare,
      require: plan.require,
      metricsSeed: metricsSeedFor(id),
    });
    if (!chosen || !chosen.inRange) {
      failures++;
      console.error(`SEVİYE ${id} (${plan.role}) hedefe giremedi: hedef ${plan.rob.join('–')}, en yakın ${chosen?.metrics.rob ?? 'yok'}`);
      if (!chosen) continue;
    }
    const signature = JSON.stringify(chosen.level.tiles);
    if (seen.has(signature)) console.error(`SEVİYE ${id}: aynı tahta ikinci kez üretildi`);
    seen.add(signature);
    const { rob, traps, deepTraps, trapDepth, greedy } = chosen.metrics;
    packed.push(packLevel(id, chosen.level, [rob, traps, deepTraps, trapDepth, greedy], ROLE_CODE[plan.role]));
  }
  writeFileSync(join(OUT, `world${world}.json`), JSON.stringify(packed).replace(/\},\{"id"/g, '},\n{"id"') + '\n');
  const robs = packed.map((p) => p.m[0]);
  const mean = (values: number[]) => (values.reduce((a, b) => a + b, 0) / Math.max(1, values.length)).toFixed(1);
  console.log(
    `Dünya ${world}: ${packed.length} seviye, ROB ort. ${mean(robs)} (en az ${Math.min(...robs)}, en çok ${Math.max(...robs)}), tuzak ort. ${mean(packed.map((p) => p.m[1]))}, derin tuzak ort. ${mean(packed.map((p) => p.m[2]))}, derinlik ort. ${mean(packed.map((p) => p.m[3]))}, büyükten-başla başarısızlığı ort. %${mean(packed.map((p) => p.m[4]))}, ${((Date.now() - started) / 1000).toFixed(1)} sn`,
  );
}
if (failures > 0) {
  console.error(`${failures} seviye hedef aralığa giremedi.`);
  process.exit(1);
}
