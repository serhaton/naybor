/**
 * Naybor ses üretici: oyundaki TÜM ses efektleri ve fon müzikleri burada,
 * saf JavaScript ile (sinüs + tohumlu gürültü + zarflar) sentezlenir ve
 * assets/sounds/ altına 22050 Hz, mono, 16 bit WAV olarak yazılır.
 *
 *   node scripts/generate-sounds.mjs
 *
 * - Bağımlılık yok, indirilen örnek/kayıt yok: seslerin tamamı özgündür.
 * - Deterministik: her çalıştırmada bayt bayt aynı dosyalar çıkar.
 * - Yazdıktan sonra her dosyayı diskten okuyup doğrular (başlık, süre,
 *   sessizlik, kırpılma, müzik döngülerinin ek yeri). Hata varsa çıkış kodu 1.
 *
 * Sesler arası denge dosyaların içine yazılır (tepe düzeyine getir + ses başına
 * katsayı): oynatıcının `volume` ayarına güvenilmez.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RATE = 22050;
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'sounds');
const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------
// Temel araçlar
// ---------------------------------------------------------------------------

/** Tohumlu gürültü üreteci: her ses kendi tohumuyla başlar. */
function makeNoise(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return (s / 4294967296) * 2 - 1;
  };
}

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** 'E5', 'F#4', 'Bb3' → Hz. `key`: yarım ses cinsinden kaydırma. */
function hz(name, key = 0) {
  const [, letter, accidental, octave] = /^([A-G])([#b]?)(\d)$/.exec(name);
  const midi = 12 * (Number(octave) + 1) + NOTE[letter] + (accidental === '#' ? 1 : accidental === 'b' ? -1 : 0);
  return 440 * 2 ** ((midi + key - 69) / 12);
}

/**
 * Üzerine nota eklenen boş bir ses şeridi. `wrap` açıksa sona taşan kuyruklar
 * baştan devam eder (döngü ek yerinde kesilme olmaz). Her nota tık yapmasın
 * diye çok kısa bir yükseliş ve bitiş penceresiyle eklenir.
 */
function canvas(seconds, wrap = false) {
  const n = Math.round(seconds * RATE);
  const out = new Float32Array(n);
  const add = (at, length, fn) => {
    const start = Math.round(at * RATE);
    const count = Math.floor(length * RATE);
    for (let i = 0; i < count; i++) {
      let index = start + i;
      if (wrap) index %= n;
      else if (index >= n) break;
      const t = i / RATE;
      out[index] += fn(t, i / count) * Math.min(1, t * 400, (length - t) * 150);
    }
  };
  return { out, add, n };
}

/**
 * Frekansı zamanla değişen ton (faz biriktirilir: kaymalar temiz duyulur).
 * `freq(p, t)` Hz, `amp(p, t)` zarf, `partials` [[çarpan, düzey], …].
 */
function sweep(freq, amp, partials = [[1, 1]]) {
  let phase = 0;
  return (t, p) => {
    phase += (TAU * freq(p, t)) / RATE;
    let s = 0;
    for (const [k, a] of partials) s += a * Math.sin(k * phase);
    return s * amp(p, t);
  };
}

const sine = (f, t) => Math.sin(TAU * f * t);

// Çalgılar: (frekans, düzey) → [süre, fn]. Hepsi yuvarlak, yumuşak tınılı.
const voice = {
  /** Tahta, sıcak: temel ses + çabuk sönen 4. armonik. */
  marimba: (f, level = 0.42) => [0.7, (t) => (sine(f, t) * Math.exp(-t * 5.5) + 0.45 * sine(f * 4, t) * Math.exp(-t * 22)) * level],
  /** Çan/glockenspiel: `decay` büyüdükçe kısa çınlar. */
  bell: (f, level = 0.36, decay = 3.6, length = 1.1) => [
    length,
    (t) => (sine(f, t) + 0.3 * sine(f * 2.76, t) * Math.exp(-t * 6) + 0.12 * sine(f * 2, t)) * Math.exp(-t * decay) * level,
  ],
  /** Müzik kutusu. */
  musicbox: (f, level = 0.33) => [
    1.3,
    (t) => (sine(f, t) + 0.4 * sine(f * 2, t) + 0.18 * sine(f * 3, t) * Math.exp(-t * 9)) * Math.exp(-t * 3.0) * level,
  ],
  /** Yumuşak bas: telefon hoparlöründe de duyulsun diye armonikli. */
  bass: (f, level = 0.3, length = 0.6) => [
    length,
    (t) => (sine(f, t) + 0.5 * sine(f * 2, t) + 0.22 * sine(f * 3, t)) * Math.exp(-t * 4.5) * level,
  ],
  /** Eşlikte tek tek çalınan kısa akor notası. */
  pluck: (f, level = 0.1) => [0.45, (t) => (sine(f, t) + 0.3 * sine(f * 2, t)) * Math.exp(-t * 9) * level],
};
const play = (c, at, [length, fn]) => c.add(at, length, fn);

// ---------------------------------------------------------------------------
// Ses efektleri
// ---------------------------------------------------------------------------

/** "Naybor evine zıpladı": baloncuk "pop" + minik neşeli cıvıltı. level 0–4. */
function pop(level) {
  const f = hz(['C5', 'D5', 'E5', 'G5', 'A5'][level]);
  const c = canvas(0.18 + 0.02 * level);
  // Baloncuk: hızla yükselen, çabuk sönen yuvarlak ton.
  c.add(0, 0.1, sweep((p) => f * (0.55 + 0.75 * p ** 0.6), (p) => Math.min(1, p * 20) * Math.exp(-p * 4.2), [[1, 1], [2, 0.22]]));
  // Cıvıltı: bir oktav üstte minik "ding"; kombo büyüdükçe parlaklaşır.
  const tail = c.n / RATE - 0.06;
  c.add(0.06, tail, sweep((p) => 2 * f * (1 + 0.04 * Math.min(1, p * 5)), (p) => Math.exp(-p * 4.5) * 0.5, [[1, 1], [2, 0.08 + 0.05 * level]]));
  // Işıltı: üst basamaklarda eklenen minik çanlar.
  if (level >= 1) c.add(0.1, tail - 0.04, (t, p) => sine(3 * f, t) * Math.exp(-p * 5) * 0.07 * level);
  if (level >= 3) c.add(0.14, tail - 0.08, (t, p) => sine(4 * f, t) * Math.exp(-p * 5) * 0.06 * (level - 1));
  return c.out;
}

/** Çan notalarından küçük bir dizi: [[zaman, nota, düzey?, sönüm?], …]. */
function bells(seconds, notes, decay = 7) {
  const c = canvas(seconds);
  for (const [at, name, level = 0.4, d = decay] of notes) play(c, at, voice.bell(typeof name === 'number' ? name : hz(name), level, d, seconds - at));
  return c.out;
}

function star(name) {
  const f = hz(name);
  const c = canvas(0.3);
  play(c, 0, voice.bell(f, 0.45, 11, 0.3));
  // Bir oktav üstte çok hafif ikinci vuruş: "tın-ın".
  play(c, 0.045, voice.bell(f * 2, 0.1, 14, 0.25));
  return c.out;
}

function sulk() {
  // "ııh": 420 → 250 Hz'e düşen, hafif genizden gelen ünlü. Toplamalı sentez:
  // armoniklerin düzeyi iki formant (ağız) + alçak bir geniz tınısıyla biçimlenir.
  const noise = makeNoise(77);
  const bump = (x, centre, width) => Math.exp(-(((x - centre) / width) ** 2));
  let phase = 0;
  let breath = 0;
  const c = canvas(0.45);
  c.add(0, 0.45, (t, p) => {
    const vibrato = 1 + 0.012 * p * Math.sin(TAU * 6 * t);
    const f = (250 + 170 * (1 - p) ** 1.4) * vibrato;
    phase += (TAU * f) / RATE;
    const f1 = 480 - 110 * p; // ağız kapanırken birinci formant iner
    const f2 = 1400 - 220 * p;
    let s = 0;
    for (let k = 1; k * f < 4500; k++) {
      const x = k * f;
      const shape = bump(x, f1, 170) + 0.42 * bump(x, f2, 260) + 0.1 * bump(x, 2500, 400) + 0.45 * bump(x, 270, 90) + 0.02;
      s += (shape / k ** 0.6) * Math.sin(k * phase);
    }
    breath += (noise() - breath) * 0.25; // sondaki "h" nefesi
    const env = Math.min(1, t / 0.04) * (1 - p) ** 0.7;
    return (s * 0.5 + breath * 0.5 * p) * env;
  });
  return c.out;
}

function nope() {
  // İki yumuşak, alçak "vub-vub": her biri hafifçe aşağı kayar.
  const c = canvas(0.21);
  const wobble = (f) => sweep((p) => f * (1.06 - 0.12 * p), (p) => Math.sin(Math.PI * p) ** 1.3, [[1, 1], [2, 0.3], [3, 0.08]]);
  c.add(0, 0.095, wobble(330));
  c.add(0.105, 0.105, wobble(294));
  return c.out;
}

function rescue() {
  // Geri sarma: titreşerek yükselen ton + hışırtı + art arda yükselen çanlar.
  const noise = makeNoise(4242);
  const c = canvas(0.7);
  c.add(
    0,
    0.5,
    sweep((p) => 420 * 3.4 ** p, (p, t) => Math.sin(Math.PI * p) ** 0.8 * (0.65 + 0.35 * Math.sin(TAU * 26 * t)) * 0.3, [[1, 1], [2, 0.2]]),
  );
  let fast = 0;
  let slow = 0;
  c.add(0, 0.45, (_t, p) => {
    const x = noise();
    fast += (x - fast) * (0.2 + 0.4 * p);
    slow += (x - slow) * 0.08;
    return (fast - slow) * Math.sin(Math.PI * p) * 0.16;
  });
  ['C6', 'D6', 'E6', 'G6', 'A6', 'C7', 'D7', 'E7'].forEach((name, i) => play(c, 0.12 + i * 0.05, voice.bell(hz(name), 0.2 + 0.015 * i, 9, 0.7 - 0.12 - i * 0.05)));
  return c.out;
}

function card() {
  // Yeni karakter kartı: sıcak marimba arpeji, tepesinde çan.
  const c = canvas(0.9);
  ['C5', 'E5', 'G5', 'C6'].forEach((name, i) => play(c, i * 0.09, voice.marimba(hz(name), 0.4)));
  play(c, 0.36, voice.bell(hz('E6'), 0.36, 5.5, 0.54));
  play(c, 0.4, voice.bell(hz('G6'), 0.2, 6, 0.5));
  play(c, 0, voice.bass(hz('C4'), 0.2, 0.5));
  return c.out;
}

function win() {
  // Bölüm sonu: sol–do–mi–sol, sonra çözülen Do majör akoru.
  const c = canvas(1.2);
  [['G5', 0], ['C6', 0.1], ['E6', 0.2], ['G6', 0.3]].forEach(([name, at]) => {
    play(c, at, voice.marimba(hz(name), 0.36));
    play(c, at, voice.bell(hz(name), 0.2, 7, 0.5));
  });
  play(c, 0, voice.bass(hz('C4'), 0.22, 0.45));
  [['C5', 0.3], ['E6', 0.3], ['G6', 0.26], ['C7', 0.3], ['C6', 0.34]].forEach(([name, level]) => play(c, 0.48, voice.bell(hz(name), level, 4.2, 0.72)));
  play(c, 0.48, voice.bass(hz('C4'), 0.26, 0.7));
  return c.out;
}

function bigwin() {
  // Dünya sonu: Do – Fa – Sol arpejleri, sonra ışıltılı büyük Do majör.
  const c = canvas(2.2);
  const groups = [
    [0, 'C4', ['C5', 'E5', 'G5', 'C6']],
    [0.5, 'F3', ['F5', 'A5', 'C6', 'F6']],
    [1.0, 'G3', ['G5', 'B5', 'D6', 'G6']],
  ];
  for (const [t0, root, notes] of groups) {
    play(c, t0, voice.bass(hz(root) * 2, 0.26, 0.5));
    notes.forEach((name, i) => {
      play(c, t0 + i * 0.11, voice.marimba(hz(name), 0.36));
      play(c, t0 + i * 0.11, voice.bell(hz(name), 0.16, 7, 0.45));
    });
  }
  const end = 1.5;
  play(c, end, voice.bass(hz('C4'), 0.32, 0.7));
  [['C5', 0.26], ['G5', 0.22], ['C6', 0.32], ['E6', 0.3], ['G6', 0.26], ['C7', 0.24]].forEach(([name, level]) => play(c, end, voice.bell(hz(name), level, 3.4, 0.7)));
  ['E6', 'G6', 'C7', 'E7', 'G7'].forEach((name, i) => play(c, end + 0.1 + i * 0.07, voice.bell(hz(name), 0.13, 8, 0.6 - i * 0.07)));
  return c.out;
}

function stuck() {
  // "Aaa…": inen iki marimba notası; ikincisi hafifçe aşağı sarkar.
  const c = canvas(0.6);
  play(c, 0, voice.marimba(hz('E5'), 0.42));
  c.add(0.2, 0.4, sweep((p) => hz('C5') * (1 - 0.025 * p), (p, t) => Math.exp(-t * 6) * 0.42, [[1, 1], [2, 0.12]]));
  c.add(0.2, 0.1, (t) => 0.16 * sine(hz('C5') * 4, t) * Math.exp(-t * 24));
  return c.out;
}

const effects = {
  // Arayüz dokunuşu: yumuşak, kısa "pıt".
  tap: () => {
    const c = canvas(0.06);
    c.add(0, 0.06, sweep((p) => 720 + 260 * p, (p) => Math.min(1, p * 12) * Math.exp(-p * 5), [[1, 1], [2, 0.15]]));
    return c.out;
  },
  pop1: () => pop(0),
  pop2: () => pop(1),
  pop3: () => pop(2),
  pop4: () => pop(3),
  pop5: () => pop(4),
  nope,
  sulk,
  // Geri al: aşağı kayan kısa "vup".
  undo: () => {
    const c = canvas(0.15);
    c.add(0, 0.15, sweep((p) => 980 * 0.5 ** p ** 0.8, (p) => Math.sin(Math.PI * p ** 0.7) ** 1.1, [[1, 1], [2, 0.18]]));
    return c.out;
  },
  // İpucu: sihirli pırıltı, üç tiz çan.
  hint: () => bells(0.5, [[0, 'G6', 0.36], [0.09, 'C7', 0.36], [0.18, 'E7', 0.4], [0.2, 'G7', 0.1]], 7.5),
  // Uzun basış (incele): minik, yukarı kayan "tik".
  inspect: () => {
    const c = canvas(0.09);
    c.add(0, 0.09, sweep((p) => 640 + 520 * p ** 0.7, (p) => Math.min(1, p * 10) * Math.exp(-p * 3.5), [[1, 1], [2, 0.12]]));
    return c.out;
  },
  card,
  star: () => star('G6'),
  star2: () => star('A6'),
  star3: () => star('C7'),
  win,
  bigwin,
  stuck,
  rescue,
  // Puan sayımı: art arda çalınabilen kısa "tın".
  coin: () => bells(0.07, [[0, 'B6', 0.4, 38], [0.012, 'E7', 0.22, 45]]),
};

// ---------------------------------------------------------------------------
// Fon müziği
// ---------------------------------------------------------------------------

/**
 * Bir parçayı döngü olarak çalar. Ezgiler Do majörde yazılır; `key` hepsini
 * birlikte kaydırır. En küçük adım sekizlik nota.
 *
 *   bpm      tempo (dörtlük)
 *   steps    ölçü başına sekizlik sayısı (8 = 4/4, 6 = 3/4)
 *   lead     melodi çalgısı: musicbox | bell | marimba
 *   rhythm   eşlik: lull (bas + tek tek akor notaları) | pad (uzun, yumuşak akor) | waltz (um-pa-pa)
 *   bars     her ölçü: { chord: [üç nota], bass: kök, lead: sekizlikler (null = sus) }
 *
 * Notaların kuyruğu döngünün sonuna taşarsa baştan devam eder.
 */
function song({ bpm, key = 0, steps = 8, lead, rhythm, bars }) {
  const step = 60 / bpm / 2;
  const barLength = steps * step;
  const c = canvas(bars.length * barLength, true);

  bars.forEach((bar, b) => {
    const t0 = b * barLength;
    const root = hz(bar.bass, key);
    const chord = bar.chord.map((name) => hz(name, key));

    if (rhythm === 'lull') {
      play(c, t0, voice.bass(root, 0.26, 0.9));
      play(c, t0 + 4 * step, voice.bass(root * 1.5, 0.15, 0.6));
      play(c, t0 + 2 * step, voice.pluck(chord[0], 0.09));
      play(c, t0 + 3 * step, voice.pluck(chord[1], 0.08));
      play(c, t0 + 6 * step, voice.pluck(chord[2], 0.09));
      play(c, t0 + 7 * step, voice.pluck(chord[1], 0.06));
    } else if (rhythm === 'pad') {
      // Ölçüler birbirine karışan uzun, nefes gibi akorlar; bas yalnız ölçü başında.
      const length = barLength * 1.5;
      c.add(t0 - 0 * step, length, (t, p) => chord.reduce((sum, f) => sum + sine(f, t) + 0.15 * sine(f * 2, t), 0) * Math.sin(Math.PI * p) ** 1.2 * 0.05);
      play(c, t0, voice.bass(root, 0.2, 1.2));
      play(c, t0 + 4 * step, voice.pluck(chord[b % 3], 0.07));
    } else if (rhythm === 'waltz') {
      play(c, t0, voice.bass(root, 0.26, 0.5));
      for (const k of [2, 4]) c.add(t0 + k * step, 0.2, (t) => chord.reduce((sum, f) => sum + sine(f, t) + 0.25 * sine(f * 2, t), 0) * Math.exp(-t * 16) * 0.045);
    }

    bar.lead.forEach((name, k) => {
      if (!name) return;
      const f = hz(name, key);
      const at = t0 + k * step;
      if (lead === 'musicbox') play(c, at, voice.musicbox(f, 0.33));
      else if (lead === 'bell') play(c, at, voice.bell(f, 0.34, 2.4, 1.8));
      else play(c, at, voice.marimba(f, 0.42));
    });
  });
  return c.out;
}

const _ = null;
const C = { chord: ['E4', 'G4', 'C5'], bass: 'C3' };
const Am = { chord: ['E4', 'A4', 'C5'], bass: 'A2' };
const F = { chord: ['F4', 'A4', 'C5'], bass: 'F2' };
const G = { chord: ['D4', 'G4', 'B4'], bass: 'G2' };
const Dm = { chord: ['D4', 'F4', 'A4'], bass: 'D3' };
const Bb = { chord: ['D4', 'F4', 'Bb4'], bass: 'Bb2' };

const music = {
  // Ana ekran ve menüler: Mi bemol majörde ağır bir müzik kutusu ninnisi (16 ölçü, 4/4).
  'music-home': () =>
    song({
      bpm: 90,
      key: 3,
      lead: 'musicbox',
      rhythm: 'lull',
      bars: [
        { ...C, lead: ['E5', _, 'G5', _, 'C6', _, _, _] },
        { ...Am, lead: ['C6', _, 'A5', _, 'E5', _, _, _] },
        { ...F, lead: ['F5', _, 'A5', _, 'C6', _, 'A5', _] },
        { ...G, lead: ['B5', _, _, _, 'G5', _, _, _] },
        { ...C, lead: ['E5', _, 'G5', _, 'C6', _, 'E6', _] },
        { ...Am, lead: ['D6', _, 'C6', _, 'A5', _, _, _] },
        { ...F, lead: ['A5', _, 'C6', _, 'F5', _, 'A5', _] },
        { ...G, lead: ['G5', _, _, _, _, _, _, _] },
        { ...F, lead: ['A5', _, _, 'C6', 'A5', _, 'F5', _] },
        { ...C, lead: ['G5', _, _, 'C6', 'G5', _, 'E5', _] },
        { ...Dm, lead: ['F5', _, _, 'A5', 'D6', _, 'C6', _] },
        { ...G, lead: ['B5', _, _, _, 'D6', _, _, _] },
        { ...C, lead: ['E6', _, 'D6', _, 'C6', _, 'G5', _] },
        { ...Am, lead: ['A5', _, 'C6', _, 'E5', _, _, _] },
        { ...G, lead: ['D6', _, 'B5', _, 'G5', _, 'D5', _] },
        { ...C, lead: ['C6', _, _, _, _, _, 'G5', _] },
      ],
    }),

  // Oyun içi: düşünmeyi bölmeyen, seyrek çanlar ve uzun akorlar. Fa'dan başlayan
  // (lidya renkli) dizilim, Si bemol tonunda: ana ekrandan ayrı bir hava.
  'music-play': () =>
    song({
      bpm: 80,
      key: -2,
      lead: 'bell',
      rhythm: 'pad',
      bars: [
        { ...F, lead: ['A5', _, _, _, _, _, 'C6', _] },
        { ...C, lead: ['G5', _, _, _, _, _, _, _] },
        { ...G, lead: [_, _, 'B5', _, _, _, 'D6', _] },
        { ...Am, lead: ['C6', _, _, _, _, _, _, _] },
        { ...F, lead: [_, _, 'A5', _, 'C6', _, _, _] },
        { ...C, lead: ['E6', _, _, _, _, _, 'G5', _] },
        { ...G, lead: ['B5', _, _, _, _, _, _, _] },
        { ...Am, lead: [_, _, _, _, 'E5', _, 'A5', _] },
        { ...F, lead: ['C6', _, _, _, 'A5', _, _, _] },
        { ...C, lead: [_, _, 'G5', _, _, _, 'E5', _] },
        { ...Dm, lead: ['F5', _, _, _, _, _, 'A5', _] },
        { ...G, lead: ['D6', _, _, _, _, _, _, _] },
        { ...F, lead: [_, _, 'C6', _, 'A5', _, _, _] },
        { ...C, lead: ['G5', _, _, _, _, _, 'E6', _] },
        { ...G, lead: ['D6', _, _, _, 'B5', _, _, _] },
        { ...C, lead: ['C6', _, _, _, _, _, _, _] },
      ],
    }),

  // Günün bulmacası: meraklı, oyuncu bir marimba valsi (3/4, 24 ölçü).
  // Re miksolidyen: bemol yedinci derece (Bb akoru) "acaba?" duygusunu verir.
  'music-daily': () =>
    song({
      bpm: 112,
      key: 2,
      steps: 6,
      lead: 'marimba',
      rhythm: 'waltz',
      bars: [
        { ...C, lead: ['E5', _, 'G5', _, 'C6', _] },
        { ...C, lead: ['E6', _, _, 'D6', 'C6', _] },
        { ...Bb, lead: ['D6', _, 'Bb5', _, 'F5', _] },
        { ...Bb, lead: ['Bb5', _, _, _, _, _] },
        { ...F, lead: ['A5', _, 'C6', _, 'F6', _] },
        { ...F, lead: ['F6', _, _, 'C6', 'A5', _] },
        { ...G, lead: ['B5', _, 'D6', _, 'G5', _] },
        { ...G, lead: ['D6', _, _, _, _, _] },
        { ...C, lead: ['C6', _, _, 'E6', 'G5', _] },
        { ...Am, lead: ['A5', _, _, 'C6', 'E5', _] },
        { ...Dm, lead: ['D6', _, _, 'F5', 'A5', _] },
        { ...G, lead: ['G5', _, 'B5', _, 'D6', _] },
        { ...C, lead: ['E6', _, 'C6', _, 'G5', _] },
        { ...Bb, lead: ['F6', _, 'D6', _, 'Bb5', _] },
        { ...F, lead: ['A5', _, 'C6', _, 'A5', _] },
        { ...G, lead: ['G5', _, _, _, _, _] },
        { ...C, lead: [_, 'E5', 'G5', _, 'C6', _] },
        { ...Bb, lead: [_, 'F5', 'Bb5', _, 'D6', _] },
        { ...F, lead: [_, 'A5', 'C6', _, 'F6', _] },
        { ...G, lead: ['D6', _, 'B5', _, 'G5', _] },
        { ...Am, lead: ['C6', _, _, 'A5', 'E6', _] },
        { ...F, lead: ['C6', _, _, 'A5', 'F5', _] },
        { ...G, lead: ['G5', _, 'B5', _, 'D6', _] },
        { ...C, lead: ['C6', _, _, _, _, _] },
      ],
    }),
};

// ---------------------------------------------------------------------------
// Düzey dengesi ve WAV yazımı
// ---------------------------------------------------------------------------

/** Her ses önce bu tepe düzeyine getirilir, sonra kendi katsayısıyla kısılır. */
const PEAK = 0.9;
const GAIN = {
  tap: 0.45,
  pop1: 0.78,
  pop2: 0.78,
  pop3: 0.76,
  pop4: 0.74,
  pop5: 0.72, // tizleştikçe aynı tepe düzeyi daha yüksek duyulur
  nope: 0.5, // uzun, dolgun sesler aynı tepe düzeyinde daha yüksek duyulur
  sulk: 0.5,
  undo: 0.45,
  hint: 0.55,
  inspect: 0.42,
  card: 0.75,
  star: 0.6,
  star2: 0.58,
  star3: 0.56,
  win: 0.85,
  bigwin: 0.9,
  stuck: 0.7,
  rescue: 0.6,
  coin: 0.4,
  // Fon müziği efektlerin altında kalmalı.
  'music-home': 0.38,
  'music-play': 0.35,
  'music-daily': 0.38,
};

/** Efektlerin başı ve sonu tam sıfırdan başlasın/bitsin (tık olmasın). */
function fadeEdges(samples) {
  const fadeIn = Math.min(samples.length, Math.round(0.002 * RATE));
  const fadeOut = Math.min(samples.length, Math.round(0.008 * RATE));
  for (let i = 0; i < fadeIn; i++) samples[i] *= i / fadeIn;
  for (let i = 0; i < fadeOut; i++) samples[samples.length - 1 - i] *= i / fadeOut;
  return samples;
}

function wav(samples, gain) {
  let peak = 0;
  for (const s of samples) peak = Math.max(peak, Math.abs(s));
  const scale = ((PEAK * gain) / (peak || 1)) * 32767;
  const data = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i++) data.writeInt16LE(Math.round(samples[i] * scale), i * 2);
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

// ---------------------------------------------------------------------------
// Doğrulama: yazılan dosyalar diskten okunup denetlenir
// ---------------------------------------------------------------------------

/** Beklenen süre aralıkları (sn). */
const EXPECT = {
  tap: [0.04, 0.09],
  pop1: [0.17, 0.27],
  pop2: [0.17, 0.27],
  pop3: [0.17, 0.27],
  pop4: [0.17, 0.27],
  pop5: [0.17, 0.27],
  nope: [0.17, 0.25],
  sulk: [0.4, 0.5],
  undo: [0.12, 0.18],
  hint: [0.45, 0.6],
  inspect: [0.07, 0.11],
  card: [0.8, 1.0],
  star: [0.25, 0.35],
  star2: [0.25, 0.35],
  star3: [0.25, 0.35],
  win: [1.1, 1.3],
  bigwin: [2.0, 2.4],
  stuck: [0.5, 0.7],
  rescue: [0.6, 0.8],
  coin: [0.05, 0.09],
  'music-home': [32, 48],
  'music-play': [40, 56],
  'music-daily': [32, 40],
};

function inspectFile(name) {
  const problems = [];
  const file = readFileSync(join(OUT, `${name}.wav`));
  const tag = (at) => file.toString('latin1', at, at + 4);
  if (tag(0) !== 'RIFF' || tag(8) !== 'WAVE' || tag(12) !== 'fmt ' || tag(36) !== 'data') problems.push('RIFF/WAVE başlığı bozuk');
  if (file.readUInt32LE(4) !== file.length - 8) problems.push('RIFF boyutu tutmuyor');
  if (file.readUInt16LE(20) !== 1 || file.readUInt16LE(22) !== 1 || file.readUInt16LE(34) !== 16) problems.push('PCM mono 16 bit değil');
  if (file.readUInt32LE(24) !== RATE) problems.push(`örnekleme hızı ${file.readUInt32LE(24)}`);
  const bytes = file.readUInt32LE(40);
  if (bytes !== file.length - 44) problems.push('data boyutu tutmuyor');

  const n = Math.floor((file.length - 44) / 2);
  const s = new Int16Array(n);
  for (let i = 0; i < n; i++) s[i] = file.readInt16LE(44 + i * 2);
  let peak = 0;
  let sum = 0;
  let crossings = 0;
  let maxStep = 0; // dosya içindeki en büyük ardışık örnek farkı
  let maxBend = 0; // en büyük ikinci fark
  for (let i = 0; i < n; i++) {
    peak = Math.max(peak, Math.abs(s[i]));
    sum += s[i] * s[i];
    if (i > 0) {
      maxStep = Math.max(maxStep, Math.abs(s[i] - s[i - 1]));
      if (s[i] >= 0 !== s[i - 1] >= 0) crossings++;
    }
    if (i > 1) maxBend = Math.max(maxBend, Math.abs(s[i] - 2 * s[i - 1] + s[i - 2]));
  }
  const rms = Math.sqrt(sum / n) / 32768;
  const seconds = n / RATE;
  const [min, max] = EXPECT[name];
  if (seconds < min || seconds > max) problems.push(`süre ${seconds.toFixed(2)} sn, beklenen ${min}–${max}`);
  if (rms < 0.01) problems.push(`neredeyse sessiz (RMS ${rms.toFixed(4)})`);
  if (peak >= 32767 * 0.98) problems.push(`kırpılma riski (tepe ${peak})`);
  const wanted = PEAK * GAIN[name] * 32767;
  if (Math.abs(peak - wanted) > 2) problems.push(`tepe ${peak}, beklenen ${wanted.toFixed(0)}`);

  const info = { name, seconds, peak: peak / 32768, rms, bytes: file.length, zcr: crossings / seconds, problems };
  if (name.startsWith('music-')) {
    // Döngü ek yeri: son örnekten ilk örneğe geçiş, dosyanın içindeki sıradan
    // bir adımdan (birinci ve ikinci fark) daha sert olmamalı.
    const seamStep = Math.abs(s[0] - s[n - 1]);
    const seamBend = Math.max(Math.abs(s[0] - 2 * s[n - 1] + s[n - 2]), Math.abs(s[1] - 2 * s[0] + s[n - 1]));
    if (seamStep > maxStep) problems.push(`ek yerinde sıçrama (${seamStep} > ${maxStep})`);
    if (seamBend > maxBend) problems.push(`ek yerinde kırılma (${seamBend} > ${maxBend})`);
    // Kuyruklar başa sarmış olmalı: döngünün ilk 50 ms'si son notaların sönümünü taşır.
    let head = 0;
    for (let i = 0; i < RATE * 0.05; i++) head = Math.max(head, Math.abs(s[i]));
    if (head === 0) problems.push('döngünün başı sessiz');
    Object.assign(info, { seamStep, seamBend, maxStep, maxBend });
  } else {
    if (Math.abs(s[0]) > 8 || Math.abs(s[n - 1]) > 8) problems.push(`sıfırdan başlamıyor/bitmiyor (${s[0]}, ${s[n - 1]})`);
  }
  return info;
}

// ---------------------------------------------------------------------------
// Üret → yaz → doğrula
// ---------------------------------------------------------------------------

mkdirSync(OUT, { recursive: true });
const names = [...Object.keys(effects), ...Object.keys(music)];
for (const name of names) {
  const samples = name in music ? music[name]() : fadeEdges(effects[name]());
  writeFileSync(join(OUT, `${name}.wav`), wav(samples, GAIN[name]));
}

const db = (x) => `${(20 * Math.log10(x)).toFixed(1)} dBFS`;
const reports = names.map(inspectFile);
for (const r of reports) {
  const loop = 'seamStep' in r ? `  ek yeri ${r.seamStep}/${r.maxStep} (2. fark ${r.seamBend}/${r.maxBend})` : '';
  console.log(
    `${r.problems.length ? '✗' : '✓'} ${`${r.name}.wav`.padEnd(16)} ${r.seconds.toFixed(2).padStart(6)} sn  tepe ${r.peak.toFixed(3)} (${db(r.peak)})  RMS ${r.rms.toFixed(3)}  ${(r.bytes / 1024).toFixed(0).padStart(5)} KB${loop}`,
  );
  for (const p of r.problems) console.log(`    ! ${p}`);
}

const failures = reports.filter((r) => r.problems.length);
// Kombo basamakları gerçekten tizleşiyor mu? (sıfır geçiş hızı artmalı)
const pops = reports.filter((r) => /^pop\d$/.test(r.name));
const climbing = pops.every((r, i) => i === 0 || r.zcr > pops[i - 1].zcr);
if (!climbing) console.log(`✗ pop1…pop5 tizleşmiyor: ${pops.map((r) => r.zcr.toFixed(0)).join(' ')}`);
// Müzik efektlerin altında mı?
const loudestMusic = Math.max(...reports.filter((r) => r.name.startsWith('music-')).map((r) => r.peak));
const quietestEffect = Math.min(...reports.filter((r) => !r.name.startsWith('music-')).map((r) => r.peak));
const balanced = loudestMusic < quietestEffect;
if (!balanced) console.log(`✗ müzik tepe düzeyi (${loudestMusic.toFixed(3)}) en kısık efektten (${quietestEffect.toFixed(3)}) yüksek`);

if (failures.length || !climbing || !balanced) {
  console.log(`\n${failures.length} dosyada sorun var.`);
  process.exit(1);
}
console.log(`\n${reports.length} dosya üretildi ve doğrulandı → ${OUT}`);
