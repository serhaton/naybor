/**
 * Durağan görselleri üretir: uygulama simgeleri, açılış görseli, web sitesi
 * karakterleri, sosyal kartlar, Play öne çıkan görseli ve başarım simgeleri.
 *
 *   npx tsx scripts/make-assets.ts
 *
 * Çizimler `src/art/naybor.ts` içindeki tek kaynaktan gelir. SVG'ler başsız
 * Chrome ile 2× çözünürlükte piksele çevrilir, python3 + PIL ile küçültülür ve
 * istenen biçimde (saydam RGBA ya da opak RGB) kaydedilir.
 *
 * Gerekenler: Google Chrome (CHROME ortam değişkeniyle yol verilebilir), python3 + Pillow.
 */
import { execFile, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { drawNaybor, type NayborOptions, type SvgNode } from '../src/art/naybor';
import { nodesToSvg, svgDocument } from '../src/art/toSvg';
import type { Kind } from '../src/engine/types';
import { achievements, type Achievement } from '../src/game/achievements';
import { kindColors, lightColors, worldTints } from '../src/theme/colors';

const ROOT = resolve(__dirname, '..');
const WORK = join(tmpdir(), 'naybor-assets-work');
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const INK = lightColors.ink;
const SKY_CENTRE = '#8AD6FF';
const SKY_EDGE = '#4AA3E6';
const SCALE = 2; // Chrome'da çizim katsayısı; PIL ile geri küçültülür.

const fontFile = (pkg: string, weight: string, file: string) => join(ROOT, 'node_modules/@expo-google-fonts', pkg, weight, file);
const fontFace = (family: string, weight: number, path: string) =>
  `@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/ttf;base64,${readFileSync(path).toString('base64')}) format('truetype');}`;
const FONT_CSS = [
  fontFace('Baloo 2', 800, fontFile('baloo-2', '800ExtraBold', 'Baloo2_800ExtraBold.ttf')),
  fontFace('Baloo 2', 700, fontFile('baloo-2', '700Bold', 'Baloo2_700Bold.ttf')),
  fontFace('Baloo 2', 600, fontFile('baloo-2', '600SemiBold', 'Baloo2_600SemiBold.ttf')),
].join('');

// ---------------------------------------------------------------- çizim yardımcıları

/** Tırnaklı olmalı: SVG özniteliğinde tırnaksız `Baloo 2` geçersiz bir CSS adıdır ve serif yazıya düşer. */
const FONT = "'Baloo 2'";
const base: Pick<NayborOptions, 'colors' | 'outlineColor' | 'accentColor'> = { colors: kindColors, outlineColor: INK, accentColor: lightColors.accent };

function naybor(kind: Kind, options: Partial<NayborOptions> = {}): SvgNode[] {
  return drawNaybor({ kind, want: 2, count: 2, mood: 'ready', fontFamily: FONT, fontWeight: '800', ...base, ...options });
}

/** Her türün 100×100 tuvaldeki gerçek sınır kutusu: [x0, y0, x1, y1]. */
const BOUNDS: Record<Kind, [number, number, number, number]> = {
  bobo: [11, 8, 89, 95],
  kiki: [4, 1, 96, 98],
  durbi: [13, 1, 87, 95],
  kaya: [7, 8, 93, 99],
  pofu: [2, 8, 98, 95],
  puf: [13, 8, 87, 96],
  zipzip: [14, -1, 86, 98],
};

/** Karakteri, sınır kutusunun merkezi (cx, cy)'ye gelecek ve `unit` piksel/birim olacak biçimde yerleştirir. */
function place(kind: Kind, nodes: readonly SvgNode[] | string, cx: number, cy: number, unit: number): string {
  const [x0, y0, x1, y1] = BOUNDS[kind];
  const inner = typeof nodes === 'string' ? nodes : nodesToSvg(nodes);
  return `<g transform="translate(${cx - ((x0 + x1) / 2) * unit} ${cy - ((y0 + y1) / 2) * unit}) scale(${unit})">${inner}</g>`;
}

const svg = (w: number, h: number, inner: string, defs = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${inner}</svg>`;

const skyDefs = (id = 'sky', cx = '50%', cy = '45%', r = '75%') =>
  `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"><stop offset="0" stop-color="${SKY_CENTRE}"/><stop offset="1" stop-color="${SKY_EDGE}"/></radialGradient>` +
  `<filter id="soft" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="10"/></filter>`;

const shadow = (cx: number, cy: number, rx: number, ry: number, opacity = 0.28) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${INK}" opacity="${opacity}" filter="url(#soft)"/>`;

// ---------------------------------------------------------------- simgeler

const BOBO_W = 78; // Bobo'nun birim genişliği
const BOBO_H = 87;

function iconSvg(): string {
  const unit = (1024 * 0.68) / BOBO_W;
  const cy = 500;
  const bottom = cy + (BOBO_H / 2) * unit;
  return svg(
    1024,
    1024,
    `<rect width="1024" height="1024" fill="url(#sky)"/>` +
      `<ellipse cx="512" cy="1010" rx="760" ry="170" fill="#FFFFFF" opacity="0.16"/>` +
      shadow(512, bottom + 6, 300, 34, 0.32) +
      place('bobo', naybor('bobo'), 512, cy, unit),
    skyDefs('sky', '50%', '45%', '72%'),
  );
}

function foregroundSvg(): string {
  const unit = (1024 * 0.6) / BOBO_H;
  return svg(1024, 1024, place('bobo', naybor('bobo'), 512, 512, unit));
}

function splashSvg(): string {
  const unit = (1024 * 0.8) / BOBO_H;
  return svg(1024, 1024, place('bobo', naybor('bobo'), 512, 512, unit));
}

/** Tek renkli (temalı) simge: beyaz silüet; gözler, gülümseme ve sayı oyulmuş. */
function monochromeSvg(): string {
  const [figure, ...rest] = naybor('bobo');
  const white = (n: SvgNode): SvgNode => {
    const attrs: SvgNode['attrs'] = { ...n.attrs };
    delete attrs.opacity;
    if (attrs.fill !== undefined && attrs.fill !== 'none') attrs.fill = '#FFFFFF';
    if (attrs.stroke !== undefined) attrs.stroke = '#FFFFFF';
    return { ...n, attrs, children: n.children?.map(white) };
  };
  const holes: SvgNode[] = [];
  for (const n of rest) {
    const attrs: SvgNode['attrs'] = { ...n.attrs };
    delete attrs.opacity;
    if (n.tag === 'circle') {
      const r = Number(attrs.r);
      if (r < 2) continue; // göz parıltısı
      // Göz akı oyulur, göz bebeği yeniden dolar; noktalar oyulur.
      attrs.fill = r > 4 && r < 5 ? '#FFFFFF' : '#000000';
    } else if (attrs.stroke !== undefined) {
      attrs.stroke = '#000000';
      attrs.strokeWidth = Number(attrs.strokeWidth) + 1.2;
    } else {
      attrs.fill = '#000000';
    }
    holes.push({ ...n, attrs });
  }
  const unit = (1024 * 0.6) / BOBO_H;
  const mask = `<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">${place('bobo', [white(figure as SvgNode), ...holes], 512, 512, unit)}</mask>`;
  return svg(1024, 1024, `<rect width="1024" height="1024" fill="#FFFFFF" mask="url(#m)"/>`, mask);
}

// ---------------------------------------------------------------- sosyal kart ve öne çıkan görsel

const CAST: { kind: Kind; want: number }[] = [
  { kind: 'bobo', want: 2 },
  { kind: 'kiki', want: 2 },
  { kind: 'durbi', want: 3 },
  { kind: 'pofu', want: 5 },
  { kind: 'puf', want: 1 },
  { kind: 'zipzip', want: 3 },
];

interface CardLayout {
  w: number;
  h: number;
  titleSize: number;
  titleY: number;
  taglineSize: number;
  taglineY: number;
  /** Karakter kutusunun kenarı (piksel) ve aralarındaki adım. */
  charSize: number;
  step: number;
  charY: number;
}

function cardSvg(layout: CardLayout, tagline: string): string {
  const { w, h, titleSize, titleY, taglineSize, taglineY, charSize, step, charY } = layout;
  const unit = charSize / 100;
  const startX = w / 2 - ((CAST.length - 1) * step) / 2;
  let cast = '';
  CAST.forEach(({ kind, want }, i) => {
    const cx = startX + i * step;
    // Hafif bir zıplama: sıra tekdüze durmasın.
    const cy = charY + (i % 2 === 0 ? 0 : -charSize * 0.07);
    cast += shadow(cx, charY + charSize * 0.5, charSize * 0.36, charSize * 0.06, 0.3);
    cast += `<g transform="translate(${cx - 50 * unit} ${cy - 50 * unit}) scale(${unit})">${nodesToSvg(naybor(kind, { want, count: want }))}</g>`;
  });
  const text = (y: number, size: number, weight: number, content: string, dy: number) =>
    `<g font-family="'Baloo 2'" font-weight="${weight}" font-size="${size}" text-anchor="middle">` +
    `<text x="${w / 2}" y="${y + dy}" fill="${INK}" opacity="0.55" filter="url(#textBlur)">${content}</text>` +
    `<text x="${w / 2}" y="${y + dy * 0.6}" fill="${INK}" opacity="0.35">${content}</text>` +
    `<text x="${w / 2}" y="${y}" fill="#FFFFFF">${content}</text></g>`;
  return svg(
    w,
    h,
    `<rect width="${w}" height="${h}" fill="url(#sky)"/>` +
      `<circle cx="${w * 0.1}" cy="${h * 0.2}" r="${h * 0.22}" fill="#FFFFFF" opacity="0.1"/>` +
      `<circle cx="${w * 0.9}" cy="${h * 0.14}" r="${h * 0.15}" fill="#FFFFFF" opacity="0.1"/>` +
      `<ellipse cx="${w / 2}" cy="${h * 1.08}" rx="${w * 0.75}" ry="${h * 0.42}" fill="#FFFFFF" opacity="0.2"/>` +
      text(titleY, titleSize, 800, 'Naybors', titleSize * 0.07) +
      text(taglineY, taglineSize, 700, tagline, taglineSize * 0.08) +
      cast,
    skyDefs('sky', '50%', '40%', '80%') + `<filter id="textBlur" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="${titleSize * 0.04}"/></filter>`,
  );
}

const OG: CardLayout = { w: 1200, h: 630, titleSize: 170, titleY: 200, taglineSize: 58, taglineY: 286, charSize: 172, step: 178, charY: 448 };
const FEATURE: CardLayout = { w: 1024, h: 500, titleSize: 124, titleY: 170, taglineSize: 44, taglineY: 236, charSize: 124, step: 132, charY: 356 };
/** App Store ürün sayfası başlığı (21:9) ve arama sonucu görseli (3:2); bkz. docs/store/creative. */
const HEADER: CardLayout = { w: 3840, h: 1646, titleSize: 444, titleY: 540, taglineSize: 151, taglineY: 765, charSize: 440, step: 500, charY: 1180 };
const SEARCH: CardLayout = { w: 3840, h: 2560, titleSize: 600, titleY: 800, taglineSize: 200, taglineY: 1090, charSize: 470, step: 510, charY: 1790 };
const SEARCH_SMALL: CardLayout = { w: 1920, h: 1280, titleSize: 300, titleY: 400, taglineSize: 100, taglineY: 545, charSize: 235, step: 255, charY: 895 };
const TAGLINES = { tr: 'Kaç komşu istiyor?', en: 'How many neighbors?' } as const;

// ---------------------------------------------------------------- başarım simgeleri

const GOLD = '#FFC531';
const strokeAttrs = `stroke="${INK}" stroke-width="5.5" stroke-linejoin="round" stroke-linecap="round"`;

function starPath(cx: number, cy: number, outer: number, inner: number): string {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    d += `${i === 0 ? 'M' : 'L'}${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  }
  return `${d}Z`;
}

/** 100×100 tuvalde kalın, yuvarlak hatlı genel rozetler. */
const SYMBOLS: Record<Exclude<Achievement['icon'], Kind>, string> = {
  star:
    `<path d="${starPath(50, 53, 46, 20)}" fill="#D99A1F" ${strokeAttrs} transform="translate(0 4)"/>` +
    `<path d="${starPath(50, 53, 46, 20)}" fill="${GOLD}" ${strokeAttrs}/>` +
    `<path d="M33 40Q38 30 46 26" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" fill="none" opacity="0.7"/>`,
  flame:
    `<path d="M50 5C57 25 80 38 80 63C80 82 67 95 50 95C33 95 20 82 20 63C20 49 28 41 34 30C38 38 43 40 46 35C50 27 48 17 50 5Z" fill="#FF7A4D" ${strokeAttrs}/>` +
    `<path d="M50 50C56 59 64 65 64 75C64 83 58 89 50 89C42 89 36 83 36 75C36 66 46 61 50 50Z" fill="${GOLD}"/>`,
  home:
    `<rect x="62" y="16" width="13" height="26" rx="3" fill="#B4BEC9" ${strokeAttrs}/>` +
    `<rect x="21" y="46" width="58" height="46" rx="7" fill="#FFF3D6" ${strokeAttrs}/>` +
    `<path d="M9 52L50 15L91 52Z" fill="#E5432B" ${strokeAttrs}/>` +
    `<path d="M42 92V72Q42 64 50 64Q58 64 58 72V92Z" fill="#FF7A4D" ${strokeAttrs}/>`,
  bolt:
    `<path d="M60 5L20 56H45L38 95L80 42H55Z" fill="#D99A1F" ${strokeAttrs} transform="translate(0 4)"/>` +
    `<path d="M60 5L20 56H45L38 95L80 42H55Z" fill="${GOLD}" ${strokeAttrs}/>`,
  eye:
    `<path d="M5 50Q50 6 95 50Q50 94 5 50Z" fill="#FFFFFF" ${strokeAttrs}/>` +
    `<circle cx="50" cy="50" r="19" fill="#5E9BE6" stroke="${INK}" stroke-width="5"/>` +
    `<circle cx="50" cy="50" r="9" fill="${INK}"/><circle cx="55" cy="44" r="4" fill="#FFFFFF"/>`,
  crown:
    `<path d="M15 82L7 30L32 50L50 16L68 50L93 30L85 82Z" fill="${GOLD}" ${strokeAttrs}/>` +
    `<path d="M15 82L13 68H87L85 82Z" fill="#D99A1F" ${strokeAttrs}/>` +
    `<circle cx="7" cy="30" r="6" fill="#E5432B" stroke="${INK}" stroke-width="4"/><circle cx="50" cy="16" r="6.5" fill="#E5432B" stroke="${INK}" stroke-width="4"/><circle cx="93" cy="30" r="6" fill="#E5432B" stroke="${INK}" stroke-width="4"/>` +
    `<circle cx="50" cy="56" r="5.5" fill="#5E9BE6" stroke="${INK}" stroke-width="3.5"/>`,
};

const TIER = { bronze: '#C9793A', silver: '#C3CED8', gold: GOLD } as const;

/** Dünya dışı başarımların madalyon ve halka renkleri. */
const MEDALS: Record<string, { fill: string; ring?: string }> = {
  nb_ach_first_neighbor: { fill: '#5DB4EE' },
  nb_ach_local: { fill: '#F2B63A' },
  nb_ach_master: { fill: '#7B6CF0', ring: TIER.gold },
  nb_ach_spotless: { fill: '#5E9BE6' },
  nb_ach_sparkling: { fill: '#A77BE8' },
  nb_ach_combo_master: { fill: '#F08A5B' },
  nb_ach_quick_hands: { fill: '#3DBE8B' },
  nb_ach_stubborn: { fill: '#8FA6C0' },
  nb_ach_curious: { fill: '#EB7BA2' },
  nb_ach_hard_first: { fill: '#1F2A44', ring: TIER.bronze },
  nb_ach_hard_25: { fill: '#1F2A44', ring: TIER.silver },
  nb_ach_hard_100: { fill: '#1F2A44', ring: TIER.gold },
  nb_ach_hard_flawless: { fill: '#E5432B', ring: TIER.gold },
  nb_ach_meet_kiki: { fill: '#F2B63A' },
  nb_ach_meet_durbi: { fill: '#F08A5B' },
  nb_ach_meet_pofu: { fill: '#5E9BE6' },
  nb_ach_meet_puf: { fill: '#7B6CF0' },
  nb_ach_meet_zipzip: { fill: '#EB7BA2' },
  nb_ach_daily_7: { fill: '#5DB4EE', ring: TIER.bronze },
  nb_ach_daily_30: { fill: '#5DB4EE', ring: TIER.silver },
  nb_ach_daily_100: { fill: '#5DB4EE', ring: TIER.gold },
  nb_ach_home_100: { fill: '#3DBE8B', ring: TIER.bronze },
  nb_ach_home_500: { fill: '#3DBE8B', ring: TIER.silver },
  nb_ach_home_2000: { fill: '#3DBE8B', ring: TIER.gold },
};

function mix(hex: string, other: string, t: number): string {
  const parse = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const a = parse(hex);
  const b = parse(other);
  return `#${a.map((c, i) => Math.round(c * (1 - t) + (b[i] as number) * t).toString(16).padStart(2, '0')).join('')}`;
}

/** Karakterin madalyon içindeki ölçeği (piksel/birim): silüet iç daireye sığacak kadar. */
const MEDAL_UNIT: Record<Kind, number> = { bobo: 2.9, kiki: 2.5, durbi: 2.8, kaya: 2.8, pofu: 2.9, puf: 2.9, zipzip: 2.7 };

function achievementSvg(a: Achievement): string {
  const medal = a.world ? { fill: (worldTints[a.world - 1] as (typeof worldTints)[number]).accent, ring: undefined } : (MEDALS[a.id] ?? { fill: '#5DB4EE' });
  const ring = medal.ring ?? '#FFFFFF';
  const bg = mix(medal.fill, '#FFFFFF', 0.72);
  const isKind = a.icon in kindColors;
  const art = isKind ? place(a.icon as Kind, naybor(a.icon as Kind, { bare: true }), 256, 256, MEDAL_UNIT[a.icon as Kind]) : `<g transform="translate(${256 - 50 * 2.8} ${256 - 50 * 2.8}) scale(2.8)">${SYMBOLS[a.icon as keyof typeof SYMBOLS]}</g>`;
  const extra =
    a.id === 'nb_ach_sparkling'
      ? `<path d="${starPath(126, 150, 30, 13)}" fill="#FFFFFF" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/><path d="${starPath(388, 356, 24, 10)}" fill="#FFFFFF" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>`
      : '';
  const badge = a.world
    ? `<circle cx="398" cy="402" r="66" fill="${INK}"/><circle cx="398" cy="398" r="58" fill="#FFFFFF" stroke="${INK}" stroke-width="12"/>` +
      `<text x="398" y="429" font-family="'Baloo 2'" font-weight="800" font-size="88" text-anchor="middle" fill="${INK}">${a.world}</text>`
    : '';
  return svg(
    512,
    512,
    `<rect width="512" height="512" fill="${bg}"/>` +
      `<circle cx="256" cy="268" r="226" fill="${INK}" opacity="0.18"/>` +
      `<circle cx="256" cy="256" r="226" fill="${INK}"/>` +
      `<circle cx="256" cy="256" r="213" fill="${ring}"/>` +
      `<circle cx="256" cy="256" r="181" fill="${INK}"/>` +
      `<circle cx="256" cy="256" r="172" fill="${medal.fill}"/>` +
      `<circle cx="256" cy="256" r="172" fill="url(#glow)"/>` +
      `<path d="M96 196A172 172 0 0 1 196 96" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round" fill="none" opacity="0.5" transform="translate(-22 -22)"/>` +
      extra +
      art +
      badge,
    `<radialGradient id="glow" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.5"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>`,
  );
}

// ---------------------------------------------------------------- piksele çevirme

interface Job {
  name: string;
  svg: string;
  w: number;
  h: number;
  out: string;
  /** Opak RGB (alfa kanalı yok) ya da saydam RGBA. */
  mode: 'RGB' | 'RGBA';
}

function shoot(job: Job, worker: number): Promise<{ raw: string; job: Job }> {
  const html = join(WORK, `${job.name}.html`);
  const raw = join(WORK, `${job.name}.raw.png`);
  writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>${FONT_CSS}html,body{margin:0;padding:0;background:transparent;overflow:hidden}svg{display:block}</style>${job.svg}`);
  return new Promise((done, fail) => {
    execFile(
      CHROME,
      [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        '--no-first-run',
        '--no-default-browser-check',
        `--user-data-dir=${join(WORK, `chrome-${worker}`)}`,
        '--default-background-color=00000000',
        `--force-device-scale-factor=${SCALE}`,
        `--window-size=${job.w},${job.h}`,
        '--virtual-time-budget=2000',
        `--screenshot=${raw}`,
        pathToFileURL(html).href,
      ],
      { timeout: 60_000 },
      (error) => (error || !existsSync(raw) ? fail(error ?? new Error(`Chrome did not write ${raw}`)) : done({ raw, job })),
    );
  });
}

const PY = `
import json, shutil, sys
from PIL import Image, ImageDraw

spec = json.load(open(sys.argv[1]))
for j in spec["jobs"]:
    im = Image.open(j["raw"]).convert("RGBA")
    want = (j["w"] * spec["scale"], j["h"] * spec["scale"])
    if im.size != want:
        raise SystemExit(f"{j['name']}: Chrome wrote {im.size}, expected {want}")
    im = im.resize((j["w"], j["h"]), Image.LANCZOS)
    if j["mode"] == "RGB":
        if im.getextrema()[3][0] < 255:
            raise SystemExit(f"{j['name']}: expected an opaque render")
        im = im.convert("RGB")
    im.save(j["out"], optimize=True)

d = spec["derived"]
icon = Image.open(d["icon"]).convert("RGB")
icon.save(d["icon1024"], optimize=True)
small = icon.resize((512, 512), Image.LANCZOS)
small.save(d["icon512"], optimize=True)
# Web sitesi simgesi: yuvarlak köşeli, dışı saydam (maske 4x çizilip küçültülür).
mask = Image.new("L", (2048, 2048), 0)
ImageDraw.Draw(mask).rounded_rectangle((0, 0, 2047, 2047), radius=int(2048 * 0.22), fill=255)
web = small.convert("RGBA")
web.putalpha(mask.resize((512, 512), Image.LANCZOS))
web.save(d["webIcon"], optimize=True)

for path in spec["report"]:
    im = Image.open(path)
    alpha = "opaque" if im.mode == "RGB" else ("transparent" if im.getextrema()[3][0] < 255 else "RGBA but fully opaque")
    print(f"{im.size[0]}x{im.size[1]} {im.mode:4} {alpha:11} {path}")
`;

async function main() {
  rmSync(WORK, { recursive: true, force: true });
  mkdirSync(WORK, { recursive: true });
  const out = (path: string) => {
    const full = join(ROOT, path);
    mkdirSync(dirname(full), { recursive: true });
    return full;
  };

  // 1) Karakter SVG'leri (doğrudan yazılır).
  const webFont = "'Baloo 2', 'Nunito', system-ui, sans-serif";
  const numbers: Partial<Record<Kind, number>> = { bobo: 2, kiki: 2, durbi: 3, pofu: 5, puf: 2, zipzip: 3 };
  const svgFiles: string[] = [];
  for (const kind of Object.keys(BOUNDS) as Kind[]) {
    const bare = out(`docs/assets/characters/${kind}.svg`);
    writeFileSync(bare, `${svgDocument(naybor(kind, { bare: true, want: 0, count: 0, fontFamily: webFont }), 240)}\n`);
    svgFiles.push(bare);
    const want = numbers[kind];
    if (want !== undefined) {
      const numbered = out(`docs/assets/characters/${kind}-number.svg`);
      writeFileSync(numbered, `${svgDocument(naybor(kind, { want, count: want, fontFamily: webFont }), 240)}\n`);
      svgFiles.push(numbered);
    }
  }

  // 2) Piksel görseller.
  const jobs: Job[] = [
    { name: 'icon', svg: iconSvg(), w: 1024, h: 1024, out: out('assets/icon.png'), mode: 'RGB' },
    { name: 'android-foreground', svg: foregroundSvg(), w: 1024, h: 1024, out: out('assets/android-icon-foreground.png'), mode: 'RGBA' },
    { name: 'android-monochrome', svg: monochromeSvg(), w: 1024, h: 1024, out: out('assets/android-icon-monochrome.png'), mode: 'RGBA' },
    { name: 'splash', svg: splashSvg(), w: 1024, h: 1024, out: out('assets/splash-icon.png'), mode: 'RGBA' },
  ];
  for (const lang of ['tr', 'en'] as const) {
    jobs.push({ name: `og-${lang}`, svg: cardSvg(OG, TAGLINES[lang]), w: OG.w, h: OG.h, out: out(`docs/assets/og-${lang}.png`), mode: 'RGB' });
    for (const [file, layout] of [['header-3840x1646', HEADER], ['search-3840x2560', SEARCH], ['search-1920x1280', SEARCH_SMALL]] as const) {
      jobs.push({ name: `${file}-${lang}`, svg: cardSvg(layout, TAGLINES[lang]), w: layout.w, h: layout.h, out: out(`docs/store/creative/${lang}/${file}.png`), mode: 'RGB' });
    }
    jobs.push({ name: `feature-${lang}`, svg: cardSvg(FEATURE, TAGLINES[lang]), w: FEATURE.w, h: FEATURE.h, out: out(`docs/store/feature-graphic-${lang}.png`), mode: 'RGB' });
  }
  for (const a of achievements) jobs.push({ name: a.id, svg: achievementSvg(a), w: 512, h: 512, out: out(`docs/store/achievement-icons/${a.id}.png`), mode: 'RGB' });

  const queue = [...jobs];
  const shots: { raw: string; job: Job }[] = [];
  await Promise.all(
    Array.from({ length: 6 }, async (_, worker) => {
      for (let job = queue.shift(); job; job = queue.shift()) shots.push(await shoot(job, worker));
    }),
  );

  const derived = { icon: out('assets/icon.png'), icon1024: out('docs/store/icon-1024.png'), icon512: out('docs/store/icon-512.png'), webIcon: out('docs/assets/icon.png') };
  const spec = join(WORK, 'spec.json');
  const script = join(WORK, 'finish.py');
  writeFileSync(
    spec,
    JSON.stringify({
      scale: SCALE,
      jobs: shots.map(({ raw, job }) => ({ raw, name: job.name, w: job.w, h: job.h, out: job.out, mode: job.mode })),
      derived,
      report: [...jobs.map((j) => j.out), derived.icon1024, derived.icon512, derived.webIcon],
    }),
  );
  writeFileSync(script, PY);
  process.stdout.write(execFileSync('python3', [script, spec], { encoding: 'utf8' }));
  for (const file of svgFiles) console.log(`svg 240x240              ${file}`);
  console.log(`\n${jobs.length + 3} PNG + ${svgFiles.length} SVG written. Intermediate files: ${WORK}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
