/**
 * Seviye üretici: tersten kurar.
 *
 * Boş tahtaya önce kayalar, sonra karakterler tek tek konur; her karaktere
 * konduğu anda saydığı karakter sayısı istek olarak yazılır. Koyma sırasının
 * tersi her zaman geçerli bir çözümdür (hangi sayma kuralı olursa olsun):
 * bir karakter alınırken tahtada kalanlar, o konurken tahtada olanların aynısıdır.
 *
 * Üretici zorluğu bilmez; yalnızca çeşitli, çözümü garantili tahtalar çıkarır.
 * Zorluk `metrics.ts` ile ölçülür ve seçim `select.ts`'te yapılır.
 */
import { compile, countOf, isCounted, offsetsOf } from './board';
import { pickWeighted, type Rng } from './rng';
import { MAX_WANT, type CharacterKind, type Kind, type Level, type Tile } from './types';

/** Tahtanın kullanılabilir karelerini belirleyen şekiller: seviyeler birbirine benzemesin. */
export const SHAPES = ['full', 'ring', 'cross', 'islands', 'diamond', 'stripes', 'corners', 'hourglass', 'zigzag', 'frame2'] as const;
export type Shape = (typeof SHAPES)[number];

export interface GenSpec {
  w: number;
  h: number;
  /** Alınabilir karakter sayısı. */
  count: number;
  /** Tür ağırlıkları (0 = yok). */
  kinds: Partial<Record<CharacterKind, number>>;
  /** Kaya sayısı. */
  rocks?: number;
  shape?: Shape;
  /** Bu türden en az bu kadar olsun (öğretici seviyeler). */
  feature?: { kind: CharacterKind; min: number };
  /**
   * Dağınıklık (0–1): 0 = karakterler birbirine yapışık (çok etkileşim, zor),
   * 1 = rastgele serpilmiş (az etkileşim, kolay).
   */
  spread?: number;
  /**
   * Saflık (0–1): 1'e yaklaştıkça tek bir tür baskın olur. Tek türlü tahtada
   * tuzak olmaz; karışım arttıkça zorluk artar.
   */
  purity?: number;
}

/** Şeklin izin verdiği kareler (y*w+x → 1). */
export function shapeCells(shape: Shape, w: number, h: number): Uint8Array {
  const cells = new Uint8Array(w * h);
  const cx = (w - 1) / 2;
  const cy = (h - 1) / 2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let on = true;
      const dx = Math.abs(x - cx);
      const dy = Math.abs(y - cy);
      switch (shape) {
        case 'ring':
          on = x === 0 || y === 0 || x === w - 1 || y === h - 1 || (dx < 1 && dy < 1 && w % 2 === 1 && h % 2 === 1);
          break;
        case 'frame2':
          on = !(dx < cx - 1.4 && dy < cy - 1.4);
          break;
        case 'cross':
          on = dx <= (w >= 6 ? 1 : 0.5) || dy <= (h >= 6 ? 1 : 0.5);
          break;
        case 'islands':
          on = !(Math.abs(dx) < 0.6) && !(Math.abs(dy) < 0.6 && h % 2 === 1) && !(h % 2 === 0 && dy < 1 && w >= 6 && false);
          break;
        case 'diamond':
          on = dx / (cx + 0.6) + dy / (cy + 0.6) <= 1.05;
          break;
        case 'stripes':
          on = y % 2 === 0 || x === 0 || x === w - 1;
          break;
        case 'corners':
          on = !(dx <= 0.6 && dy <= 0.6) && !(dx < 0.6 && (y === 0 || y === h - 1)) && !(dy < 0.6 && (x === 0 || x === w - 1));
          break;
        case 'hourglass':
          on = dx <= dy + 0.6;
          break;
        case 'zigzag':
          on = (x + y) % 4 !== 3;
          break;
        default:
          on = true;
      }
      cells[y * w + x] = on ? 1 : 0;
    }
  }
  return cells;
}

const ALL_OFFSETS: readonly (readonly [number, number])[] = [
  ...offsetsOf('pofu'),
  ...offsetsOf('zipzip'),
];

