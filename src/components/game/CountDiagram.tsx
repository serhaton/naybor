/** "Neyi sayar?" şeması: 5×5 küçük bir ızgarada türün baktığı kareler. */
import Svg, { Circle, Line, Rect } from 'react-native-svg';

import { offsetsOf, type Kind } from '@/engine';
import { kindColors, useTheme } from '@/theme';

export function CountDiagram({ kind, size }: { kind: Kind; size: number }) {
  const { colors } = useTheme();
  const cell = size / 5;
  const looked = new Set<string>();
  if (kind === 'durbi') {
    for (const d of [1, 2]) for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) looked.add(`${2 + dx * d},${2 + dy * d}`);
  } else if (kind === 'kaya') {
    for (const [dx, dy] of offsetsOf('pofu')) looked.add(`${2 + dx},${2 + dy}`);
  } else {
    for (const [dx, dy] of offsetsOf(kind)) looked.add(`${2 + dx},${2 + dy}`);
  }
  const cells = [];
  for (let y = 0; y < 5; y++) {
    for (let x = 0; x < 5; x++) {
      const center = x === 2 && y === 2;
      const on = looked.has(`${x},${y}`);
      cells.push(
        <Rect
          key={`${x}-${y}`}
          x={x * cell + cell * 0.08}
          y={y * cell + cell * 0.08}
          width={cell * 0.84}
          height={cell * 0.84}
          rx={cell * 0.2}
          fill={center ? kindColors[kind].body : on ? (kind === 'kaya' ? colors.muted : colors.accent) : colors.slot}
          opacity={center ? 1 : on ? (kind === 'kaya' ? 0.45 : kind === 'durbi' && (Math.abs(x - 2) === 2 || Math.abs(y - 2) === 2) ? 0.45 : 0.9) : 1}
          stroke={center ? kindColors[kind].shade : 'none'}
          strokeWidth={center ? cell * 0.08 : 0}
        />,
      );
    }
  }
  return (
    <Svg width={size} height={size} accessible={false}>
      {cells}
      {kind === 'durbi'
        ? ([[0, -1], [1, 0], [0, 1], [-1, 0]] as const).map(([dx, dy], index) => (
            <Line key={index} x1={2.5 * cell} y1={2.5 * cell} x2={(2.5 + dx * 2.3) * cell} y2={(2.5 + dy * 2.3) * cell} stroke={kindColors.durbi.ink} strokeWidth={cell * 0.07} strokeDasharray={`${cell * 0.14} ${cell * 0.14}`} opacity={0.6} />
          ))
        : null}
      <Circle cx={2.5 * cell} cy={2.5 * cell} r={cell * 0.14} fill={kindColors[kind].ink} />
    </Svg>
  );
}
