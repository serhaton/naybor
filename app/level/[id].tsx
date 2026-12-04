/** Kampanya seviyesi. */
import { Redirect, useLocalSearchParams } from 'expo-router';

import { getLevel } from '@/data/levels';
import { highestUnlocked } from '@/game/save';
import { GameScreen } from '@/screens/GameScreen';
import { progress } from '@/store/progress';

export default function LevelRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const levelId = Number(id);
  const level = Number.isInteger(levelId) ? getLevel(levelId) : undefined;
  // Bilinmeyen ya da henüz açılmamış seviye (ör. elle yazılmış bağlantı): haritaya.
  if (!level || levelId > highestUnlocked(progress.get())) return <Redirect href="/map" />;
  return <GameScreen key={levelId} mode="campaign" level={level} levelId={levelId} />;
}
