import { compile, countOf, createRng, createSolver, generate, lockedMask, moodOf, readyMask, seenTiles, verifySolution, type Kind, type Level, type Tile } from '..';

const tile = (x: number, y: number, kind: Kind, want = 0): Tile => ({ x, y, kind, want });
const board = (w: number, h: number, tiles: Tile[]): Level => ({ w, h, tiles, solution: [] });
/** İlk karakterin (dizin 0) tam tahtadaki sayımı. */
const firstCount = (level: Level) => {
  const c = compile(level);
  return countOf(c, c.bitOf[0] as number, c.full);
};

describe('sayma kuralları', () => {
  test('Bobo yalnızca üst, alt, sol, sağdaki bitişikleri sayar', () => {
    const level = board(5, 5, [
      tile(2, 2, 'bobo'),
      tile(2, 1, 'bobo'), tile(3, 2, 'kiki'), tile(2, 3, 'pofu'), tile(1, 2, 'zipzip'),
      tile(1, 1, 'bobo'), tile(3, 3, 'bobo'), tile(2, 0, 'bobo'), tile(4, 2, 'bobo'),
    ]);
    expect(firstCount(level)).toBe(4);
  });

  test('Kiki yalnızca dört çaprazını sayar', () => {
    const level = board(5, 5, [
      tile(2, 2, 'kiki'),
      tile(1, 1, 'bobo'), tile(3, 1, 'bobo'), tile(3, 3, 'bobo'),
      tile(2, 1, 'bobo'), tile(1, 2, 'bobo'), tile(0, 0, 'bobo'),
    ]);
    expect(firstCount(level)).toBe(3);
  });

  test('Dürbi dört yönde, arada boşluk olsa bile gördüğü ilk karakteri sayar', () => {
    const level = board(6, 6, [
      tile(2, 2, 'durbi'),
      tile(5, 2, 'bobo'), tile(4, 2, 'bobo'), // sağda iki tane: yalnızca ilki
      tile(2, 5, 'bobo'), // aşağıda uzakta
      tile(0, 2, 'bobo'), // solda
      tile(3, 3, 'bobo'), // çapraz: sayılmaz
    ]);
    expect(firstCount(level)).toBe(3);
    const c = compile(level);
    expect(seenTiles(c, 0, c.full).sort()).toEqual([2, 3, 4]);
    // Yakındaki giderse arkasındakini görür: sayım değişmez.
    expect(countOf(c, 0, c.full & ~(1 << (c.bitOf[2] as number)))).toBe(3);
    expect(seenTiles(c, 0, c.full & ~(1 << (c.bitOf[2] as number))).sort()).toEqual([1, 3, 4]);
  });

  test('Kaya sayılır, alınmaz ve Dürbi\'nin görüşünü keser', () => {
    const level = board(6, 1, [tile(0, 0, 'durbi'), tile(2, 0, 'kaya'), tile(4, 0, 'bobo'), tile(1, 0, 'bobo')]);
    const c = compile(level);
    expect(c.n).toBe(3);
    expect(c.bitOf[1]).toBe(-1);
    // Sağa bakınca önce Bobo'yu (x=1) görür; o gidince kayayı görür, kayanın arkasını asla.
    expect(countOf(c, 0, c.full)).toBe(1);
    expect(seenTiles(c, 0, c.full)).toEqual([3]);
    const withoutNear = c.full & ~(1 << (c.bitOf[3] as number));
    expect(countOf(c, 0, withoutNear)).toBe(1);
    expect(seenTiles(c, 0, withoutNear)).toEqual([1]);
    const onlyDurbi = 1 << (c.bitOf[0] as number);
    expect(countOf(c, 0, onlyDurbi)).toBe(1);
    // Bobo kayayı komşu sayar.
    const rocky = board(3, 1, [tile(0, 0, 'bobo'), tile(1, 0, 'kaya')]);
    expect(firstCount(rocky)).toBe(1);
  });

  test('Pofu etrafındaki sekiz karenin hepsini sayar', () => {
    const tiles = [tile(1, 1, 'pofu')];
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) if (x !== 1 || y !== 1) tiles.push(tile(x, y, 'bobo'));
    expect(firstCount(board(3, 3, tiles))).toBe(8);
  });

  test('Puf Bobo gibi sayar ama kimse onu saymaz; Dürbi içinden görür', () => {
    const level = board(5, 1, [tile(0, 0, 'puf'), tile(1, 0, 'bobo'), tile(2, 0, 'puf')]);
    const c = compile(level);
    expect(countOf(c, 0, c.full)).toBe(1); // Puf, Bobo'yu sayar
    expect(countOf(c, 1, c.full)).toBe(0); // Bobo iki Puf'u da saymaz
    const see = board(5, 1, [tile(0, 0, 'durbi'), tile(1, 0, 'puf'), tile(3, 0, 'bobo')]);
    const d = compile(see);
    expect(seenTiles(d, 0, d.full)).toEqual([2]);
    expect(countOf(d, 0, d.full)).toBe(1);
    // Puf, Puf'u da saymaz.
    expect(firstCount(board(2, 1, [tile(0, 0, 'puf'), tile(1, 0, 'puf')]))).toBe(0);
  });

  test('Zıpzıp at gibi L şeklindeki sekiz kareyi sayar', () => {
    const tiles = [tile(2, 2, 'zipzip')];
    const knight = [[1, 0], [3, 0], [0, 1], [4, 1], [0, 3], [4, 3], [1, 4], [3, 4]];
    for (const [x, y] of knight) tiles.push(tile(x as number, y as number, 'bobo'));
    tiles.push(tile(2, 1, 'bobo'), tile(3, 3, 'bobo')); // bitişik ve çapraz: sayılmaz
    expect(firstCount(board(5, 5, tiles))).toBe(8);
  });

  test('ruh hali: hazır, kalabalık, kilitli', () => {
    const level = board(3, 1, [tile(0, 0, 'bobo', 1), tile(1, 0, 'bobo', 1), tile(2, 0, 'bobo', 1)]);
    const c = compile(level);
    expect(moodOf(c, 0, c.full)).toBe('ready');
    expect(moodOf(c, 1, c.full)).toBe('crowded');
    // Ortadaki alınamaz; soldaki gidince ortadaki hazır olur.
    expect(readyMask(c, c.full)).toBe(0b101);
    const afterLeft = c.full & ~1;
    expect(moodOf(c, 1, afterLeft)).toBe('ready');
    // Ortadaki giderse sağdaki kilitlenir (istediği 1, kalan 0).
    expect(lockedMask(c, afterLeft & ~0b10)).toBe(0b100);
  });

  test('hızlı sayım (maske) ile doğrudan sayım her durumda aynıdır ve sayım asla artmaz', () => {
    const rng = createRng(42);
    for (let round = 0; round < 60; round++) {
      const level = generate(
        { w: 6, h: 7, count: 16, rocks: 3, kinds: { bobo: 1, kiki: 1, durbi: 1, pofu: 1, puf: 1, zipzip: 1 }, spread: rng(), purity: 0 },
        rng,
      );
      if (!level) continue;
      const c = compile(level);
      let present = c.full;
      const before = Array.from({ length: c.n }, (_, bit) => countOf(c, bit, present));
      for (let step = 0; step < 12; step++) {
        const bit = Math.floor(rng() * c.n);
        present &= ~(1 << bit);
        for (let other = 0; other < c.n; other++) {
          const fast = countOf(c, other, present);
          expect(fast).toBe(seenTiles(c, c.tileOf[other] as number, present).length);
          expect(fast).toBeLessThanOrEqual(before[other] as number);
          before[other] = fast;
        }
      }
    }
  });
});

describe('tersten kurma', () => {
  test('koyma sırasının tersi her tür karışımında geçerli bir çözümdür', () => {
    const rng = createRng(7);
    let made = 0;
    for (let round = 0; round < 300; round++) {
      const level = generate(
        { w: 6, h: 7, count: 8 + (round % 16), rocks: round % 4, kinds: { bobo: 2, kiki: 2, durbi: 1, pofu: 1, puf: 1, zipzip: 1 }, spread: rng(), purity: rng() },
        rng,
      );
      if (!level) continue;
      made++;
      const c = compile(level);
      expect(verifySolution(c, level.solution)).toBe(true);
      expect(createSolver(c).solvable(c.full)).toBe(true);
    }
    expect(made).toBeGreaterThan(250);
  });

  test('aynı tohum aynı seviyeyi üretir', () => {
    const spec = { w: 5, h: 5, count: 10, kinds: { bobo: 1, kiki: 1 } };
    expect(generate(spec, createRng(99))).toEqual(generate(spec, createRng(99)));
  });
});
