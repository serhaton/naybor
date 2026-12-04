/** Düğüm ağacını SVG metnine çevirir (web sayfaları, simge ve mağaza görselleri için). */
import type { SvgNode } from './naybor';

const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

export function nodesToSvg(nodes: readonly SvgNode[]): string {
  return nodes
    .map((n) => {
      const attrs = Object.entries(n.attrs)
        .map(([key, value]) => ` ${kebab(key)}="${escape(String(value))}"`)
        .join('');
      const inner = n.children ? nodesToSvg(n.children) : n.text !== undefined ? escape(n.text) : '';
      return inner ? `<${n.tag}${attrs}>${inner}</${n.tag}>` : `<${n.tag}${attrs}/>`;
    })
    .join('');
}

export function svgDocument(nodes: readonly SvgNode[], size = 100, viewBox = '-6 -6 112 112'): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${size}" height="${size}">${nodesToSvg(nodes)}</svg>`;
}
