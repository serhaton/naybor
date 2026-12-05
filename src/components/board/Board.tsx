/**
 * Oyun tahtası: kareler, karakterler, dokunma ve basılı tutma.
 *
 * - Dokun: karakter hazırsa çıkar (kararı üst bileşen verir).
 * - Basılı tut (250 ms): karakterin saydıkları kırmızı çerçeve ve çizgilerle
 *   gösterilir, diğerleri solar; parmak kalkınca kapanır.
 *
 * Tahta durumu dışarıdan gelir (`present` maskesi): intro ve ekran görüntüsü
 * sahneleri aynı bileşeni kullanır.
 */
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Keyframe, ZoomIn, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { Naybor } from '@/components/character/Naybor';
import { countOf, offsetsOf, seenTiles, type Compiled, type Tile } from '@/engine';
import { useTranslation, type TranslationKey } from '@/i18n';
import type { Assist } from '@/store/settings';
import { radius, s, useTheme } from '@/theme';

const LONG_PRESS_MS = 250;

/** Çıkış: küçük bir zıplama, sonra yukarı süzülüp kaybolma. */
const HopOut = new Keyframe({
  0: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
  35: { opacity: 1, transform: [{ translateY: -14 }, { scale: 1.14 }] },
  100: { opacity: 0, transform: [{ translateY: -64 }, { scale: 0.4 }] },
}).duration(320);

export interface BoardProps {
  compiled: Compiled;
  present: number;
  /** Tahtanın sığacağı alan. */
  width: number;
  height: number;
  /** Yardım kademesi: kolay = hazır çerçevesi; usta = nokta ve yüz ifadesi yok. */
  assist?: Assist;
  /** Parlayan ipucu karakteri (bit) ya da -1. */
  hintBit?: number;
  /** İncelenen karakter (tiles dizini) ya da null. */
  inspected?: number | null;
  onTap?: (tileIndex: number) => void;
  onInspect?: (tileIndex: number | null) => void;
  /** Sallanacak karakter: `serial` değişince bir kez sallanır. */
  shake?: { tile: number; serial: number } | null;
  /** Öğretici parmağı. */
  pointer?: { tile: number; hold?: boolean } | null;
  disabled?: boolean;
  /** Değişince karakterler yeniden sırayla belirir (baştan başlatma). */
  appearKey?: number;
}

export function cellSizeFor(c: Compiled, width: number, height: number): number {
  return Math.floor(Math.max(24, Math.min(width / c.w, height / c.h, s(104))));
}

export function Board(props: BoardProps) {
  // Baştan başlatınca bütün tahta yeniden kurulur: karakterler sırayla belirir.
  return <BoardBody key={props.appearKey ?? 0} {...props} />;
}

function BoardBody({ compiled: c, present, width, height, assist = 'normal', hintBit = -1, inspected = null, onTap, onInspect, shake = null, pointer = null, disabled = false }: BoardProps) {
  const { colors } = useTheme();
  const cell = cellSizeFor(c, width, height);
  const tiles = c.level.tiles;
  // İlk yarım saniye "taze": karakterler köşeden köşeye sırayla gelir; sonradan (geri alma) gecikmesiz.
  const [fresh, setFresh] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setFresh(false), 500);
    return () => clearTimeout(timer);
  }, []);

  const seen = useMemo(() => (inspected === null ? null : new Set(seenTiles(c, inspected, present))), [c, inspected, present]);

  return (
    <View style={{ width: cell * c.w, height: cell * c.h }}>
      {tiles.map((tile, index) => (
        <View
          key={`slot-${index}`}
          pointerEvents="none"
          style={[styles.slot, { left: tile.x * cell + cell * 0.05, top: tile.y * cell + cell * 0.05, width: cell * 0.9, height: cell * 0.9, backgroundColor: colors.slot, borderRadius: Math.min(radius.md, cell * 0.24) }]}
        />
      ))}
      {tiles.map((tile, index) => {
        const bit = c.bitOf[index] as number;
        if (bit >= 0 && !(present & (1 << bit))) return null;
        const count = bit < 0 ? 0 : countOf(c, bit, present);
        return (
          <TileView
            key={`tile-${index}`}
            index={index}
            tile={tile}
            cell={cell}
            count={count}
            assist={assist}
            hint={bit >= 0 && bit === hintBit}
            dim={seen !== null && index !== inspected && !seen.has(index)}
            marked={seen !== null && seen.has(index)}
            lifted={index === inspected}
            shakeSerial={shake && shake.tile === index ? shake.serial : 0}
            delay={fresh ? (tile.x + tile.y) * 28 : 0}
            disabled={disabled}
            onTap={onTap}
            onInspect={onInspect}
          />
        );
      })}
      {inspected !== null && seen ? <InspectLines c={c} tileIndex={inspected} seen={seen} cell={cell} /> : null}
      {pointer ? <Pointer x={(tiles[pointer.tile] as Tile).x * cell} y={(tiles[pointer.tile] as Tile).y * cell} cell={cell} hold={pointer.hold === true} /> : null}
    </View>
  );
}

