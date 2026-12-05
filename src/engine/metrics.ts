/**
 * Zorluk ölçümü. Seviye üretimi bu sayılara göre seçer; testler aynı sayıları
 * yeniden hesaplayıp hedef aralıkla karşılaştırır.
 *
 *  - traps: çözüm yolu üzerindeki konumlarda, hazır olduğu halde çözümü kapatan hamle sayısı.
 *  - rob: rastgele oyun başarısızlık oranı (%). Her adımda hazır karakterlerden biri
 *    rastgele alınır; oynanışların yüzde kaçı çıkmaza giriyor? Ana zorluk ölçütü.
 *  - trapDepth: başarısız oynanışlarda, çözümü kapatan hamle ile kilidin görünür
 *    olması (bir karakterin uyuması ya da hamle kalmaması) arasındaki ortalama hamle sayısı.
 */
import { countOf, lockedMask, readyMask, type Compiled } from './board';
import type { Rng } from './rng';
import type { Solver } from './solver';

export interface Metrics {
  traps: number;
  /**
   * Derin tuzak: çözümü kapattığı halde hiçbir karakteri hemen uyutmayan hamle.
   * Oyuncu hatayı ancak birkaç hamle sonra fark eder (kalanlar birbirini bekler).
   */
  deepTraps: number;
  rob: number;
  trapDepth: number;
  /**
   * "Büyük sayıdan başla" taktiğinin başarısızlık oranı (%): her adımda hazır olanlardan
   * isteği en büyük olan alınır (eşitlikte rastgele). Tersten kurulan tahtalarda bu
   * taktik kendiliğinden işe yarar; düşük değer "düşünmeden biter" demektir.
   */
  greedy: number;
  /** Başlangıçta hazır karakter sayısı. */
  readyAtStart: number;
  /** Çözücü bütçesi yetmediyse ölçüm güvenilmezdir. */
  reliable: boolean;
}

function bitsOf(mask: number): number[] {
  const bits: number[] = [];
  for (let bit = 0; mask !== 0; bit++, mask >>>= 1) if (mask & 1) bits.push(bit);
  return bits;
}

export function measure(c: Compiled, solver: Solver, rng: Rng, playouts = 300): Metrics {
  let reliable = true;
  const solvable = (present: number): boolean => {
    const answer = solver.solvable(present);
    if (answer === null) {
      reliable = false;
      return true;
    }
    return answer;
  };

  // Tuzaklar: bilinen çözüm yolu üzerinde.
  let traps = 0;
  let deepTraps = 0;
  let present = c.full;
  for (const tileIndex of c.level.solution) {
    const move = c.bitOf[tileIndex] as number;
    for (const bit of bitsOf(readyMask(c, present))) {
      if (bit === move) continue;
      const next = present & ~(1 << bit);
      if (solvable(next)) continue;
      traps++;
      if (lockedMask(c, next) === 0) deepTraps++;
    }
    present &= ~(1 << move);
  }

  // Rastgele oynanışlar.
  let failures = 0;
  let depthSum = 0;
  for (let i = 0; i < playouts; i++) {
    let state = c.full;
    let step = 0;
    let lostAt = -1;
    for (;;) {
      if (state === 0) break;
      const ready = lockedMask(c, state) !== 0 ? 0 : readyMask(c, state);
      if (ready === 0) {
        failures++;
        depthSum += lostAt < 0 ? 0 : step - lostAt;
        break;
      }
      const options = bitsOf(ready);
      const bit = options[Math.floor(rng() * options.length)] as number;
      state &= ~(1 << bit);
      step++;
      if (lostAt < 0 && !solvable(state)) lostAt = step;
    }
  }

  // "Büyük sayıdan başla" oynanışları (rastgele oynanışlardan sonra: onların sayılarını değiştirmez).
  const greedyPlayouts = Math.max(20, Math.round(playouts / 5));
  let greedyFailures = 0;
  for (let i = 0; i < greedyPlayouts; i++) {
    let state = c.full;
    while (state !== 0) {
      const ready = lockedMask(c, state) !== 0 ? 0 : readyMask(c, state);
      if (ready === 0) {
        greedyFailures++;
        break;
      }
      let top = -1;
      let options: number[] = [];
      for (const bit of bitsOf(ready)) {
        const want = c.want[bit] as number;
        if (want > top) {
          top = want;
          options = [bit];
        } else if (want === top) options.push(bit);
      }
      state &= ~(1 << (options[Math.floor(rng() * options.length)] as number));
    }
  }

  return {
    traps,
    deepTraps,
    greedy: Math.round((greedyFailures / greedyPlayouts) * 100),
    rob: Math.round((failures / playouts) * 1000) / 10,
    trapDepth: failures === 0 ? 0 : Math.round((depthSum / failures) * 100) / 100,
    readyAtStart: bitsOf(readyMask(c, c.full)).length,
    reliable,
  };
}

/** Hiçbir şeyin sayımını etkilemeyen ve kimsenin saymadığı "bedava" karakter sayısı. */
export function freeTiles(c: Compiled): number {
  let free = 0;
  for (let bit = 0; bit < c.n; bit++) {
    if (countOf(c, bit, c.full) !== 0 || (c.want[bit] as number) !== 0) continue;
    let counted = false;
    for (let other = 0; other < c.n && !counted; other++) {
      if (other === bit) continue;
      if (c.isDurbi[other]) {
        for (let d = 0; d < 4; d++) if ((c.rays[other * 4 + d] as number) & (1 << bit)) counted = true;
      } else if ((c.mask[other] as number) & (1 << bit)) counted = true;
    }
    if (!counted) free++;
  }
  return free;
}
