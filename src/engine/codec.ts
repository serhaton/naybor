/** Seviyelerin depodaki (assets/levels/*.json) sıkı biçimi ve çözümü. */
import { KINDS, type Kind, type Level, type Tile } from './types';

/** [x, y, tür kodu, istek] */
export type PackedTile = readonly [number, number, number, number];

export interface PackedLevel {
  id: number;
  w: number;
  h: number;
  /** Karakterler. */
  t: PackedTile[];
  /** Çözüm: t dizinleri. */
  s: number[];
  /** Ölçümler: [ROB %, tuzak, derin tuzak, tuzak derinliği, "büyük sayıdan başla" başarısızlığı %]. */
  m: readonly [number, number, number, number, number];
  /** Rol: n(ormal) b(ig) r(breather) z(ekâ) t(each) u(tutorial). */
  r: string;
}

export function packLevel(id: number, level: Level, metrics: PackedLevel['m'], role: string): PackedLevel {
  return {
    id,
    w: level.w,
    h: level.h,
    t: level.tiles.map((tile) => [tile.x, tile.y, KINDS.indexOf(tile.kind), tile.want] as const),
    s: [...level.solution],
    m: metrics,
    r: role,
  };
}

export function unpackLevel(packed: PackedLevel): Level {
  const tiles: Tile[] = packed.t.map(([x, y, kindCode, want]) => {
    const kind = KINDS[kindCode] as Kind | undefined;
    if (!kind) throw new Error(`Bilinmeyen tür kodu: ${kindCode}`);
    return { x, y, kind, want };
  });
  return { w: packed.w, h: packed.h, tiles, solution: [...packed.s] };
}
