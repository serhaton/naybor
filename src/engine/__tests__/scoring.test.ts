import { SCORE, dailyPuzzle, endlessPuzzle, finalScore, nextCombo, removalPoints, starsFor, compile, verifySolution } from '..';

describe('puan ve yıldız', () => {
  test('seri çarpanı 2,5 saniye içinde artar, ×5\'te durur, gecikince 1\'e döner', () => {
    expect(nextCombo(1, null)).toBe(1);
    expect(nextCombo(1, 800)).toBe(2);
    expect(nextCombo(4, 2500)).toBe(5);
    expect(nextCombo(5, 100)).toBe(5);
    expect(nextCombo(5, 2501)).toBe(1);
  });

  test('çıkan her karakter 10 puan × çarpan', () => {
    expect(removalPoints(1)).toBe(10);
    expect(removalPoints(5)).toBe(50);
  });

  test('yıldızlar: isabet %90 ve üstü 3, %70 ve üstü 2, altı 1; ipucu ve kurtarma 1', () => {
    expect(starsFor({ total: 10, wasted: 0, hints: 0, rescues: 0 })).toBe(3);
    expect(starsFor({ total: 10, wasted: 1, hints: 0, rescues: 0 })).toBe(3);
    expect(starsFor({ total: 10, wasted: 2, hints: 0, rescues: 0 })).toBe(2);
    expect(starsFor({ total: 10, wasted: 4, hints: 0, rescues: 0 })).toBe(2);
    expect(starsFor({ total: 10, wasted: 5, hints: 0, rescues: 0 })).toBe(1);
    // Küçük tahtada tek boşa hamle 3 yıldızı götürür.
    expect(starsFor({ total: 6, wasted: 1, hints: 0, rescues: 0 })).toBe(2);
    expect(starsFor({ total: 6, wasted: 3, hints: 0, rescues: 0 })).toBe(1);
    expect(starsFor({ total: 10, wasted: 0, hints: 1, rescues: 0 })).toBe(1);
    expect(starsFor({ total: 10, wasted: 0, hints: 0, rescues: 1 })).toBe(1);
  });

  test('seviye sonu: yıldız başına 100, ikiye katlama hepsini ikiler', () => {
    expect(finalScore(120, 3, false)).toBe(120 + 3 * SCORE.perStar);
    expect(finalScore(120, 2, true)).toBe((120 + 200) * 2);
  });
});

describe('Günün Bulmacası ve Sonsuz mod', () => {
  test('aynı tarih aynı bulmacayı verir, farklı tarih farklısını; hepsi çözülebilir', () => {
    const seen = new Set<string>();
    for (let day = 1; day <= 21; day++) {
      const key = `2027-01-${String(day).padStart(2, '0')}`;
      const first = dailyPuzzle(key);
      const second = dailyPuzzle(key);
      expect(first).not.toBeNull();
      expect(first?.level).toEqual(second?.level);
      const level = first!.level;
      expect(verifySolution(compile(level), level.solution)).toBe(true);
      seen.add(JSON.stringify(level.tiles));
    }
    expect(seen.size).toBe(21);
  });

  test('sonsuz mod yalnızca tanışılan türleri kullanır', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const chosen = endlessPuzzle('medium', ['bobo', 'kiki'], false, seed);
      expect(chosen).not.toBeNull();
      expect(chosen!.level.tiles.every((t) => t.kind === 'bobo' || t.kind === 'kiki')).toBe(true);
      expect(verifySolution(compile(chosen!.level), chosen!.level.solution)).toBe(true);
    }
  });
});
