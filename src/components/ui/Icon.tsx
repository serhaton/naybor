/** Çizgi simgeler (kendi SVG'lerimiz; simge yazı tipi ya da paket yok). 24×24 tuval. */
import Svg, { Path } from 'react-native-svg';

import { s } from '@/theme';

const GLYPHS = {
  back: ['M15 5l-7 7 7 7'],
  close: ['M6 6l12 12M18 6L6 18'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  chevron: ['M9 5l7 7-7 7'],
  pause: ['M8.5 5.5v13M15.5 5.5v13'],
  undo: ['M9 7L4.5 11.5 9 16', 'M5 11.5h8.5a5.5 5.5 0 010 11H11'],
  restart: ['M19.5 12a7.5 7.5 0 11-2.4-5.5', 'M19.8 3.8v4.4h-4.4'],
  hint: ['M9 17.5h6M10 20.5h4', 'M12 3.5a6 6 0 00-3.6 10.8c.6.5.9 1 .9 1.7h5.4c0-.7.3-1.2.9-1.7A6 6 0 0012 3.5z'],
  map: ['M9 4.5L3.5 6.5v13L9 17.5l6 2 5.5-2v-13L15 6.5l-6-2z', 'M9 4.5v13M15 6.5v13'],
  album: ['M5 4.5h12a2 2 0 012 2v13H7a2 2 0 01-2-2v-13z', 'M9 4.5v15', 'M12.5 9h3.5M12.5 12.5h3.5'],
  settings: ['M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1', 'M15 5v4M9 10v4M17 15v4'],
  home: ['M4 11.5L12 4.5l8 7', 'M6.5 10v9.5h11V10', 'M10 19.5v-5h4v5'],
  lock: ['M6.5 11h11v8.5h-11z', 'M8.5 11V8.5a3.5 3.5 0 017 0V11'],
  share: ['M12 15V4.5M8 8l4-4 4 4', 'M5.5 13v6.5h13V13'],
  calendar: ['M4.5 6.5h15v13h-15z', 'M4.5 10.5h15M8.5 4v4M15.5 4v4'],
  infinity: ['M8 8.5c-2.2 0-4 1.6-4 3.5s1.8 3.5 4 3.5c3.5 0 4.5-7 8-7 2.2 0 4 1.6 4 3.5s-1.8 3.5-4 3.5c-3.5 0-4.5-7-8-7z'],
  play: ['M8 5.5v13l11-6.5-11-6.5z'],
  ad: ['M3.5 6.5h17v11h-17z', 'M10.5 9.5v5l4-2.5-4-2.5z'],
  rescue: ['M12 4a8 8 0 100 16 8 8 0 000-16z', 'M12 9a3 3 0 100 6 3 3 0 000-6z', 'M6.3 6.3l3.6 3.6M14.1 14.1l3.6 3.6M17.7 6.3l-3.6 3.6M9.9 14.1l-3.6 3.6'],
  flame: ['M12 3.5c.5 3.5 5 5 5 10a5 5 0 01-10 0c0-2 1-3 2-4 .2 1.5 1 2.3 2 2.5-.5-3 .2-6 1-8.5z'],
  bolt: ['M13.5 3.5L6 13.5h5l-1 7 7.5-10h-5l1-7z'],
  clock: ['M12 3.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17z', 'M12 7.5V12l3 2'],
  eye: ['M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z', 'M12 9a3 3 0 100 6 3 3 0 000-6z'],
  crown: ['M4 8.5l4 4 4-7 4 7 4-4-1.5 10h-13L4 8.5z'],
  trophy: ['M8 4.5h8v5a4 4 0 01-8 0v-5z', 'M8 6.5H5v1a3 3 0 003 3M16 6.5h3v1a3 3 0 01-3 3', 'M12 13.5v3.5M8.5 19.5h7'],
  medal: ['M12 9.5a5 5 0 100 10 5 5 0 000-10z', 'M9 10L6.5 3.5h4L12 7l1.5-3.5h4L15 10'],
  heart: ['M12 19.5s-7.5-4.5-7.5-10a4 4 0 017.5-2 4 4 0 017.5 2c0 5.5-7.5 10-7.5 10z'],
  info: ['M12 3.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17z', 'M12 11v5.5M12 7.5v.5'],
  shield: ['M12 3.5l7 2.5v5.5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-2.5z'],
  mail: ['M3.5 6.5h17v11h-17z', 'M3.5 7l8.5 6.5L20.5 7'],
  trash: ['M5 7h14M9.5 7V4.5h5V7M7 7l1 12.5h8L17 7'],
  film: ['M4.5 5.5h15v13h-15z', 'M8 5.5v13M16 5.5v13M4.5 10h3.5M4.5 14h3.5M16 10h3.5M16 14h3.5'],
  doc: ['M6.5 3.5h8l3 3v14h-11v-17z', 'M9.5 11h5M9.5 14.5h5'],
  bell: ['M6 16.5V11a6 6 0 0112 0v5.5l1.5 2h-15l1.5-2z', 'M10 20.5a2 2 0 004 0'],
  cart: ['M3.5 5h2.5l2 10h9.5l1.5-7H7', 'M9.5 19a1 1 0 100 .01M16.5 19a1 1 0 100 .01'],
} as const;

export type IconName = keyof typeof GLYPHS | 'star';

const STAR = 'M12 2.8l2.75 5.9 6.45.8-4.75 4.45 1.25 6.4L12 17.15l-5.7 3.2 1.25-6.4L2.8 9.5l6.45-.8L12 2.8z';

export function Icon({ name, size = 24, color, filled = false, weight = 2.2 }: { name: IconName; size?: number; color: string; filled?: boolean; weight?: number }) {
  const px = s(size);
  if (name === 'star') {
    return (
      <Svg width={px} height={px} viewBox="0 0 24 24">
        <Path d={STAR} fill={color} stroke={color} strokeWidth={1.6} strokeLinejoin="round" />
      </Svg>
    );
  }
  return (
    <Svg width={px} height={px} viewBox="0 0 24 24">
      {GLYPHS[name].map((d, index) => (
        <Path key={index} d={d} fill={filled ? color : 'none'} stroke={color} strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </Svg>
  );
}
