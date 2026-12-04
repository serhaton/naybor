/** Seviye sonu konfetisi: bir kez yağar ve kaybolur. */
import { useEffect, useMemo } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';

const COLORS = ['#FFD15C', '#C9A2F7', '#8DBDF5', '#FFA9C6', '#6FDDAE', '#FF7A4D', '#FFFFFF'];

interface Piece {
  x: number;
  delay: number;
  drift: number;
  spin: number;
  size: number;
  color: string;
  round: boolean;
}

function PieceView({ piece, progress, height }: { piece: Piece; progress: SharedValue<number>; height: number }) {
  const style = useAnimatedStyle(() => {
    const t = Math.max(0, Math.min(1, progress.get() * 1.25 - piece.delay));
    return {
      opacity: t <= 0 ? 0 : t > 0.85 ? (1 - t) / 0.15 : 1,
      transform: [{ translateX: piece.x + piece.drift * t }, { translateY: -30 + t * (height + 60) }, { rotate: `${piece.spin * t}deg` }],
    };
  });
  return <Animated.View style={[{ position: 'absolute', width: piece.size, height: piece.round ? piece.size : piece.size * 0.55, borderRadius: piece.round ? piece.size / 2 : 2, backgroundColor: piece.color }, style]} />;
}

function makePieces(count: number, seed: number, width: number): Piece[] {
  let state = seed * 7919 + 13;
  const random = () => {
    state = (state * 1103515245 + 12345) & 0x7fffffff;
    return state / 0x7fffffff;
  };
  return Array.from({ length: count }, (_, index) => ({
    x: random() * width,
    delay: random() * 0.25,
    drift: (random() - 0.5) * 120,
    spin: (random() - 0.5) * 1440,
    size: 8 + random() * 8,
    color: COLORS[index % COLORS.length] as string,
    round: random() > 0.6,
  }));
}

export function Confetti({ count = 44, seed = 1 }: { count?: number; seed?: number }) {
  const { width, height } = useWindowDimensions();
  const progress = useSharedValue(0);
  const pieces = useMemo(() => makePieces(count, seed, width), [count, seed, width]);

  useEffect(() => {
    progress.set(0);
    progress.set(withDelay(80, withTiming(1, { duration: 2600, easing: Easing.out(Easing.quad) })));
  }, [progress, seed]);

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 60, elevation: 60 }]}>
      {pieces.map((piece, index) => (
        <PieceView key={index} piece={piece} progress={progress} height={height} />
      ))}
    </View>
  );
}