interface TileViewProps {
  index: number;
  tile: Tile;
  cell: number;
  count: number;
  assist: Assist;
  hint: boolean;
  dim: boolean;
  marked: boolean;
  lifted: boolean;
  shakeSerial: number;
  delay: number;
  disabled: boolean;
  onTap?: (tileIndex: number) => void;
  onInspect?: (tileIndex: number | null) => void;
}

const TileView = memo(function TileView({ index, tile, cell, count, assist, hint, dim, marked, lifted, shakeSerial, delay, disabled, onTap, onInspect }: TileViewProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const isRock = tile.kind === 'kaya';
  const mood = isRock ? 'ready' : count === tile.want ? 'ready' : count > tile.want ? 'crowded' : 'locked';
  const scale = useSharedValue(1);
  const shift = useSharedValue(0);
  const tilt = useSharedValue(0);
  const glow = useSharedValue(0);
  const inspecting = useRef(false);
  const previousMood = useRef(mood);

  useEffect(() => {
    if (previousMood.current === mood) return;
    previousMood.current = mood;
    if (mood === 'ready') {
      // Sayı tuttu: sevinçle zıplar (Usta kipinde belli etmez).
      if (assist !== 'master') scale.set(withSequence(withTiming(1.14, { duration: 110 }), withSpring(1, { damping: 9, stiffness: 260 })));
    } else if (mood === 'locked') {
      // Küstü: iki yana sallanıp çöker.
      tilt.set(withSequence(withTiming(-7, { duration: 80 }), withTiming(7, { duration: 110 }), withTiming(-4, { duration: 100 }), withTiming(0, { duration: 90 })));
      scale.set(withDelay(260, withSpring(0.92, { damping: 14, stiffness: 200 })));
    } else {
      scale.set(withSpring(1));
    }
  }, [mood, scale, tilt, assist]);

  useEffect(() => {
    if (shakeSerial === 0) return;
    shift.set(withSequence(withTiming(-6, { duration: 45 }), withTiming(6, { duration: 70 }), withTiming(-4, { duration: 60 }), withTiming(3, { duration: 50 }), withTiming(0, { duration: 40 })));
  }, [shakeSerial, shift]);

  useEffect(() => {
    glow.set(hint ? withRepeat(withSequence(withTiming(1, { duration: 520 }), withTiming(0.25, { duration: 520 })), -1, true) : withTiming(0, { duration: 120 }));
  }, [hint, glow]);

  useEffect(() => {
    if (lifted) scale.set(withSpring(1.1, { damping: 12, stiffness: 260 }));
    else scale.set(withSpring(mood === 'locked' ? 0.92 : 1, { damping: 12, stiffness: 260 }));
    // Yalnızca inceleme başlayıp bittiğinde çalışır; ruh hali değişimi yukarıda işlenir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lifted]);

  const body = useAnimatedStyle(() => ({ transform: [{ translateX: shift.get() }, { rotate: `${tilt.get()}deg` }, { scale: scale.get() }] }));
  const halo = useAnimatedStyle(() => ({ opacity: glow.get(), transform: [{ scale: 0.96 + glow.get() * 0.1 }] }));

  const label = isRock
    ? t('game.a11y.rock')
    : t('game.a11y.tile', { name: t(`kind.${tile.kind}` as TranslationKey), want: tile.want, count, mood: t(`game.a11y.${mood}` as TranslationKey) });

  return (
    <Animated.View
      entering={ZoomIn.delay(delay).springify().damping(13).stiffness(240)}
      exiting={HopOut}
      style={[styles.tile, { left: tile.x * cell, top: tile.y * cell, width: cell, height: cell, zIndex: lifted ? 3 : marked ? 2 : 1 }]}
    >
      {/* Soluklaştırma iç katmanda: dış katmanın opaklığını giriş/çıkış animasyonu yönetir. */}
      <View style={[styles.inner, { opacity: dim ? 0.3 : 1 }]}>
      <Animated.View pointerEvents="none" style={[styles.halo, { borderRadius: cell * 0.3, borderColor: colors.star, borderWidth: Math.max(3, cell * 0.07), backgroundColor: `${colors.star}55` }, halo]} />
      {marked ? <View pointerEvents="none" style={[styles.halo, { borderRadius: cell * 0.28, borderColor: colors.accent, borderWidth: Math.max(3, cell * 0.055) }]} /> : null}
      <Pressable
        disabled={disabled}
        delayLongPress={LONG_PRESS_MS}
        onPress={() => onTap?.(index)}
        onLongPress={() => {
          if (isRock && !onInspect) return;
          inspecting.current = true;
          onInspect?.(index);
        }}
        onPressOut={() => {
          if (!inspecting.current) return;
          inspecting.current = false;
          onInspect?.(null);
        }}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={isRock ? undefined : t(`kind.${tile.kind}.rule` as TranslationKey)}
        style={styles.press}
      >
        <Animated.View style={body}>
          <Naybor kind={tile.kind} size={cell * 0.96} want={tile.want} count={count} mood={assist === 'master' && mood !== 'locked' ? 'calm' : mood} outline={assist === 'easy'} hidePips={assist === 'master' && mood !== 'locked'} />
        </Animated.View>
      </Pressable>
      </View>
    </Animated.View>
  );
});

/** Basılı tutunca: incelenen karakterden saydıklarına kırmızı çizgiler; baktığı boş kareler soluk halka. */
function InspectLines({ c, tileIndex, seen, cell }: { c: Compiled; tileIndex: number; seen: Set<number>; cell: number }) {
  const { colors } = useTheme();
  const tiles = c.level.tiles;
  const from = tiles[tileIndex] as Tile;
  const cx = (from.x + 0.5) * cell;
  const cy = (from.y + 0.5) * cell;
  const stroke = Math.max(3, cell * 0.06);
  const looked: { x: number; y: number }[] = [];

  if (from.kind === 'durbi') {
    // Dürbi: gördüğü ilk komşuya kadar ışın; kimseyi görmüyorsa tahtanın kenarına kadar soluk ışın.
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) {
      let x = from.x + dx;
      let y = from.y + dy;
      let hit = false;
      while (x >= 0 && y >= 0 && x < c.w && y < c.h) {
        const other = c.grid[y * c.w + x] as number;
        if (other !== -1 && seen.has(other)) {
          hit = true;
          break;
        }
        x += dx;
        y += dy;
      }
      if (!hit) looked.push({ x: x - dx, y: y - dy });
    }
  } else {
    for (const [dx, dy] of offsetsOf(from.kind)) {
      const x = from.x + dx;
      const y = from.y + dy;
      if (x < 0 || y < 0 || x >= c.w || y >= c.h) continue;
      const other = c.grid[y * c.w + x] as number;
      if (other === -1 || !seen.has(other)) looked.push({ x, y });
    }
  }

  return (
    <Svg pointerEvents="none" width={cell * c.w} height={cell * c.h} style={[StyleSheet.absoluteFill, { zIndex: 4 }]}>
      {looked.map((p, index) =>
        from.kind === 'durbi' ? (
          (p.x !== from.x || p.y !== from.y) && (
            <Line key={`l${index}`} x1={cx} y1={cy} x2={(p.x + 0.5) * cell} y2={(p.y + 0.5) * cell} stroke={colors.accent} strokeWidth={stroke * 0.6} strokeDasharray={`${stroke} ${stroke * 1.4}`} strokeLinecap="round" opacity={0.45} />
          )
        ) : (
          <Circle key={`l${index}`} cx={(p.x + 0.5) * cell} cy={(p.y + 0.5) * cell} r={cell * 0.1} stroke={colors.accent} strokeWidth={stroke * 0.5} fill="none" opacity={0.5} />
        ),
      )}
      {[...seen].map((other) => {
        const to = tiles[other] as Tile;
        const tx = (to.x + 0.5) * cell;
        const ty = (to.y + 0.5) * cell;
        return (
          <Line key={`s${other}`} x1={cx} y1={cy} x2={tx} y2={ty} stroke={colors.accent} strokeWidth={stroke} strokeLinecap="round" opacity={0.9} />
        );
      })}
      {[...seen].map((other) => {
        const to = tiles[other] as Tile;
        return <Circle key={`d${other}`} cx={(to.x + 0.5) * cell} cy={(to.y + 0.5) * cell} r={stroke * 1.25} fill={colors.accent} stroke="#FFFFFF" strokeWidth={stroke * 0.35} />;
      })}
    </Svg>
  );
}

/** Öğretici parmağı: gösterilen karakterin üstünde dokunma (ya da basılı tutma) hareketi yapar. */
function Pointer({ x, y, cell, hold }: { x: number; y: number; cell: number; hold: boolean }) {
  const { colors } = useTheme();
  const press = useSharedValue(0);
  useEffect(() => {
    press.set(0);
    press.set(hold
      ? withRepeat(withSequence(withTiming(1, { duration: 320 }), withDelay(900, withTiming(0, { duration: 260 })), withDelay(300, withTiming(0, { duration: 1 }))), -1)
      : withRepeat(withSequence(withTiming(1, { duration: 300 }), withTiming(0, { duration: 300 }), withDelay(450, withTiming(0, { duration: 1 }))), -1));
  }, [hold, press, x, y]);
  const hand = useAnimatedStyle(() => ({ transform: [{ translateY: -press.get() * cell * 0.1 }, { scale: 1 - press.get() * 0.1 }] }));
  const ring = useAnimatedStyle(() => ({ opacity: press.get() * 0.8, transform: [{ scale: 0.6 + press.get() * 0.5 }] }));
  const size = cell * 0.62;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x, top: y, width: cell, height: cell, zIndex: 6 }}>
      <Animated.View style={[{ position: 'absolute', left: cell * 0.2, top: cell * 0.2, width: cell * 0.6, height: cell * 0.6, borderRadius: cell * 0.3, borderWidth: Math.max(3, cell * 0.05), borderColor: colors.primary }, ring]} />
      <Animated.View style={[{ position: 'absolute', left: cell * 0.42, top: cell * 0.5 }, hand]}>
        <Svg width={size} height={size} viewBox="0 0 48 48">
          <Path
            d="M19 5a4 4 0 014 4v13l10.500 2.200a5 5 0 014 4.900V36a9 9 0 01-9 9h-6.500a9 9 0 01-7.300-3.700L7.500 31.500a3.400 3.400 0 015.300-4.200L15 29.500V9a4 4 0 014-4z"
            fill="#FFFFFF"
            stroke={colors.ink}
            strokeWidth={3}
            strokeLinejoin="round"
          />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { position: 'absolute' },
  tile: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  inner: { flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  press: { flex: 1, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', left: '3%', top: '3%', width: '94%', height: '94%' },
});
