// Seviye raporu: dünya başına zorluk özeti (ROB, tuzak, derin tuzak, tahta, karakter sayısı).
// Çalıştır: npm run levels:report
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { PackedLevel } from '../src/engine/codec';

const rows: string[] = ['| Dünya | Seviye | Karakter (ort.) | ROB ort. | ROB min–maks | Tuzak ort. | Derin tuzak ort. | Büyük seviye ROB |', '|---|---|---|---|---|---|---|---|'];
let total = 0;
for (let world = 1; world <= 9; world++) {
  const levels = JSON.parse(readFileSync(join(__dirname, '..', 'assets', 'levels', `world${world}.json`), 'utf8')) as PackedLevel[];
  total += levels.length;
  const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / Math.max(1, values.length);
  const rob = levels.map((l) => l.m[0]);
  const big = levels.filter((l) => l.r === 'b').map((l) => l.m[0]);
  const count = levels.map((l) => l.t.filter((t) => t[2] !== 3).length);
  rows.push(
    `| ${world} | ${levels[0]?.id}–${levels[levels.length - 1]?.id} | ${mean(count).toFixed(1)} | ${mean(rob).toFixed(1)} | ${Math.min(...rob)}–${Math.max(...rob)} | ${mean(levels.map((l) => l.m[1])).toFixed(1)} | ${mean(levels.map((l) => l.m[2])).toFixed(1)} | ${mean(big).toFixed(0)} |`,
  );
}
console.log(rows.join('\n'));
console.log(`\nToplam ${total} seviye.`);
