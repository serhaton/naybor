// Karakter çizimlerinin önizlemesi: scratch klasörüne bir HTML yazar (geliştirme aracı).
import { writeFileSync } from 'node:fs';

import { drawNaybor, type Mood } from '../src/art/naybor';
import { svgDocument } from '../src/art/toSvg';
import { kindColors } from '../src/theme/colors';
import { KINDS } from '../src/engine/types';

const out = process.argv[2] ?? 'art-preview.html';
const moods: Mood[] = ['ready', 'crowded', 'locked'];
let html = '<body style="background:#EAF2F7;font-family:sans-serif;margin:20px"><table cellpadding="6">';
for (const cb of [false, true]) {
  for (const kind of KINDS) {
    html += `<tr><td>${kind}${cb ? ' (cb)' : ''}</td>`;
    for (const mood of moods) {
      const want = kind === 'pofu' || kind === 'zipzip' ? 5 : 2;
      const count = mood === 'ready' ? want : mood === 'crowded' ? want + 2 : want - 1;
      html += `<td style="background:#DCE7EF;border-radius:14px">${svgDocument(drawNaybor({ kind, want, count, mood, outline: true, colorBlind: cb, colors: kindColors, outlineColor: '#14263A', accentColor: '#E5432B', fontFamily: 'Baloo 2' }), 130)}</td>`;
    }
    html += `<td style="background:#DCE7EF;border-radius:14px">${svgDocument(drawNaybor({ kind, want: 0, count: 0, mood: 'ready', blink: true, bare: true, colors: kindColors, outlineColor: '#14263A', accentColor: '#E5432B' }), 130)}</td>`;
    html += `<td style="background:#16222e;border-radius:14px">${svgDocument(drawNaybor({ kind, want: 1, count: 1, mood: 'ready', outline: true, colors: kindColors, outlineColor: '#EAF0F5', accentColor: '#FF7358', fontFamily: 'Baloo 2' }), 60)}</td></tr>`;
  }
}
html += '</table><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@800&display=swap"></body>';
writeFileSync(out, html);
console.log(out);
