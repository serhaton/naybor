/**
 * 360 seviye: geliştirme sırasında üretilip çözücüyle ölçülmüş JSON dosyaları
 * (scripts/generate-levels.ts → assets/levels). Cihazda üretim yoktur.
 */
import { compile, unpackLevel, type Compiled, type Level, type PackedLevel } from '@/engine';

const PACKS: PackedLevel[][] = [
  require('../../assets/levels/world1.json'),
  require('../../assets/levels/world2.json'),
  require('../../assets/levels/world3.json'),
  require('../../assets/levels/world4.json'),
  require('../../assets/levels/world5.json'),
  require('../../assets/levels/world6.json'),
  require('../../assets/levels/world7.json'),
  require('../../assets/levels/world8.json'),
  require('../../assets/levels/world9.json'),
];

const byId = new Map<number, PackedLevel>();
for (const pack of PACKS) for (const packed of pack) byId.set(packed.id, packed);

export const levelCount = byId.size;

export function packedLevel(id: number): PackedLevel | undefined {
  return byId.get(id);
}

const cache = new Map<number, Level>();

export function getLevel(id: number): Level | undefined {
  let level = cache.get(id);
  if (!level) {
    const packed = byId.get(id);
    if (!packed) return undefined;
    level = unpackLevel(packed);
    cache.set(id, level);
  }
  return level;
}

export function compileLevel(id: number): Compiled | undefined {
  const level = getLevel(id);
  return level ? compile(level) : undefined;
}

/** Büyük seviye mi (her 10. seviye)? Özel çerçeveyle gösterilir. */
export function isBigLevel(id: number): boolean {
  return byId.get(id)?.r === 'b';
}
