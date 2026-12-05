/**
 * Karakter çizimi: `drawNaybor`'ın düğüm ağacını react-native-svg ile çizer.
 * Göz kırpma bu bileşenin içindedir (her karakter kendi rastgele aralığıyla).
 */
import { memo, useEffect, useState, type ReactElement } from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect, Text as SvgText } from 'react-native-svg';

import { drawNaybor, type Mood, type SvgNode } from '@/art/naybor';
import type { Kind } from '@/engine';
import { useSettings } from '@/store/settings';
import { fonts, kindColors, useTheme } from '@/theme';

function render(node: SvgNode, key: number): ReactElement {
  const attrs = node.attrs as Record<string, never>;
  switch (node.tag) {
    case 'g':
      return (
        <G key={key} {...attrs}>
          {node.children?.map(render)}
        </G>
      );
    case 'path':
      return <Path key={key} {...attrs} />;
    case 'circle':
      return <Circle key={key} {...attrs} />;
    case 'ellipse':
      return <Ellipse key={key} {...attrs} />;
    case 'rect':
      return <Rect key={key} {...attrs} />;
    default:
      return (
        <SvgText key={key} {...attrs}>
          {node.text}
        </SvgText>
      );
  }
}

export interface NayborProps {
  kind: Kind;
  size: number;
  want?: number;
  count?: number;
  mood?: Mood;
  /** Hazır çerçevesi (ayar kapalıysa çizilmez). */
  outline?: boolean;
  /** Sayım noktaları olmadan (Usta kipi). */
  hidePips?: boolean;
  /** Sayı ve noktalar olmadan (albüm, kartlar). */
  bare?: boolean;
  /** Göz kırpsın mı? */
  alive?: boolean;
}

export const Naybor = memo(function Naybor({ kind, size, want = 0, count = 0, mood = 'ready', outline = false, hidePips = false, bare = false, alive = true }: NayborProps) {
  const { colors } = useTheme();
  const colorBlind = useSettings((s) => s.colorBlind);
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    if (!alive || mood === 'locked' || kind === 'kaya') return;
    let open: ReturnType<typeof setTimeout>;
    let close: ReturnType<typeof setTimeout>;
    const schedule = () => {
      open = setTimeout(
        () => {
          setBlink(true);
          close = setTimeout(() => {
            setBlink(false);
            schedule();
          }, 130);
        },
        2200 + Math.random() * 4200,
      );
    };
    schedule();
    return () => {
      clearTimeout(open);
      clearTimeout(close);
    };
  }, [alive, mood, kind]);

  const nodes = drawNaybor({
    kind,
    want,
    count,
    mood,
    outline,
    hidePips,
    bare,
    blink: blink && mood !== 'locked',
    colorBlind,
    colors: kindColors,
    outlineColor: colors.ink,
    accentColor: colors.accent,
    fontFamily: fonts.display,
  });
  return (
    <Svg width={size} height={size} viewBox="-6 -6 112 112">
      {nodes.map(render)}
    </Svg>
  );
});
