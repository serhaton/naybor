/**
 * Bir tahtanın oynanışı: saf durum makinesi (React'ten bağımsız, testlenir).
 * Kampanya, Günün Bulmacası ve Sonsuz mod aynı makineyi kullanır.
 *
 * Durum = tahtadaki karakterlerin maskesi + geçmiş + puan ve yardım sayaçları.
 */
import { countOf, lockedMask, nextCombo, popcount, readyMask, removalPoints, starsFor, type Compiled, type Solver } from '@/engine';

export type SessionStatus = 'playing' | 'stuck' | 'won';
export type StuckReason = 'locked' | 'blocked';

interface Step {
  present: number;
  points: number;
}

export interface Session {
  present: number;
  /** Her hamleden önceki durumlar (geri alma yığını). */
  history: Step[];
  points: number;
  combo: number;
  maxCombo: number;
  lastMoveAt: number | null;
  undosUsed: number;
  /** Yapılan bütün çıkarma hamleleri: geri alınanlar ve önceki denemeler dahil (yıldız hesabı). */
  moves: number;
  /** Kalan geri alma hakkı; sınırsızsa Infinity. */
  undosLeft: number;
  hintsUsed: number;
  rescues: number;
  /** Parlayan ipucu karakteri (bit) ya da -1. */
  hintBit: number;
  status: SessionStatus;
  stuckReason: StuckReason | null;
  /** Paylaşım izi: g doğru hamle, u geri alma, h ipucu, r kurtarma. */
  trail: string;
  /** Son hamlenin kazancı (uçan puan yazısı için). */
  lastGain: { points: number; combo: number; bit: number; serial: number } | null;
}

export interface SessionRules {
  /** Geri alma oturumda sınırsız mı? Oyun ekranı her zaman sınırsız açar; günlük hakları kendisi sayar (game/helpRights.ts). */
  unlimitedUndo: boolean;
  freeUndos: number;
}

/** `movesBefore`: baştan başlatılan önceki denemelerde yapılan hamleler (yıldız hesabında boşa gider). */
export function startSession(c: Compiled, rules: SessionRules, movesBefore = 0): Session {
  return {
    present: c.full,
    history: [],
    points: 0,
    combo: 0,
    maxCombo: 0,
    lastMoveAt: null,
    undosUsed: 0,
    moves: movesBefore,
    undosLeft: rules.unlimitedUndo ? Infinity : rules.freeUndos,
    hintsUsed: 0,
    rescues: 0,
    hintBit: -1,
    status: statusOf(c, c.full).status,
    stuckReason: null,
    trail: '',
    lastGain: null,
  };
}

function statusOf(c: Compiled, present: number): { status: SessionStatus; stuckReason: StuckReason | null } {
  if (present === 0) return { status: 'won', stuckReason: null };
  if (lockedMask(c, present) !== 0) return { status: 'stuck', stuckReason: 'locked' };
  if (readyMask(c, present) === 0) return { status: 'stuck', stuckReason: 'blocked' };
  return { status: 'playing', stuckReason: null };
}

export type TapResult = 'removed' | 'crowded' | 'locked' | 'ignored';

/** Karaktere dokunuldu. Hazırsa çıkar; değilse durum değişmez. */
export function tapBit(session: Session, c: Compiled, bit: number, now: number): { session: Session; result: TapResult } {
  if (session.status !== 'playing' || bit < 0 || !(session.present & (1 << bit))) return { session, result: 'ignored' };
  const count = countOf(c, bit, session.present);
  const want = c.want[bit] as number;
  if (count !== want) return { session, result: count > want ? 'crowded' : 'locked' };
  const present = session.present & ~(1 << bit);
  const combo = nextCombo(session.combo, session.lastMoveAt === null ? null : now - session.lastMoveAt);
  const gained = removalPoints(combo);
  return {
    result: 'removed',
    session: {
      ...session,
      present,
      history: [...session.history, { present: session.present, points: session.points }],
      points: session.points + gained,
      combo,
      maxCombo: Math.max(session.maxCombo, combo),
      lastMoveAt: now,
      moves: session.moves + 1,
      hintBit: -1,
      trail: session.trail + 'g',
      lastGain: { points: gained, combo, bit, serial: (session.lastGain?.serial ?? 0) + 1 },
      ...statusOf(c, present),
    },
  };
}

export function canUndo(session: Session): boolean {
  return session.history.length > 0 && session.status !== 'won';
}

/** Son hamleyi geri alır (hak varsa). Seri sıfırlanır. */
export function undo(session: Session, c: Compiled): Session {
  if (!canUndo(session) || session.undosLeft <= 0) return session;
  const previous = session.history[session.history.length - 1] as Step;
  return {
    ...session,
    present: previous.present,
    points: previous.points,
    history: session.history.slice(0, -1),
    combo: 0,
    lastMoveAt: null,
    undosUsed: session.undosUsed + 1,
    undosLeft: session.undosLeft - 1,
    hintBit: -1,
    trail: session.trail + 'u',
    lastGain: null,
    ...statusOf(c, previous.present),
  };
}

export function grantUndos(session: Session, amount: number): Session {
  return session.undosLeft === Infinity ? session : { ...session, undosLeft: session.undosLeft + amount };
}

/** İpucu: çözücünün önerdiği hamle parlar. Konum çözümsüzse durum değişmez. */
export function applyHint(session: Session, solver: Solver): Session {
  if (session.status !== 'playing') return session;
  const bit = solver.hint(session.present);
  if (bit < 0) return session;
  return { ...session, hintBit: bit, hintsUsed: session.hintsUsed + 1, trail: session.trail + 'h' };
}

/**
 * Kurtar: tahtayı hâlâ temizlenebildiği son ana geri sarar. Çözücü emin
 * olamazsa en başa döner (başlangıç her zaman çözülebilir).
 */
export function rescue(session: Session, c: Compiled, solver: Solver): Session {
  let index = session.history.length;
  let target: Step | null = null;
  while (index > 0) {
    index--;
    const step = session.history[index] as Step;
    if (solver.solvable(step.present) === true) {
      target = step;
      break;
    }
  }
  if (!target) {
    index = 0;
    target = { present: c.full, points: 0 };
  }
  return {
    ...session,
    present: target.present,
    points: target.points,
    history: session.history.slice(0, index),
    combo: 0,
    lastMoveAt: null,
    rescues: session.rescues + 1,
    hintBit: -1,
    trail: session.trail + 'r',
    lastGain: null,
    ...statusOf(c, target.present),
  };
}

/** O ana kadarki boşa hamlelerle, tahta buradan hatasız biterse alınacak yıldız. */
export function starsOf(session: Session, c: Compiled): 1 | 2 | 3 {
  const kept = c.n - popcount(session.present);
  return starsFor({ total: c.n, wasted: session.moves - kept, hints: session.hintsUsed, rescues: session.rescues });
}

export function remaining(session: Session): number {
  return popcount(session.present);
}
