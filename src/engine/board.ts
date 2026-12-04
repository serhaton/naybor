/**
 * Tahta ve sayma kuralları.
 *
 * Bir seviye `compile` ile çözücünün ve oyunun kullandığı hızlı biçime çevrilir.
 * Oyun durumu tek bir sayıdır: hâlâ tahtada duran karakterlerin bit maskesi
 * (`bit i` = i. alınabilir karakter). Kayalar maskede yer almaz, hep dururlar.
 *
 * Bütün sayma kuralları "tahtada o an duran karakterlerin bir alt kümesini say"
 * biçimindedir; bu yüzden bir karakterin sayımı asla artmaz ve
 * "sayım < istek" kalıcı bir kilittir. Yeni tür eklenirse bu özellik korunmalıdır.
 */
import { MAX_CHARACTERS, type Kind, type Level, type Tile } from './types';

const ORTHO: readonly (readonly [number, number])[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
const DIAGONAL: readonly (readonly [number, number])[] = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];
const AROUND: readonly (readonly [number, number])[] = [...ORTHO, ...DIAGONAL];
const KNIGHT: readonly (readonly [number, number])[] = [
  [1, -2],
  [2, -1],
  [2, 1],
  [1, 2],
  [-1, 2],
  [-2, 1],
  [-2, -1],
  [-1, -2],
];

/** Türün baktığı kareler (Dürbi hariç: o ışın atar). Kaya hiçbir yere bakmaz. */
export function offsetsOf(kind: Kind): readonly (readonly [number, number])[] {
  switch (kind) {
    case 'bobo':
    case 'puf':
      return ORTHO;
    case 'kiki':
      return DIAGONAL;
    case 'pofu':
      return AROUND;
    case 'zipzip':
      return KNIGHT;
    default:
      return [];
  }
}

/** Bu türü başkaları sayar mı? Puf'u kimse saymaz (Dürbi de içinden görür). */
export function isCounted(kind: Kind): boolean {
  return kind !== 'puf';
}

export interface Compiled {
  level: Level;
  w: number;
  h: number;
  /** Alınabilir karakter sayısı. */
  n: number;
  /** Bütün karakterler tahtadayken maske. */
  full: number;
  /** tiles dizini → bit (kaya için -1). */
  bitOf: Int8Array;
  /** bit → tiles dizini. */
  tileOf: Int8Array;
  /** Kare (y*w+x) → tiles dizini ya da -1. */
  grid: Int16Array;
  want: Int8Array;
  /** Kayalardan gelen, hiç değişmeyen sayım. */
  base: Int8Array;
  /** Dürbi dışındaki türler: sayılan karakterlerin maskesi. Dürbi için 0. */
  mask: Int32Array;
  /** Dürbi: dört yönün ışın maskeleri (bit*4 + yön). Kayayla biten ışın `base`e eklenmiştir. */
  rays: Int32Array;
  isDurbi: Uint8Array;
}

export function compile(level: Level): Compiled {
  const { w, h, tiles } = level;
  const grid = new Int16Array(w * h).fill(-1);
  const bitOf = new Int8Array(tiles.length).fill(-1);
  const tileList: number[] = [];
  tiles.forEach((tile, index) => {
    if (tile.x < 0 || tile.y < 0 || tile.x >= w || tile.y >= h) throw new Error('Tahta dışında karakter');
    const cell = tile.y * w + tile.x;
    if (grid[cell] !== -1) throw new Error('Aynı karede iki karakter');
    grid[cell] = index;
    if (tile.kind !== 'kaya') {
      bitOf[index] = tileList.length;
      tileList.push(index);
    }
  });
  const n = tileList.length;
  if (n > MAX_CHARACTERS) throw new Error(`En çok ${MAX_CHARACTERS} karakter olabilir`);

  const want = new Int8Array(n);
  const base = new Int8Array(n);
  const mask = new Int32Array(n);
  const rays = new Int32Array(n * 4);
  const isDurbi = new Uint8Array(n);

  for (let bit = 0; bit < n; bit++) {
    const tile = tiles[tileList[bit] as number] as Tile;
    want[bit] = tile.want;
    if (tile.kind === 'durbi') {
      isDurbi[bit] = 1;
      for (let d = 0; d < 4; d++) {
        const [dx, dy] = ORTHO[d] as readonly [number, number];
        let x = tile.x + dx;
        let y = tile.y + dy;
        let ray = 0;
        while (x >= 0 && y >= 0 && x < w && y < h) {
          const other = grid[y * w + x] as number;
          if (other !== -1) {
            const kind = (tiles[other] as Tile).kind;
            if (kind === 'kaya') {
              // Işın kayada biter: arada kim kalırsa kalsın bu yön hep 1 sayar.
              base[bit] = (base[bit] as number) + 1;
              ray = 0;
              break;
            }
            if (isCounted(kind)) ray |= 1 << (bitOf[other] as number);
          }
          x += dx;
          y += dy;
        }
        rays[bit * 4 + d] = ray;
      }
      continue;
    }
    for (const [dx, dy] of offsetsOf(tile.kind)) {
      const x = tile.x + dx;
      const y = tile.y + dy;
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const other = grid[y * w + x] as number;
      if (other === -1) continue;
      const kind = (tiles[other] as Tile).kind;
      if (kind === 'kaya') base[bit] = (base[bit] as number) + 1;
      else if (isCounted(kind)) mask[bit] = (mask[bit] as number) | (1 << (bitOf[other] as number));
    }
  }

  return {
    level,
    w,
    h,
    n,
    full: n === 0 ? 0 : n >= 31 ? 0x7fffffff : (1 << n) - 1,
    bitOf,
    tileOf: Int8Array.from(tileList),
    grid,
    want,
    base,
    mask,
    rays,
    isDurbi,
  };
}

