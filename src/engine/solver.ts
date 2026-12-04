/**
 * Çözücü: bit maskeli, hafızalı derinlik öncelikli arama.
 *
 * Budama: sayımı isteğinden düşük bir karakter varsa konum çözümsüzdür (sayım
 * asla artmaz). Hafıza (memo) çözücü yaşadıkça korunur; oyun ekranı seviye
 * başına tek bir çözücü tutar ve ipucu, erken uyarı, kurtarma hep ona sorar.
 *
 * Bütçe düğüm sayısıdır (süre değil): aynı girdi her cihazda aynı sonucu verir.
 * Bütçe aşılırsa yanıt `null`dır ("bilinmiyor").
 */
import { countOf, type Compiled } from './board';

export interface Solver {
  /** Konum temizlenebilir mi? Bütçe yetmezse `null`. */
  solvable(present: number): boolean | null;
  /** Konumdan temiz tahtaya giden bir sıra (bit numaraları). Yoksa ya da bilinmiyorsa `null`. */
  solve(present: number): number[] | null;
  /** Bu konumda doğru bir hamle (bit). Yoksa ya da bilinmiyorsa -1. */
  hint(present: number): number;
  /** Şimdiye kadar gezilen düğüm sayısı. */
  nodes(): number;
}

class BudgetExceeded extends Error {}

export function createSolver(c: Compiled, budgetPerCall = 400_000): Solver {
  const memo = new Map<number, boolean>();
  let nodes = 0;
  let limit = 0;
  const { n, want } = c;

  function search(present: number): boolean {
    if (present === 0) return true;
    const known = memo.get(present);
    if (known !== undefined) return known;
    if (++nodes > limit) throw new BudgetExceeded();
    let ready = 0;
    for (let bit = 0; bit < n; bit++) {
      if (!(present & (1 << bit))) continue;
      const count = countOf(c, bit, present);
      const w = want[bit] as number;
      if (count < w) {
        memo.set(present, false);
        return false;
      }
      if (count === w) ready |= 1 << bit;
    }
    let result = false;
    for (let bit = 0; bit < n && !result; bit++) {
      if (ready & (1 << bit) && search(present & ~(1 << bit))) result = true;
    }
    memo.set(present, result);
    return result;
  }

  function solvable(present: number): boolean | null {
    limit = nodes + budgetPerCall;
    try {
      return search(present);
    } catch (error) {
      if (error instanceof BudgetExceeded) return null;
      throw error;
    }
  }

  function solve(present: number): number[] | null {
    if (solvable(present) !== true) return null;
    const path: number[] = [];
    let state = present;
    while (state !== 0) {
      let moved = false;
      for (let bit = 0; bit < n; bit++) {
        if (!(state & (1 << bit)) || countOf(c, bit, state) !== (want[bit] as number)) continue;
        const next = state & ~(1 << bit);
        if (solvable(next) === true) {
          path.push(bit);
          state = next;
          moved = true;
          break;
        }
      }
      if (!moved) return null;
    }
    return path;
  }

  return {
    solvable,
    solve,
    hint(present) {
      if (present === 0 || solvable(present) !== true) return -1;
      for (let bit = 0; bit < n; bit++) {
        if (!(present & (1 << bit)) || countOf(c, bit, present) !== (want[bit] as number)) continue;
        if (solvable(present & ~(1 << bit)) === true) return bit;
      }
      return -1;
    },
    nodes: () => nodes,
  };
}

/** Verilen sıra (tiles dizinleri) tahtayı kurallara uyarak temizliyor mu? */
export function verifySolution(c: Compiled, solution: readonly number[]): boolean {
  let present = c.full;
  for (const tileIndex of solution) {
    const bit = c.bitOf[tileIndex];
    if (bit === undefined || bit < 0) return false;
    if (!(present & (1 << bit))) return false;
    if (countOf(c, bit, present) !== (c.want[bit] as number)) return false;
    present &= ~(1 << bit);
  }
  return present === 0;
}
