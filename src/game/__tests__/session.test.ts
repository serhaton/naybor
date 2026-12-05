import { compile, createSolver, type Level } from '@/engine';
import { canUndo, grantUndos, rescue, startSession, starsOf, tapBit, undo, applyHint } from '@/game/session';

/** Bobo – Bobo – Bobo: ortadaki 2 ister, kenardakiler 0. Tek doğru başlangıç ortadaki. */
const line: Level = {
  w: 3,
  h: 1,
  tiles: [
    { x: 0, y: 0, kind: 'bobo', want: 0 },
    { x: 1, y: 0, kind: 'bobo', want: 2 },
    { x: 2, y: 0, kind: 'bobo', want: 0 },
  ],
  solution: [1, 0, 2],
};

/** Kiki tuzağı: 0 ve 1 çapraz komşu; ikisi de 1 ister → hangisi giderse diğeri küser. */
const trap: Level = {
  w: 2,
  h: 2,
  tiles: [
    { x: 0, y: 0, kind: 'kiki', want: 1 },
    { x: 1, y: 1, kind: 'kiki', want: 1 },
  ],
  solution: [],
};

const rules = { unlimitedUndo: false, freeUndos: 3 };

describe('oyun oturumu', () => {
  it('hazır olmayan karakter çıkmaz, hazır olan çıkar ve puan yazılır', () => {
    const c = compile(line);
    let s = startSession(c, rules);
    const crowded = tapBit(s, c, 0, 1000);
    expect(crowded.result).toBe('crowded');
    expect(crowded.session).toBe(s);
    const moved = tapBit(s, c, 1, 1000);
    expect(moved.result).toBe('removed');
    s = moved.session;
    expect(s.points).toBe(10);
    expect(s.combo).toBe(1);
  });

  it('2,5 saniye içindeki hamleler seriyi büyütür, gecikince sıfırlanır', () => {
    const c = compile(line);
    let s = startSession(c, rules);
    s = tapBit(s, c, 1, 0).session;
    s = tapBit(s, c, 0, 1000).session;
    expect(s.combo).toBe(2);
    expect(s.points).toBe(30);
    s = tapBit(s, c, 2, 9000).session;
    expect(s.combo).toBe(1);
    expect(s.status).toBe('won');
    expect(s.points).toBe(40);
    expect(starsOf(s, c)).toBe(3);
  });

  it('geri alma durumu ve puanı eski haline getirir, hakkı azaltır', () => {
    const c = compile(line);
    let s = startSession(c, rules);
    expect(canUndo(s)).toBe(false);
    s = tapBit(s, c, 1, 0).session;
    s = undo(s, c);
    expect(s.present).toBe(c.full);
    expect(s.points).toBe(0);
    expect(s.undosLeft).toBe(2);
    expect(s.undosUsed).toBe(1);
    expect(s.trail).toBe('gu');
    s = tapBit(s, c, 1, 0).session;
    s = tapBit(s, c, 0, 100).session;
    s = tapBit(s, c, 2, 200).session;
    expect(starsOf(s, c)).toBe(2);
  });

  it('baştan başlatılan denemenin hamleleri yıldız hesabında boşa gider', () => {
    const c = compile(line);
    let s = startSession(c, rules);
    s = tapBit(s, c, 1, 0).session;
    s = tapBit(s, c, 0, 100).session;
    s = startSession(c, rules, s.moves);
    expect(starsOf(s, c)).toBe(1);
    s = startSession(c, rules, 1);
    for (const [bit, at] of [[1, 0], [0, 100], [2, 200]] as const) s = tapBit(s, c, bit, at).session;
    expect(s.status).toBe('won');
    expect(starsOf(s, c)).toBe(2);
  });

  it('hak bitince geri alınmaz; reklamla gelen hak eklenir', () => {
    const c = compile(line);
    let s = startSession(c, { unlimitedUndo: false, freeUndos: 0 });
    s = tapBit(s, c, 1, 0).session;
    expect(undo(s, c)).toBe(s);
    s = grantUndos(s, 3);
    expect(undo(s, c).present).toBe(c.full);
  });

  it('sınırsız geri almada hak azalmaz ama yıldız için sayılır', () => {
    const c = compile(line);
    let s = startSession(c, { unlimitedUndo: true, freeUndos: 3 });
    for (let i = 0; i < 5; i++) {
      s = tapBit(s, c, 1, 0).session;
      s = undo(s, c);
    }
    expect(s.undosLeft).toBe(Infinity);
    expect(s.undosUsed).toBe(5);
    expect(starsOf(s, c)).toBe(1);
  });

  it('küsen karakter oyunu tıkar; kurtar çözülebilen son ana döndürür', () => {
    const c = compile({ ...line, tiles: [...line.tiles, { x: 0, y: 1, kind: 'kiki', want: 1 }], w: 3, h: 2, solution: [] });
    // Kiki (0,1) çaprazındaki (1,0)'ı sayar ve 1 ister: ortadaki giderse küser.
    const solver = createSolver(c);
    let s = startSession(c, rules);
    expect(solver.solvable(c.full)).toBe(true);
    s = tapBit(s, c, 1, 0).session;
    expect(s.status).toBe('stuck');
    expect(s.stuckReason).toBe('locked');
    expect(tapBit(s, c, 0, 10).result).toBe('ignored');
    s = rescue(s, c, solver);
    expect(s.present).toBe(c.full);
    expect(s.status).toBe('playing');
    expect(s.rescues).toBe(1);
    expect(starsOf(s, c)).toBe(1);
  });

  it('çözümsüz konumda ipucu harcanmaz', () => {
    const c = compile(trap);
    const solver = createSolver(c);
    const s = startSession(c, rules);
    expect(applyHint(s, solver)).toBe(s);
  });

  it('ipucu doğru hamleyi gösterir ve yıldızı 1e indirir', () => {
    const c = compile(line);
    const solver = createSolver(c);
    let s = startSession(c, rules);
    s = applyHint(s, solver);
    expect(s.hintBit).toBe(1);
    s = tapBit(s, c, 1, 0).session;
    expect(s.hintBit).toBe(-1);
    s = tapBit(s, c, 0, 1).session;
    s = tapBit(s, c, 2, 2).session;
    expect(starsOf(s, c)).toBe(1);
  });
});
