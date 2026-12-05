/**
 * Naybor çizimleri: parametrik ve platformdan bağımsız.
 *
 * `drawNaybor` düz bir düğüm ağacı döndürür (etiket + öznitelikler). Aynı ağaç
 * uygulamada react-native-svg ile (components/character/Naybor.tsx), web
 * sayfalarında ve mağaza görsellerinde SVG metni olarak (art/toSvg.ts) çizilir:
 * her tür, her sayı ve her ruh hali için ayrı görsel gerekmez.
 *
 * Tuval 100×100'dür. Tür silüetinden anlaşılır (renk yardımcıdır): Bobo yuvarlak,
 * Kiki'nin kulakları ve ayakları köşelere uzanır, Dürbi dürbünlüdür, Pofu'nun
 * kocaman kolları vardır, Puf dalgalı etekli bir hayalettir, Zıpzıp yaylı
 * ayaklıdır, Kaya yüzü olmayan köşeli bir taştır.
 */
import type { Kind } from '@/engine/types';

/** `calm`: Usta kipinde hazır ve kalabalık aynı, ifadesiz yüzle çizilir. */
export type Mood = 'ready' | 'crowded' | 'locked' | 'calm';

export interface SvgNode {
  tag: 'g' | 'path' | 'circle' | 'ellipse' | 'rect' | 'text';
  attrs: Record<string, string | number>;
  children?: SvgNode[];
  text?: string;
}

export interface NayborOptions {
  kind: Kind;
  /** İstek (karnındaki sayı). */
  want: number;
  /** O an saydığı karakter sayısı (noktalar). */
  count: number;
  mood: Mood;
  /** Hazır çerçevesi çizilsin mi? */
  outline?: boolean;
  /** Gözler kapalı (göz kırpma karesi). */
  blink?: boolean;
  /** Renk körlüğü dostu mod: tür rozeti ve daha kalın çizgiler. */
  colorBlind?: boolean;
  /** Sayım noktaları gizlensin (Usta kipi): yalnızca istek sayısı görünür. */
  hidePips?: boolean;
  /** Sayı ve noktalar gizlensin (albüm, simge, pazarlama görselleri). */
  bare?: boolean;
  colors: Record<Kind, { body: string; shade: string; ink: string }>;
  /** Çerçeve ve "fazla" noktaların rengi. */
  outlineColor: string;
  accentColor: string;
  fontFamily?: string;
  /** Web/SVG çıktısında aileyle birlikte istenen kalınlık (uygulamada verilmez). */
  fontWeight?: string;
}

const node = (tag: SvgNode['tag'], attrs: SvgNode['attrs'], children?: SvgNode[], text?: string): SvgNode => ({ tag, attrs, children, text });

