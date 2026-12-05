/**
 * Ekran görüntüsü sahneleri (yalnızca EXPO_PUBLIC_SCREENSHOT_MODE=1 ile).
 * Derin bağlantıyla açılır: naybor://shot/<sahne>?lang=tr
 * Hazır bir örnek ilerleme yüklenir (diske yazılmaz), reklam ve izin pencereleri kapalıdır.
 */
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';

import { getLevel } from '@/data/levels';
import { KINDS, compile, dailyPuzzle, type Kind, type Level } from '@/engine';
import { FIRST_LEVEL_OF } from '@/engine/plan';
import { emptySave, type SaveData } from '@/game/save';
import { todayKey } from '@/services/clock';
import { AlbumScreen } from '@/screens/AlbumScreen';
import { DailyScreen } from '@/screens/DailyScreen';
import { GameScreen } from '@/screens/GameScreen';
import { HomeScreen } from '@/screens/HomeScreen';
import { MapScreen } from '@/screens/MapScreen';
import { progress } from '@/store/progress';
import { useSettings } from '@/store/settings';

function shiftDay(days: number): string {
  const now = new Date();
  return todayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days));
}

/** Örnek ilerleme: 172 seviye bitmiş, altı günlük seri, beş tür tanışılmış. */
function demoSave(): SaveData {
  const save = emptySave();
  for (let id = 1; id <= 172; id++) {
    const stars = id % 7 === 3 ? 2 : id % 11 === 5 ? 1 : 3;
    save.stars[String(id)] = stars;
    save.scores[String(id)] = 300 + stars * 100 + (id % 9) * 20;
  }
  save.met = KINDS.filter((kind) => kind !== 'puf' && kind !== 'zipzip');
  save.home = { bobo: 612, kiki: 498, durbi: 231, pofu: 44 };
  for (let back = 1; back <= 6; back++) save.daily[shiftDay(-back)] = { stars: back % 3 === 0 ? 2 : 3, score: 520, trail: 'gggggggggggg', tries: 1 };
  save.bestStreak = 9;
  save.counters = { inspects: 64, noUndoWins: 120, maxCombo: 5, fastestMs: 12_000, stubborn: 0, endlessWins: 7, hardFlawless: 0 };
  save.achievements = ['nb_ach_first_neighbor', 'nb_ach_local', 'nb_ach_world_1', 'nb_ach_world_2', 'nb_ach_world_3', 'nb_ach_world_4', 'nb_ach_spotless', 'nb_ach_combo_master', 'nb_ach_quick_hands', 'nb_ach_curious', 'nb_ach_meet_kiki', 'nb_ach_meet_durbi', 'nb_ach_meet_pofu', 'nb_ach_home_100', 'nb_ach_home_500'];
  save.updatedAt = 1;
  return save;
}

/** İncelenince en çok komşu gösteren karakter (sahne için). */
function busiestTile(level: Level, kinds: readonly Kind[]): number {
  const c = compile(level);
  let best = 0;
  let bestCount = -1;
  level.tiles.forEach((tile, index) => {
    if (!kinds.includes(tile.kind)) return;
    const bit = c.bitOf[index] as number;
    const count = bit < 0 ? 0 : (c.isDurbi[bit] ? 4 : 0) + tile.want;
    if (count > bestCount) {
      bestCount = count;
      best = index;
    }
  });
  return best;
}

export function ShotScreen() {
  const params = useLocalSearchParams<{ scene: string; lang?: string; level?: string }>();
  const [ready, setReady] = useState(false);
  const levelId = Number(params.level) || 173;

  useEffect(() => {
    useSettings.setState({ language: params.lang === 'tr' ? 'tr' : 'en', introSeen: true });
    progress.replaceForDemo(demoSave());
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, [params.lang]);

  const level = getLevel(levelId) as Level;
  const daily = useMemo(() => (params.scene === 'daily' ? (dailyPuzzle('2027-03-06')?.level ?? level) : undefined), [params.scene, level]);
  if (!ready) return null;

  switch (params.scene) {
    case 'inspect':
      return <GameScreen key={`i${levelId}`} mode="campaign" level={level} levelId={levelId} demo={{ moves: 2, inspect: busiestTile(level, ['durbi', 'pofu', 'kiki']) }} />;
    case 'complete':
      return <GameScreen key={`c${levelId}`} mode="campaign" level={level} levelId={levelId} demo={{ moves: level.solution.length, complete: true }} />;
    case 'meet':
      return <GameScreen key="meet" mode="campaign" level={getLevel(FIRST_LEVEL_OF.puf) as Level} levelId={FIRST_LEVEL_OF.puf} demo={{ meet: 'puf' }} />;
    case 'map':
      return <MapScreen />;
    case 'album':
      return <AlbumScreen />;
    case 'home':
      return <HomeScreen />;
    case 'daily':
      return <DailyScreen demoLevel={daily} />;
    default:
      return <GameScreen key={`b${levelId}`} mode="campaign" level={level} levelId={levelId} demo={{ moves: Number(params.level) ? 3 : 4 }} />;
  }
}

