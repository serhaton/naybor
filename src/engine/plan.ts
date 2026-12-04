/**
 * 360 seviyenin planı: her seviye için tahta boyutu, karakter sayısı, türler ve
 * hedef zorluk aralığı. Zorluk düz bir rampa değil, testere dişidir:
 *
 *  - her dünyanın ilk seviyeleri yeni türü öğretir ve kolaydır ("teach"),
 *  - her 10. seviye "büyük seviye"dir: kalabalık, aralığın üst ucunda ("big"),
 *  - büyük seviyeden hemen sonra bir "nefes" seviyesi gelir ("breather"),
 *  - her onlukta bir tane az karakterli ama dar çözümlü "zekâ" seviyesi vardır ("brain").
 *
 * Buradaki aralıklar üretimden sonraki ölçümlere göre ayarlanmıştır (bkz. docs/DECISIONS.md).
 */
import type { GenSpec, Shape } from './generator';
import type { CharacterKind, Kind } from './types';

export const LEVEL_COUNT = 360;
export const WORLD_COUNT = 9;
export const LEVELS_PER_WORLD = 40;

export type Role = 'tutorial' | 'teach' | 'normal' | 'big' | 'breather' | 'brain';

export interface WorldPlan {
  id: number;
  /** Bu dünyada tanışılan tür (yoksa null). */
  newKind: Kind | null;
  /** Tahta boyutu: dünyanın ilk ve ikinci yarısı. */
  boards: readonly [readonly [number, number], readonly [number, number]];
  count: readonly [number, number];
  kinds: Partial<Record<CharacterKind, number>>;
  rocks: readonly [number, number];
  /** Rastgele oyun başarısızlık oranı hedefi (%). */
  rob: readonly [number, number];
}

export const WORLDS: readonly WorldPlan[] = [
  { id: 1, newKind: 'kiki', boards: [[4, 4], [5, 5]], count: [4, 10], kinds: { bobo: 6, kiki: 4 }, rocks: [0, 0], rob: [10, 30] },
  { id: 2, newKind: null, boards: [[5, 5], [5, 5]], count: [8, 13], kinds: { bobo: 5, kiki: 5 }, rocks: [0, 0], rob: [25, 45] },
  { id: 3, newKind: 'durbi', boards: [[5, 5], [5, 6]], count: [10, 15], kinds: { bobo: 4, kiki: 3, durbi: 3 }, rocks: [0, 0], rob: [35, 55] },
  { id: 4, newKind: 'kaya', boards: [[5, 6], [5, 6]], count: [11, 16], kinds: { bobo: 4, kiki: 3, durbi: 3 }, rocks: [1, 4], rob: [40, 60] },
  { id: 5, newKind: 'pofu', boards: [[5, 6], [6, 6]], count: [12, 18], kinds: { bobo: 3, kiki: 3, durbi: 2, pofu: 3 }, rocks: [0, 3], rob: [45, 65] },
  { id: 6, newKind: 'puf', boards: [[6, 6], [6, 6]], count: [13, 19], kinds: { bobo: 3, kiki: 3, durbi: 2, pofu: 2, puf: 2.5 }, rocks: [0, 3], rob: [50, 70] },
  { id: 7, newKind: 'zipzip', boards: [[6, 6], [6, 6]], count: [14, 20], kinds: { bobo: 3, kiki: 2.5, durbi: 2, pofu: 2, puf: 1.5, zipzip: 3 }, rocks: [0, 3], rob: [55, 75] },
  { id: 8, newKind: null, boards: [[6, 7], [6, 7]], count: [16, 22], kinds: { bobo: 3, kiki: 3, durbi: 2.5, pofu: 2.5, puf: 2, zipzip: 2.5 }, rocks: [0, 4], rob: [60, 80] },
  { id: 9, newKind: null, boards: [[6, 7], [6, 7]], count: [18, 24], kinds: { bobo: 3, kiki: 3, durbi: 3, pofu: 3, puf: 2, zipzip: 3 }, rocks: [0, 4], rob: [70, 90] },
];

/** Türün ilk göründüğü seviye. */
export const FIRST_LEVEL_OF: Record<Kind, number> = {
  bobo: 1,
  kiki: 9,
  durbi: 81,
  kaya: 121,
  pofu: 161,
  puf: 201,
  zipzip: 241,
};