/** Köşeleri yuvarlak dikdörtgen yolu. */
function roundRect(x: number, y: number, w: number, h: number, r: number): string {
  return `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
}

interface Shape {
  /** Gövdenin arkasındaki parçalar (kulak, kol, ayak): gövdeyle aynı renkte. */
  back: string[];
  body: string;
  /** Yüz ve karın yerleşimi. */
  eyeY: number;
  eyeDx: number;
  eyeR: number;
  mouthY: number;
  numY: number;
  numSize: number;
  pipY: number;
}

const SHAPES: Record<Exclude<Kind, 'kaya'>, Shape> = {
  bobo: {
    back: ['M27 84Q27 78 35 78Q43 78 43 84V91Q43 95 35 95Q27 95 27 91Z', 'M57 84Q57 78 65 78Q73 78 73 84V91Q73 95 65 95Q57 95 57 91Z'],
    body: roundRect(11, 8, 78, 80, 36),
    eyeY: 33,
    eyeDx: 14,
    eyeR: 8.5,
    mouthY: 46,
    numY: 75,
    numSize: 27,
    pipY: 82.5,
  },
  kiki: {
    back: [
      'M20 36L5 3Q4 1 7 2L42 16Z',
      'M80 36L95 3Q96 1 93 2L58 16Z',
      'M22 72L5 95Q4 98 8 97L38 88Z',
      'M78 72L95 95Q96 98 92 97L62 88Z',
    ],
    body: roundRect(14, 13, 72, 76, 32),
    eyeY: 36,
    eyeDx: 13,
    eyeR: 8,
    mouthY: 48,
    numY: 76,
    numSize: 26,
    pipY: 83,
  },
  durbi: {
    back: ['M28 85Q28 79 36 79Q44 79 44 85V92Q44 95 36 95Q28 95 28 92Z', 'M56 85Q56 79 64 79Q72 79 72 85V92Q72 95 64 95Q56 95 56 92Z', 'M44 6Q50 -3 56 6V16H44Z'],
    body: roundRect(13, 10, 74, 79, 34),
    eyeY: 34,
    eyeDx: 15.5,
    eyeR: 11.5,
    mouthY: 52,
    numY: 77,
    numSize: 24,
    pipY: 83.5,
  },
  pofu: {
    back: [
      'M24 40Q2 28 2 48Q2 70 26 64Z',
      'M76 40Q98 28 98 48Q98 70 74 64Z',
      'M29 85Q29 80 37 80Q45 80 45 85V92Q45 95 37 95Q29 95 29 92Z',
      'M55 85Q55 80 63 80Q71 80 71 85V92Q71 95 63 95Q55 95 55 92Z',
    ],
    body: roundRect(17, 8, 66, 81, 33),
    eyeY: 33,
    eyeDx: 12.5,
    eyeR: 8,
    mouthY: 46,
    numY: 75,
    numSize: 26,
    pipY: 82.5,
  },
  puf: {
    back: [],
    body: 'M13 48Q13 8 50 8Q87 8 87 48V88Q87 93 82 90Q74.5 84 68.5 90Q62 96 56 90Q50 84 44 90Q38 96 31.5 90Q25.5 84 18 90Q13 93 13 88Z',
    eyeY: 34,
    eyeDx: 13,
    eyeR: 8,
    mouthY: 47,
    numY: 73,
    numSize: 25,
    pipY: 80,
  },
  zipzip: {
    back: [
      'M40 9Q34 -2 29 3',
      'M60 9Q66 -2 71 3',
    ],
    body: roundRect(14, 7, 72, 70, 31),
    eyeY: 28,
    eyeDx: 13,
    eyeR: 8,
    mouthY: 40,
    numY: 66,
    numSize: 24,
    pipY: 72.5,
  },
};

/** İstek sayısının altındaki noktalar: sayım. İstekten fazlası vurgu rengiyle (gitmesi gerekenler). */
function pips(count: number, want: number, y: number, ink: string, accent: string, strong: boolean): SvgNode[] {
  const out: SvgNode[] = [];
  const total = Math.max(count, want);
  if (total === 0) {
    out.push(node('rect', { x: 43, y: y - 1.3, width: 14, height: 2.6, rx: 1.3, fill: ink, opacity: 0.45 }));
    return out;
  }
  const gap = total > 6 ? 6.6 : 8.2;
  const r = total > 6 ? 2.5 : 3;
  const start = 50 - ((total - 1) * gap) / 2;
  for (let i = 0; i < total; i++) {
    const cx = start + i * gap;
    if (i >= count) {
      // Eksik: istenen ama artık gelmeyecek komşu (kilitli).
      out.push(node('circle', { cx, cy: y, r: r - 0.8, fill: 'none', stroke: ink, strokeWidth: 1.4, opacity: 0.55 }));
    } else if (i >= want) {
      // Fazla: gitmesi gereken komşu.
      out.push(node('circle', { cx, cy: y, r: r + (strong ? 0.6 : 0.2), fill: accent, stroke: '#FFFFFF', strokeWidth: strong ? 1.4 : 0.9 }));
    } else {
      out.push(node('circle', { cx, cy: y, r, fill: ink }));
    }
  }
  return out;
}

function face(shape: Shape, kind: Kind, mood: Mood, blink: boolean, ink: string): SvgNode[] {
  const out: SvgNode[] = [];
  const { eyeY, eyeDx, eyeR, mouthY } = shape;
  const left = 50 - eyeDx;
  const right = 50 + eyeDx;
  const binocular = kind === 'durbi';

  if (binocular) {
    // Dürbün: iki kalın çerçeveli mercek, köprü ve yan kayışlar.
    out.push(node('path', { d: `M${left + eyeR - 1} ${eyeY - 3}H${right - eyeR + 1}V${eyeY + 3}H${left + eyeR - 1}Z`, fill: ink }));
    out.push(node('path', { d: `M${left - eyeR} ${eyeY}L13 ${eyeY - 4}M${right + eyeR} ${eyeY}L87 ${eyeY - 4}`, stroke: ink, strokeWidth: 3.5, strokeLinecap: 'round', fill: 'none' }));
  }

  if (mood === 'locked') {
    // Küs: gözler kapalı, küçük bir "o" ağız, tepede z z.
    if (binocular) {
      out.push(node('circle', { cx: left, cy: eyeY, r: eyeR, fill: '#DCE6EE', stroke: ink, strokeWidth: 4.5 }));
      out.push(node('circle', { cx: right, cy: eyeY, r: eyeR, fill: '#DCE6EE', stroke: ink, strokeWidth: 4.5 }));
    }
    const w = binocular ? 5.5 : 7;
    out.push(node('path', { d: `M${left - w} ${eyeY}q${w} ${w * 0.7} ${w * 2} 0M${right - w} ${eyeY}q${w} ${w * 0.7} ${w * 2} 0`, stroke: ink, strokeWidth: 3.2, strokeLinecap: 'round', fill: 'none' }));
    out.push(node('ellipse', { cx: 50, cy: mouthY + 3, rx: 3.2, ry: 3.8, fill: ink, opacity: 0.85 }));
    return out;
  }

  if (blink) {
    if (binocular) {
      out.push(node('circle', { cx: left, cy: eyeY, r: eyeR, fill: '#FFFFFF', stroke: ink, strokeWidth: 4.5 }));
      out.push(node('circle', { cx: right, cy: eyeY, r: eyeR, fill: '#FFFFFF', stroke: ink, strokeWidth: 4.5 }));
    }
    const w = binocular ? 5.5 : 7;
    out.push(node('path', { d: `M${left - w} ${eyeY}h${w * 2}M${right - w} ${eyeY}h${w * 2}`, stroke: ink, strokeWidth: 3.2, strokeLinecap: 'round', fill: 'none' }));
  } else {
    const pupilDy = mood === 'crowded' ? 2 : 0;
    const pupilR = binocular ? 5 : 4.3;
    for (const cx of [left, right]) {
      out.push(node('circle', { cx, cy: eyeY, r: eyeR, fill: '#FFFFFF', ...(binocular ? { stroke: ink, strokeWidth: 4.5 } : kind === 'puf' ? { stroke: ink, strokeWidth: 1.4, strokeOpacity: 0.45 } : {}) }));
      out.push(node('circle', { cx, cy: eyeY + pupilDy, r: pupilR, fill: ink }));
      out.push(node('circle', { cx: cx + 1.6, cy: eyeY + pupilDy - 1.8, r: 1.5, fill: '#FFFFFF' }));
    }
  }

  if (mood === 'crowded') {
    // Kalabalık: çatık kaşlar, somurtan ağız.
    const browY = eyeY - eyeR - (binocular ? 5.5 : 3.5);
    out.push(node('path', { d: `M${left - 8} ${browY - 2.5}L${left + 7} ${browY + 2.5}M${right + 8} ${browY - 2.5}L${right - 7} ${browY + 2.5}`, stroke: ink, strokeWidth: 3.4, strokeLinecap: 'round', fill: 'none' }));
    out.push(node('path', { d: `M42 ${mouthY + 6}Q50 ${mouthY - 1.5} 58 ${mouthY + 6}`, stroke: ink, strokeWidth: 3.2, strokeLinecap: 'round', fill: 'none' }));
  } else if (mood === 'calm') {
    // İfadesiz: düz, kısa bir ağız (hazır mı kalabalık mı belli etmez).
    out.push(node('path', { d: `M43.5 ${mouthY + 3}H56.5`, stroke: ink, strokeWidth: 3.2, strokeLinecap: 'round', fill: 'none' }));
  } else {
    // Hazır: kocaman gülümseme.
    out.push(node('path', { d: `M40.5 ${mouthY}Q50 ${mouthY + 11} 59.5 ${mouthY}`, stroke: ink, strokeWidth: 3.2, strokeLinecap: 'round', fill: 'none' }));
  }
  return out;
}

/** Renk körlüğü modunda sol üst köşedeki tür rozeti: neyi saydığını çizer. */
function badge(kind: Kind, ink: string): SvgNode[] {
  const cx = 17;
  const cy = 17;
  const out: SvgNode[] = [node('circle', { cx, cy, r: 12.5, fill: '#FFFFFF', stroke: ink, strokeWidth: 2.2 })];
  const stroke = { stroke: ink, strokeWidth: 3, strokeLinecap: 'round', fill: 'none' } as const;
  switch (kind) {
    case 'bobo':
    case 'puf':
      out.push(node('path', { d: `M${cx - 7} ${cy}h14M${cx} ${cy - 7}v14`, ...stroke, ...(kind === 'puf' ? { strokeDasharray: '2.5 3.2' } : {}) }));
      break;
    case 'kiki':
      out.push(node('path', { d: `M${cx - 5.5} ${cy - 5.5}l11 11M${cx + 5.5} ${cy - 5.5}l-11 11`, ...stroke }));
      break;
    case 'durbi':
      out.push(node('path', { d: `M${cx - 8} ${cy}h16M${cx} ${cy - 8}v16`, ...stroke, strokeWidth: 2, strokeDasharray: '1 3.4' }));
      out.push(node('circle', { cx, cy, r: 3, fill: ink }));
      break;
    case 'pofu':
      out.push(node('rect', { x: cx - 6.5, y: cy - 6.5, width: 13, height: 13, rx: 2.5, ...stroke, strokeWidth: 2.6 }));
      break;
    case 'zipzip':
      out.push(node('path', { d: `M${cx - 4} ${cy - 7}v12h9`, ...stroke, strokeLinejoin: 'round' }));
      break;
    default:
      break;
  }
  return out;
}

function drawRock(options: NayborOptions): SvgNode[] {
  const { body, shade, ink } = options.colors.kaya;
  const rock = 'M22 30L42 13L70 15L88 38L84 76L60 90L28 87L12 62Z';
  return [
    node('path', { d: rock, fill: shade, stroke: shade, strokeWidth: 9, strokeLinejoin: 'round', transform: 'translate(0 5)' }),
    node('path', { d: rock, fill: body, stroke: body, strokeWidth: 9, strokeLinejoin: 'round' }),
    // Işık alan yüzey ve çatlaklar.
    node('path', { d: 'M30 30L44 19L66 21L52 34Z', fill: '#FFFFFF', opacity: 0.28 }),
    node('path', { d: 'M52 34L58 52L46 66M58 52L74 58', stroke: ink, strokeWidth: 2.6, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none', opacity: 0.45 }),
    // Yosun.
    node('path', { d: 'M17 44Q22 30 36 24Q40 30 34 36Q30 46 21 50Z', fill: '#6FBF73' }),
    node('path', { d: 'M64 12Q78 14 88 34Q82 36 78 30Q72 22 62 20Z', fill: '#6FBF73' }),
    node('circle', { cx: 26, cy: 76, r: 5, fill: '#6FBF73' }),
    node('circle', { cx: 33, cy: 81, r: 3.4, fill: '#8FD08F' }),
    ...(options.colorBlind
      ? [node('path', { d: 'M38 44L62 68M62 44L38 68', stroke: ink, strokeWidth: 3, strokeLinecap: 'round', opacity: 0.35, fill: 'none' })]
      : []),
  ];
}

export function drawNaybor(options: NayborOptions): SvgNode[] {
  if (options.kind === 'kaya') return drawRock(options);
  const { kind, want, count, mood, colors } = options;
  const { body, shade, ink } = colors[kind];
  const shape = SHAPES[kind];
  const locked = mood === 'locked';
  const out: SvgNode[] = [];
  const outline = options.outline && mood === 'ready';
  const strokeWidth = options.colorBlind ? 5.5 : 4.5;
  const isGhost = kind === 'puf';
  const isSpring = kind === 'zipzip';

  const fill = locked ? mixGray(body) : body;
  const dark = locked ? mixGray(shade) : shade;

  const figure: SvgNode[] = [];
  // Hazır çerçevesi: silüetin tamamını saran kalın çizgi (en altta, dışarı taşar).
  if (outline) {
    for (const d of isSpring ? [] : shape.back) figure.push(node('path', { d, fill: options.outlineColor, stroke: options.outlineColor, strokeWidth: strokeWidth * 2, strokeLinejoin: 'round' }));
    figure.push(node('path', { d: shape.body, fill: options.outlineColor, stroke: options.outlineColor, strokeWidth: strokeWidth * 2, strokeLinejoin: 'round' }));
    figure.push(node('path', { d: shape.body, fill: options.outlineColor, stroke: options.outlineColor, strokeWidth: strokeWidth * 2, strokeLinejoin: 'round', transform: 'translate(0 5)' }));
  }

  if (isSpring) {
    // Yaylı ayaklar: iki zikzak yay ve tabanlar.
    for (const x of [35, 65]) {
      figure.push(node('path', { d: `M${x} 76L${x - 7} 80L${x + 7} 84L${x - 7} 88L${x} 92`, stroke: dark, strokeWidth: 4.2, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' }));
      figure.push(node('ellipse', { cx: x, cy: 94, rx: 10, ry: 4, fill: dark }));
    }
    // Antenler.
    for (const d of shape.back) figure.push(node('path', { d, stroke: dark, strokeWidth: 3.6, strokeLinecap: 'round', fill: 'none' }));
    figure.push(node('circle', { cx: 28.5, cy: 3.5, r: 4.2, fill }));
    figure.push(node('circle', { cx: 71.5, cy: 3.5, r: 4.2, fill }));
  } else {
    for (const d of shape.back) figure.push(node('path', { d, fill: dark }));
  }

  // Gövdenin alt gölgesi (kalınlık hissi) ve gövde.
  figure.push(node('path', { d: shape.body, fill: dark, transform: 'translate(0 5)' }));
  figure.push(node('path', { d: shape.body, fill, ...(isGhost ? { stroke: ink, strokeOpacity: 0.35, strokeWidth: 2, strokeDasharray: '3 4' } : {}) }));

  if (kind === 'kiki') {
    // Kulak içleri.
    figure.push(node('path', { d: 'M20 30L11 9L32 18Z', fill: '#FFFFFF', opacity: 0.35 }));
    figure.push(node('path', { d: 'M80 30L89 9L68 18Z', fill: '#FFFFFF', opacity: 0.35 }));
  }
  if (kind === 'pofu') {
    // Avuç içleri ve al yanaklar.
    figure.push(node('circle', { cx: 9, cy: 49, r: 4.5, fill: '#FFFFFF', opacity: 0.45 }));
    figure.push(node('circle', { cx: 91, cy: 49, r: 4.5, fill: '#FFFFFF', opacity: 0.45 }));
    if (!locked) {
      figure.push(node('ellipse', { cx: 28, cy: 45, rx: 5.5, ry: 3.6, fill: '#FF6F9C', opacity: 0.55 }));
      figure.push(node('ellipse', { cx: 72, cy: 45, rx: 5.5, ry: 3.6, fill: '#FF6F9C', opacity: 0.55 }));
    }
  }
  // Üstte ışık parlaması.
  figure.push(node('ellipse', { cx: 34, cy: shape.eyeY - 16, rx: 12, ry: 5, fill: '#FFFFFF', opacity: 0.35, transform: `rotate(-18 34 ${shape.eyeY - 16})` }));
  // Karın: sayının okunması için açık bir yama.
  if (!options.bare) figure.push(node('ellipse', { cx: 50, cy: shape.numY - 6, rx: 23, ry: 15.5, fill: '#FFFFFF', opacity: isGhost ? 0.6 : 0.4 }));

  out.push(node('g', { opacity: isGhost ? (locked ? 0.6 : 0.82) : locked ? 0.78 : 1 }, figure));
  out.push(...face(shape, kind, mood, options.blink === true, ink));

  if (locked) {
    out.push(node('text', { x: 78, y: 16, fontSize: 15, fill: ink, opacity: 0.7, ...font(options) }, undefined, 'z'));
    out.push(node('text', { x: 88, y: 8, fontSize: 10, fill: ink, opacity: 0.55, ...font(options) }, undefined, 'z'));
  }

  if (!options.bare) {
    out.push(
      node(
        'text',
        { x: 50, y: shape.numY, fontSize: shape.numSize, textAnchor: 'middle', fill: ink, ...font(options) },
        undefined,
        String(want),
      ),
    );
    if (!options.hidePips) out.push(...pips(count, want, shape.pipY, ink, options.accentColor, options.colorBlind === true));
  }
  if (options.colorBlind) out.push(...badge(kind, ink));
  return out;
}

/** Yazı tipi: aile verildiyse kalınlık ailenin içindedir (Android'de fontWeight sistem yazı tipine düşürür). */
function font(options: NayborOptions): Record<string, string> {
  return options.fontFamily ? { fontFamily: options.fontFamily, ...(options.fontWeight ? { fontWeight: options.fontWeight } : {}) } : { fontWeight: '800' };
}

/** Rengi griye yaklaştırır (küs karakter soluk görünür). */
function mixGray(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const gray = 0.3 * r + 0.59 * g + 0.11 * b;
  const mix = (c: number) => Math.round(c * 0.4 + gray * 0.45 + 205 * 0.15);
  return `#${[mix(r), mix(g), mix(b)].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}
