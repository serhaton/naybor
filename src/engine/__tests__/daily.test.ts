import { ENDLESS_DIFFICULTIES, compile, dailyPuzzle, endlessPuzzle, seedFromString, verifySolution } from '@/engine';

describe('cihazda üretilen tahtalar', () => {
  it('Günün Bulmacası her tarih için üretilir, çözülebilir ve aynı tarihte hep aynıdır', () => {
    for (let day = 1; day <= 28; day++) {
      const key = `2027-02-${String(day).padStart(2, '0')}`;
      const puzzle = dailyPuzzle(key);
      expect(puzzle).not.toBeNull();
      if (!puzzle) continue;
      expect(verifySolution(compile(puzzle.level), puzzle.level.solution)).toBe(true);
      expect(JSON.stringify(dailyPuzzle(key)?.level)).toBe(JSON.stringify(puzzle.level));
    }
  });

  it('Sonsuz mod her zorlukta çözülebilir tahta üretir ve yalnızca tanışılan türleri kullanır', () => {
    for (const difficulty of ENDLESS_DIFFICULTIES) {
      for (let round = 0; round < 6; round++) {
        const puzzle = endlessPuzzle(difficulty, ['bobo', 'kiki'], false, seedFromString(`t-${difficulty}-${round}`));
        expect(puzzle).not.toBeNull();
        if (!puzzle) continue;
        expect(verifySolution(compile(puzzle.level), puzzle.level.solution)).toBe(true);
        expect(puzzle.level.tiles.every((tile) => tile.kind === 'bobo' || tile.kind === 'kiki')).toBe(true);
      }
    }
  });
});