export function generate(spec: GenSpec, rng: Rng): Level | null {
  const { w, h } = spec;
  const allowed = shapeCells(spec.shape ?? 'full', w, h);
  const free: number[] = [];
  allowed.forEach((on, cell) => {
    if (on) free.push(cell);
  });
  const rocks = spec.rocks ?? 0;
  if (free.length < spec.count + rocks) return null;

  const grid = new Int16Array(w * h).fill(-1);
  const tiles: Tile[] = [];
  const kinds = (Object.keys(spec.kinds) as CharacterKind[]).filter((k) => (spec.kinds[k] ?? 0) > 0);
  if (kinds.length === 0) return null;
  const kindWeights = kinds.map((k) => spec.kinds[k] as number);
  const spread = spec.spread ?? 0;
  const purity = spec.purity ?? 0;
  if (purity > 0 && kinds.length > 1) {
    // Baskın tür: ağırlıklara göre seçilir, sonra ağırlığı büyütülür.
    const dominant = pickWeighted(rng, kindWeights);
    const total = kindWeights.reduce((sum, v) => sum + v, 0);
    kindWeights[dominant] = (kindWeights[dominant] as number) + (total * purity * purity * 6);
  }

  const place = (cell: number, kind: Kind, want: number) => {
    grid[cell] = tiles.length;
    tiles.push({ x: cell % w, y: Math.floor(cell / w), kind, want });
  };

  /** Karenin çevresindeki (herhangi bir kurala göre komşu) dolu kare sayısı. */
  const crowd = (cell: number): number => {
    const x = cell % w;
    const y = Math.floor(cell / w);
    let total = 0;
    for (const [dx, dy] of ALL_OFFSETS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < w && ny < h && grid[ny * w + nx] !== -1) total++;
    }
    return total;
  };

  // Kayalar: en başta, tahtanın iç tarafına yakın yerlere.
  for (let i = 0; i < rocks; i++) {
    const options = free.filter((cell) => grid[cell] === -1);
    const weights = options.map((cell) => {
      const x = cell % w;
      const y = Math.floor(cell / w);
      const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1;
      return (edge ? 1 : 3) / (1 + crowd(cell));
    });
    const chosen = pickWeighted(rng, weights);
    if (chosen < 0) return null;
    place(options[chosen] as number, 'kaya', 0);
  }

  /** O an konmuş karakterlere göre, bu kareye konacak türün sayımı. */
  const countAt = (cell: number, kind: CharacterKind): number => {
    const x = cell % w;
    const y = Math.floor(cell / w);
    let count = 0;
    if (kind === 'durbi') {
      for (const [dx, dy] of offsetsOf('bobo')) {
        let nx = x + dx;
        let ny = y + dy;
        while (nx >= 0 && ny >= 0 && nx < w && ny < h) {
          const other = grid[ny * w + nx] as number;
          if (other !== -1 && isCounted((tiles[other] as Tile).kind)) {
            count++;
            break;
          }
          nx += dx;
          ny += dy;
        }
      }
      return count;
    }
    for (const [dx, dy] of offsetsOf(kind)) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const other = grid[ny * w + nx] as number;
      if (other !== -1 && isCounted((tiles[other] as Tile).kind)) count++;
    }
    return count;
  };

  let featured = 0;
  for (let i = 0; i < spec.count; i++) {
    const options = free.filter((cell) => grid[cell] === -1);
    if (options.length === 0) return null;
    const remaining = spec.count - i;
    const mustFeature = spec.feature !== undefined && spec.feature.min - featured >= remaining;

    let bestCell = -1;
    let bestKind: CharacterKind = kinds[0] as CharacterKind;
    let bestWant = -1;
    // Birkaç aday dene; sayımı sıfır olmayan (başkalarına bağlı) yerleşimi yeğle.
    for (let attempt = 0; attempt < 4; attempt++) {
      const weights = options.map((cell) => (i === 0 && tiles.length === 0 ? 1 : 0.15 + crowd(cell) * (1 - spread) + spread * 2));
      const cell = options[pickWeighted(rng, weights)] as number;
      const kind = mustFeature ? (spec.feature as { kind: CharacterKind }).kind : (kinds[pickWeighted(rng, kindWeights)] as CharacterKind);
      const want = countAt(cell, kind);
      if (want > MAX_WANT[kind]) continue;
      if (want > bestWant) {
        bestCell = cell;
        bestKind = kind;
        bestWant = want;
      }
      if (want > 0 && rng() < 0.7) break;
      if (rng() < spread * 0.8) break;
    }
    if (bestCell < 0) return null;
    place(bestCell, bestKind, bestWant);
    if (spec.feature && bestKind === spec.feature.kind) featured++;
  }
  if (spec.feature && featured < spec.feature.min) return null;

  // Çözüm: karakterlerin koyulma sırasının tersi.
  const solution: number[] = [];
  for (let index = tiles.length - 1; index >= 0; index--) {
    if ((tiles[index] as Tile).kind !== 'kaya') solution.push(index);
  }
  const level: Level = { w, h, tiles, solution };

  // Güvenlik: yazılan istekler gerçekten o anki sayımla aynı mı?
  const compiled = compile(level);
  for (let bit = 0; bit < compiled.n; bit++) {
    if (countOf(compiled, bit, compiled.full) < (compiled.want[bit] as number)) return null;
  }
  return level;
}
