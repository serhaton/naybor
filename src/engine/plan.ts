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
  /** Tahta boyutu: dünyanın ilk ve ikinci yarısı. */
  boards: readonly [readonly [number, number], readonly [number, number]];
  count: readonly [number, number];
  rocks: readonly [number, number];
  /** Rastgele oyun başarısızlık oranı hedefi (%). */
  rob: readonly [number, number];
}

/**
 * Dünyalar yalnızca boyutu ve zorluğu belirler; türler dünyaya değil seviyeye
 * bağlıdır (FIRST_LEVEL_OF) ve hepsi ilk 81 seviyede gelir.
 */
export const WORLDS: readonly WorldPlan[] = [
  { id: 1, boards: [[4, 4], [5, 5]], count: [6, 11], rocks: [1, 2], rob: [35, 58] },
  { id: 2, boards: [[5, 5], [5, 6]], count: [10, 15], rocks: [0, 3], rob: [48, 68] },
  { id: 3, boards: [[5, 6], [5, 6]], count: [12, 17], rocks: [0, 3], rob: [55, 74] },
  { id: 4, boards: [[5, 6], [6, 6]], count: [13, 18], rocks: [0, 3], rob: [60, 78] },
  { id: 5, boards: [[6, 6], [6, 6]], count: [14, 19], rocks: [0, 3], rob: [64, 82] },
  { id: 6, boards: [[6, 6], [6, 6]], count: [15, 20], rocks: [0, 3], rob: [68, 85] },
  { id: 7, boards: [[6, 6], [6, 7]], count: [16, 21], rocks: [0, 3], rob: [72, 88] },
  { id: 8, boards: [[6, 7], [6, 7]], count: [17, 23], rocks: [0, 4], rob: [76, 91] },
  { id: 9, boards: [[6, 7], [6, 7]], count: [18, 24], rocks: [0, 4], rob: [80, 94] },
];

/**
 * Türün ilk göründüğü seviye. Yeni bir tür 10–20 seviyede bir gelir: oyuncu
 * aynı iki karakterle onlarca seviye oynamaz.
 */
export const FIRST_LEVEL_OF: Record<Kind, number> = {
  bobo: 1,
  kiki: 7,
  durbi: 21,
  kaya: 31,
  pofu: 41,
  puf: 61,
  zipzip: 81,
};

/** Tür ağırlıkları (seviyede o tür açıksa). */
const KIND_WEIGHTS: Record<CharacterKind, number> = { bobo: 3, kiki: 3, durbi: 2.5, pofu: 2.5, puf: 2, zipzip: 2.5 };
/** Yeni tür, geldikten sonra bu kadar seviye boyunca öne çıkar. */
const FRESH_LEVELS = 20;
/** Her yeni türün ilk dört seviyesi öğreticidir. */
const TEACH_LEVELS = 4;

/** Bu seviyede öğretilen tür ve adımı (0–3); yoksa null. */
function teaching(levelId: number): { kind: Kind; step: number } | null {
  for (const kind of Object.keys(FIRST_LEVEL_OF) as Kind[]) {
    const first = FIRST_LEVEL_OF[kind];
    if (kind !== 'bobo' && levelId >= first && levelId < first + TEACH_LEVELS) return { kind, step: levelId - first };
  }
  return null;
}

/** Bu seviyede hâlâ "yeni" sayılan karakter türü (kaya hariç); yoksa null. */
function freshKind(levelId: number): CharacterKind | null {
  for (const kind of Object.keys(KIND_WEIGHTS) as CharacterKind[]) {
    const first = FIRST_LEVEL_OF[kind];
    if (kind !== 'bobo' && levelId >= first && levelId < first + FRESH_LEVELS) return kind;
  }
  return null;
}

/** Yönlendirmeli (parmak işaretli) ilk seviyeler; bunlarda reklam ve banner yoktur. */
export const TUTORIAL_LEVELS = 6;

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
  /** "Büyük sayıdan başla" taktiğinin en az başarısızlık oranı (%). */
  minGreedy: number;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

const SHAPES_SMALL: readonly Shape[] = ['full', 'full', 'diamond', 'corners', 'ring'];
const SHAPES_ALL: readonly Shape[] = ['full', 'full', 'full', 'ring', 'cross', 'islands', 'diamond', 'stripes', 'corners', 'hourglass', 'zigzag', 'frame2'];