/** Yönlendirmeli (parmak işaretli) ilk seviyeler; bunlarda reklam ve banner yoktur. */
export const TUTORIAL_LEVELS = 8;

export function worldOf(levelId: number): number {
  return Math.min(WORLD_COUNT, Math.floor((levelId - 1) / LEVELS_PER_WORLD) + 1);
}

export function firstLevelOfWorld(world: number): number {
  return (world - 1) * LEVELS_PER_WORLD + 1;
}

export interface LevelPlan {
  id: number;
  world: number;
  role: Role;
  /** Üreticiye verilecek tarif; `shapes` içinden tohuma göre biri seçilir. */
  spec: GenSpec;
  shapes: readonly Shape[];
  /** Kabul aralığı (ROB %). */
  rob: readonly [number, number];
  /** Bu seviyede ilk kez görünen tür (tanışma kartı). */
  introduces: Kind | null;
  /** Karışım kuralları: en az tür sayısı, tek türün en çok payı, bulunması gereken türler. */
  minKinds: number;
  maxShare: number;
  require: readonly Kind[];
  minTraps: number;
  /** En az derin tuzak (hemen görünmeyen hata) sayısı. */
  minDeepTraps: number;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

const SHAPES_SMALL: readonly Shape[] = ['full', 'full', 'diamond', 'corners', 'ring'];
const SHAPES_ALL: readonly Shape[] = ['full', 'full', 'full', 'ring', 'cross', 'islands', 'diamond', 'stripes', 'corners', 'hourglass', 'zigzag', 'frame2'];

export function roleOf(levelId: number): Role {
  if (levelId <= TUTORIAL_LEVELS) return 'tutorial';
  const world = worldOf(levelId);
  const local = levelId - firstLevelOfWorld(world) + 1;
  const plan = WORLDS[world - 1] as WorldPlan;
  // Dünya 1'de Kiki 9. seviyede gelir: öğretici seviyeler 9–12.
  if (world === 1 ? levelId >= 9 && levelId <= 12 : plan.newKind !== null && local <= 4) return 'teach';
  if (local % 10 === 0) return 'big';
  if (local % 10 === 1 && local > 1) return 'breather';
  if (local % 10 === 5 && local > 5) return 'brain';
  return 'normal';
}

export function planLevel(levelId: number): LevelPlan {
  const world = worldOf(levelId);
  const plan = WORLDS[world - 1] as WorldPlan;
  const local = levelId - firstLevelOfWorld(world) + 1; // 1..40
  const role = roleOf(levelId);
  const t = (local - 1) / (LEVELS_PER_WORLD - 1); // dünya içi ilerleme
  const decade = ((local - 1) % 10) / 9; // onluk içi ilerleme
  const [w, h] = (local <= 20 ? plan.boards[0] : plan.boards[1]) as readonly [number, number];
  const [robLo, robHi] = plan.rob;
  const [countLo, countHi] = plan.count;
  const introduces = (Object.keys(FIRST_LEVEL_OF) as Kind[]).find((k) => FIRST_LEVEL_OF[k] === levelId && k !== 'bobo') ?? null;

  // Tutorial: yalnızca Bobo, tuzak yok.
  if (role === 'tutorial') {
    const count = [3, 4, 4, 5, 5, 6, 6, 7][levelId - 1] as number;
    return {
      id: levelId,
      world,
      role,
      spec: { w: 4, h: 4, count, kinds: { bobo: 1 } },
      shapes: ['full'],
      rob: [0, 0],
      introduces: null,
      minKinds: 1,
      maxShare: 1,
      require: [],
      minTraps: 0,
      minDeepTraps: 0,
    };
  }

  // Testere dişi: dünya boyunca yükselen taban + onluk içinde yükselen diş.
  const ramp = clamp(0.25 * t + 0.75 * decade * (0.55 + 0.45 * t), 0, 1);
  let center = lerp(robLo, robHi, ramp);
  let count = Math.round(lerp(countLo, countHi, clamp(0.5 * t + 0.5 * decade, 0, 1)));
  let window = 6;
  let rocks = Math.round(lerp(plan.rocks[0], plan.rocks[1], ((levelId * 7) % 10) / 9));
  let kinds = { ...plan.kinds };
  let feature: GenSpec['feature'];
  let shapes = w * h <= 20 ? SHAPES_SMALL : SHAPES_ALL;
  let board: readonly [number, number] = [w, h];

  const newKind = plan.newKind;
  // Yeni tür geldikten sonra o dünyada biraz daha sık görünsün.
  if (newKind && newKind !== 'kaya') kinds[newKind] = (kinds[newKind] ?? 1) * 1.4;
  // Dünya 1: Kiki 9. seviyeden önce yok (yalnızca tutorial zaten), sonra var.

  if (role === 'teach') {
    const step = world === 1 ? levelId - 9 : local - 1; // 0..3
    count = clamp(countLo - 2 + step, 4, countLo + 1);
    if (world === 1) count = 5 + step;
    center = lerp(Math.max(0, robLo - 28), Math.max(8, robLo - 8), step / 3);
    if (step === 0) center = Math.min(center, 8);
    window = 8;
    shapes = ['full'];
    if (world === 1) board = [4, 4];
    if (newKind === 'kaya') rocks = 1 + Math.floor(step / 2);
    else if (newKind) {
      rocks = 0;
      kinds[newKind as CharacterKind] = (kinds[newKind as CharacterKind] ?? 1) * 2;
      feature = { kind: newKind as CharacterKind, min: step === 0 ? 1 : 2 };
    }
  } else if (role === 'big') {
    count = Math.min(countHi + 2, Math.round(lerp(countLo + 3, countHi + 2, t)));
    center = lerp(robLo + (robHi - robLo) * 0.7, robHi + 3, t);
    window = 7;
    shapes = ['full', 'full', 'frame2', 'diamond', 'stripes'];
  } else if (role === 'breather') {
    count = Math.max(countLo - 1, Math.round(lerp(countLo, countLo + 2, t)));
    center = Math.max(4, robLo - 12 + 8 * t);
    window = 7;
  } else if (role === 'brain') {
    count = world <= 2 ? 5 : world <= 5 ? 6 : 7;
    center = lerp(robLo + 5, robHi, t);
    window = 10;
    rocks = Math.min(rocks, 1);
    board = world <= 2 ? [4, 4] : [5, 5];
    shapes = ['full'];
  }

  if (newKind !== 'kaya' && world < 4) rocks = 0;
  if (world === 1 && local > 12 && local <= 20) board = [4, 4];
  if (world === 1 && local > 20) board = role === 'brain' ? [4, 4] : [5, 5];
  // Derin tuzak istenen seviyelerde aralık biraz genişler (bu tahtalar doğal olarak daha zordur).
  if (world >= 5 && (role === 'big' || (role === 'normal' && levelId % 2 === 0))) window += 4;
  else if (world >= 3 && role === 'normal' && levelId % 2 === 0) window += 2;
  if (role === 'brain' && world === 1) window += 4;
  const available = Object.values(kinds).filter((v) => (v ?? 0) > 0).length;
  // 4×4 tahtaya 10 karakter sığar ama sıkışır: üst sınır.
  count = Math.min(count, Math.floor(board[0] * board[1] * 0.62));

  return {
    id: levelId,
    world,
    role,
    spec: { w: board[0], h: board[1], count, kinds, rocks, feature },
    shapes,
    rob: [Math.max(0, Math.round(center - window)), Math.min(97, Math.round(center + window))],
    introduces,
    minKinds: Math.min(available, count <= 6 ? 2 : world <= 2 ? 2 : world <= 5 ? 3 : 4),
    maxShare: count <= 6 ? 0.8 : world <= 2 ? 0.7 : 0.55,
    // Dünyanın yeni türü çoğu seviyede görünsün (her dört seviyeden üçünde).
    require: [
      ...(newKind && newKind !== 'kaya' && (role === 'teach' || levelId % 4 !== 0) ? [newKind] : []),
      ...(rocks > 0 ? (['kaya'] as const) : []),
    ],
    minTraps: role === 'teach' && center < 10 ? 0 : 1,
    minDeepTraps:
      role === 'brain'
        ? world >= 5 ? 2 : 1
        : role === 'big'
          ? world >= 2 ? 1 : 0
          : role === 'normal' && world >= 3 && levelId % 2 === 0
            ? 1
            : 0,
  };
}