export function popcount(v: number): number {
  v = v - ((v >>> 1) & 0x55555555);
  v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
  return (((v + (v >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

/** `bit` numaralı karakterin `present` durumundaki sayımı. */
export function countOf(c: Compiled, bit: number, present: number): number {
  const base = c.base[bit] as number;
  if (c.isDurbi[bit]) {
    const r = bit * 4;
    return (
      base +
      (present & (c.rays[r] as number) ? 1 : 0) +
      (present & (c.rays[r + 1] as number) ? 1 : 0) +
      (present & (c.rays[r + 2] as number) ? 1 : 0) +
      (present & (c.rays[r + 3] as number) ? 1 : 0)
    );
  }
  return base + popcount(present & (c.mask[bit] as number));
}

export type Mood = 'ready' | 'crowded' | 'locked';

export function moodOf(c: Compiled, bit: number, present: number): Mood {
  const count = countOf(c, bit, present);
  const want = c.want[bit] as number;
  return count === want ? 'ready' : count > want ? 'crowded' : 'locked';
}

export function isReady(c: Compiled, bit: number, present: number): boolean {
  return (present & (1 << bit)) !== 0 && countOf(c, bit, present) === (c.want[bit] as number);
}

/** Şu an alınabilir karakterlerin maskesi. */
export function readyMask(c: Compiled, present: number): number {
  let ready = 0;
  for (let bit = 0; bit < c.n; bit++) {
    if (present & (1 << bit) && countOf(c, bit, present) === (c.want[bit] as number)) ready |= 1 << bit;
  }
  return ready;
}

/** Kilitli (sayım < istek) karakterlerin maskesi. Boş değilse konum çözümsüzdür. */
export function lockedMask(c: Compiled, present: number): number {
  let locked = 0;
  for (let bit = 0; bit < c.n; bit++) {
    if (present & (1 << bit) && countOf(c, bit, present) < (c.want[bit] as number)) locked |= 1 << bit;
  }
  return locked;
}

function tilePresent(c: Compiled, tileIndex: number, present: number): boolean {
  const bit = c.bitOf[tileIndex] as number;
  return bit === -1 || (present & (1 << bit)) !== 0;
}

/**
 * Bir karakterin o an saydığı karakterler (tiles dizinleri, kayalar dahil).
 * Basılı tutma önizlemesi ve testler bunu kullanır; çözücü `countOf`'u kullanır.
 */
export function seenTiles(c: Compiled, tileIndex: number, present: number): number[] {
  const { tiles } = c.level;
  const tile = tiles[tileIndex] as Tile;
  const seen: number[] = [];
  if (tile.kind === 'kaya') return seen;
  if (tile.kind === 'durbi') {
    for (const [dx, dy] of ORTHO) {
      let x = tile.x + dx;
      let y = tile.y + dy;
      while (x >= 0 && y >= 0 && x < c.w && y < c.h) {
        const other = c.grid[y * c.w + x] as number;
        if (other !== -1 && tilePresent(c, other, present) && isCounted((tiles[other] as Tile).kind)) {
          seen.push(other);
          break;
        }
        x += dx;
        y += dy;
      }
    }
    return seen;
  }
  for (const [dx, dy] of offsetsOf(tile.kind)) {
    const x = tile.x + dx;
    const y = tile.y + dy;
    if (x < 0 || y < 0 || x >= c.w || y >= c.h) continue;
    const other = c.grid[y * c.w + x] as number;
    if (other !== -1 && tilePresent(c, other, present) && isCounted((tiles[other] as Tile).kind)) seen.push(other);
  }
  return seen;
}

/** Tahta temiz mi (alınabilir karakter kalmadı mı)? */
export function isCleared(present: number): boolean {
  return present === 0;
}