export function roleOf(levelId: number): Role {
  if (levelId <= TUTORIAL_LEVELS) return 'tutorial';
  if (teaching(levelId)) return 'teach';
  const local = levelId - firstLevelOfWorld(worldOf(levelId)) + 1;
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
    const count = [3, 4, 5, 5, 6, 7][levelId - 1] as number;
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
      minGreedy: 0,
    };
  }

  // Testere dişi: dünya boyunca yükselen taban + onluk içinde yükselen diş.
  const ramp = clamp(0.25 * t + 0.75 * decade * (0.55 + 0.45 * t), 0, 1);
  let center = lerp(robLo, robHi, ramp);
  let count = Math.round(lerp(countLo, countHi, clamp(0.5 * t + 0.5 * decade, 0, 1)));
  let window = 6;
  const rocksOpen = levelId >= FIRST_LEVEL_OF.kaya;
  let rocks = rocksOpen ? Math.round(lerp(plan.rocks[0], plan.rocks[1], ((levelId * 7) % 10) / 9)) : 0;
  const kinds: Partial<Record<CharacterKind, number>> = {};
  for (const kind of Object.keys(KIND_WEIGHTS) as CharacterKind[]) if (levelId >= FIRST_LEVEL_OF[kind]) kinds[kind] = KIND_WEIGHTS[kind];
  let feature: GenSpec['feature'];
  let shapes = w * h <= 20 ? SHAPES_SMALL : SHAPES_ALL;
  let board: readonly [number, number] = [w, h];

  // Yeni tür geldikten sonra bir süre biraz daha sık görünsün.
  const fresh = freshKind(levelId);
  if (fresh) kinds[fresh] = (kinds[fresh] ?? 1) * 1.4;
  const teach = teaching(levelId);

  if (teach) {
    const { kind, step } = teach;
    count = Math.max(5, countLo - 1 + step);
    center = lerp(Math.max(0, robLo - 30), Math.max(8, robLo - 8), step / 3);
    if (step === 0) center = Math.min(center, 8);
    window = 8;
    shapes = ['full'];
    if (kind === 'kaya') rocks = 1 + Math.floor(step / 2);
    else {
      rocks = Math.min(rocks, 1);
      kinds[kind] = (kinds[kind] ?? 1) * 2;
      feature = { kind, min: step === 0 ? 1 : 2 };
    }
  } else if (role === 'big') {
    count = Math.min(countHi + 2, Math.round(lerp(countLo + 3, countHi + 2, t)));
    center = lerp(robLo + (robHi - robLo) * 0.7, robHi + 3, t);
    window = 7;
    shapes = ['full', 'full', 'frame2', 'diamond', 'stripes'];
  } else if (role === 'breather') {
    count = Math.max(countLo - 1, Math.round(lerp(countLo, countLo + 2, t)));
    center = Math.max(4, robLo - 14 + 8 * t);
    window = 7;
  } else if (role === 'brain') {
    count = world <= 2 ? 6 : world <= 5 ? 7 : 8;
    center = lerp(robLo + 5, robHi, t);
    window = 10;
    rocks = Math.min(rocks, 1);
    board = world <= 1 ? [4, 4] : [5, 5];
    shapes = ['full'];
  }

  // Derin tuzak istenen seviyelerde aralık biraz genişler (bu tahtalar doğal olarak daha zordur).
  const wantsDeep = role === 'brain' || role === 'big' || (role === 'normal' && world >= 2 && levelId % 2 === 0);
  if (wantsDeep && role !== 'brain') window += world >= 5 ? 4 : 2;
  if (role === 'brain' && world === 1) window += 4;
  // Sıkı şartlı tahtalar (derin tuzak, taktiğe dayanıklılık) zor tarafa kayar: üst sınır daha geniş.
  const slack = role === 'brain' ? (world === 1 ? 16 : 8) : role === 'big' ? (world === 1 ? 8 : 5) : wantsDeep ? 5 : 0;
  const available = Object.keys(kinds).length;
  // 4×4 tahtaya 10 karakter sığar ama sıkışır: üst sınır.
  count = Math.min(count, Math.floor(board[0] * board[1] * 0.62) - rocks);

  return {
    id: levelId,
    world,
    role,
    spec: { w: board[0], h: board[1], count, kinds, rocks, feature },
    shapes,
    rob: [Math.max(0, Math.round(center - window)), Math.min(97, Math.round(center + window + slack))],
    introduces,
    minKinds: Math.min(available, count <= 6 ? 2 : world <= 1 ? 2 : world <= 2 ? 3 : 4),
    maxShare: count <= 6 ? 0.8 : world <= 1 ? 0.7 : 0.55,
    // Yeni tür çoğu seviyede görünsün (her dört seviyeden üçünde).
    require: [
      ...(teach && teach.kind !== 'kaya' ? [teach.kind] : fresh && levelId % 4 !== 0 ? [fresh] : []),
      ...(rocks > 0 ? (['kaya'] as const) : []),
    ],
    minTraps: teach && center < 10 ? 0 : 1,
    minDeepTraps: role === 'brain' ? (world >= 3 ? 2 : 1) : wantsDeep ? 1 : 0,
    // Öğretici ve nefes seviyeleri dışında "büyük sayıdan başla" taktiği çıkmaza girmeli.
    minGreedy: role === 'big' || role === 'brain' ? 80 : role === 'normal' ? (world >= 3 ? 60 : 50) : 0,
  };
}
