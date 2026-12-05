/**
 * Başarımlar ve liderlik tabloları. Kimlikler Game Center'dakiyle aynıdır
 * (`nb_ach_…`, `nb_lb_…`); Android'de Play Games kimliklerine çevrilir
 * (services/playGames.config.ts). Koşullar saf fonksiyonlardır.
 */
import { WORLD_COUNT, type Kind } from '@/engine';

import { completedCount, totalHome, worldCompleted, worldStars, type SaveData } from './save';

export const leaderboards = {
  totalScore: 'nb_lb_total_score',
  totalStars: 'nb_lb_total_stars',
  dailyStreak: 'nb_lb_daily_streak',
} as const;

/**
 * Günün Bulmacası süre tabloları: zorluk kademesi başına bir tane. Her gün
 * sıfırlanır (Game Center'da yinelenen tablo); skor salise cinsinden süredir,
 * küçük olan öndedir.
 */
export const dailyTimeBoards = {
  easy: 'nb_lb_daily_time_easy',
  normal: 'nb_lb_daily_time_normal',
  master: 'nb_lb_daily_time_master',
} as const;

export interface AchievementContext {
  save: SaveData;
  /** Güncel günlük seri. */
  streak: number;
}

export interface Achievement {
  id: string;
  /** Çeviri anahtarının son parçası: `ach.<key>.name` / `ach.<key>.desc`. */
  key: string;
  /** Simge: bir karakter türü ya da genel rozet. */
  icon: Kind | 'star' | 'flame' | 'home' | 'bolt' | 'eye' | 'crown';
  /** Dünya başarımlarında dünya numarası (ad ve açıklama için). */
  world?: number;
  earned: (context: AchievementContext) => boolean;
}

const levelDone = (save: SaveData, id: number) => (save.stars[String(id)] ?? 0) > 0;
const worldIcons: Achievement['icon'][] = ['bobo', 'kiki', 'durbi', 'kaya', 'pofu', 'puf', 'zipzip', 'star', 'crown'];

export const achievements: readonly Achievement[] = [
  { id: 'nb_ach_first_neighbor', key: 'firstNeighbor', icon: 'bobo', earned: ({ save }) => levelDone(save, 1) },
  { id: 'nb_ach_local', key: 'local', icon: 'home', earned: ({ save }) => completedCount(save) >= 40 },
  ...Array.from({ length: WORLD_COUNT }, (_, index): Achievement => {
    const world = index + 1;
    return { id: `nb_ach_world_${world}`, key: 'world', world, icon: worldIcons[index] as Achievement['icon'], earned: ({ save }) => worldCompleted(save, world) >= 40 };
  }),
  { id: 'nb_ach_master', key: 'master', icon: 'crown', earned: ({ save }) => completedCount(save) >= 360 },
  { id: 'nb_ach_spotless', key: 'spotless', icon: 'star', earned: ({ save }) => save.counters.noUndoWins >= 1 },
  {
    id: 'nb_ach_sparkling',
    key: 'sparkling',
    icon: 'star',
    earned: ({ save }) => Array.from({ length: WORLD_COUNT }, (_, i) => worldStars(save, i + 1)).some((stars) => stars >= 120),
  },
  { id: 'nb_ach_combo_master', key: 'comboMaster', icon: 'bolt', earned: ({ save }) => save.counters.maxCombo >= 5 },
  { id: 'nb_ach_quick_hands', key: 'quickHands', icon: 'bolt', earned: ({ save }) => save.counters.fastestMs > 0 && save.counters.fastestMs < 15_000 },
  { id: 'nb_ach_stubborn', key: 'stubborn', icon: 'flame', earned: ({ save }) => save.counters.stubborn >= 1 },
  { id: 'nb_ach_curious', key: 'curious', icon: 'eye', earned: ({ save }) => save.counters.inspects >= 50 },
  { id: 'nb_ach_hard_first', key: 'hardFirst', icon: 'eye', earned: ({ save }) => save.hard.length >= 1 },
  { id: 'nb_ach_hard_25', key: 'hard25', icon: 'eye', earned: ({ save }) => save.hard.length >= 25 },
  { id: 'nb_ach_hard_100', key: 'hard100', icon: 'crown', earned: ({ save }) => save.hard.length >= 100 },
  { id: 'nb_ach_hard_flawless', key: 'hardFlawless', icon: 'star', earned: ({ save }) => save.counters.hardFlawless >= 1 },
  { id: 'nb_ach_meet_kiki', key: 'meetKiki', icon: 'kiki', earned: ({ save }) => save.met.includes('kiki') },
  { id: 'nb_ach_meet_durbi', key: 'meetDurbi', icon: 'durbi', earned: ({ save }) => save.met.includes('durbi') },
  { id: 'nb_ach_meet_pofu', key: 'meetPofu', icon: 'pofu', earned: ({ save }) => save.met.includes('pofu') },
  { id: 'nb_ach_meet_puf', key: 'meetPuf', icon: 'puf', earned: ({ save }) => save.met.includes('puf') },
  { id: 'nb_ach_meet_zipzip', key: 'meetZipzip', icon: 'zipzip', earned: ({ save }) => save.met.includes('zipzip') },
  { id: 'nb_ach_daily_7', key: 'daily7', icon: 'flame', earned: ({ save, streak }) => Math.max(streak, save.bestStreak) >= 7 },
  { id: 'nb_ach_daily_30', key: 'daily30', icon: 'flame', earned: ({ save, streak }) => Math.max(streak, save.bestStreak) >= 30 },
  { id: 'nb_ach_daily_100', key: 'daily100', icon: 'flame', earned: ({ save, streak }) => Math.max(streak, save.bestStreak) >= 100 },
  { id: 'nb_ach_home_100', key: 'home100', icon: 'home', earned: ({ save }) => totalHome(save) >= 100 },
  { id: 'nb_ach_home_500', key: 'home500', icon: 'home', earned: ({ save }) => totalHome(save) >= 500 },
  { id: 'nb_ach_home_2000', key: 'home2000', icon: 'home', earned: ({ save }) => totalHome(save) >= 2000 },
];

export function achievementById(id: string): Achievement | undefined {
  return achievements.find((a) => a.id === id);
}

/** Koşulu sağlanan başarımların kimlikleri. */
export function earnedAchievements(context: AchievementContext): string[] {
  return achievements.filter((a) => a.earned(context)).map((a) => a.id);
}
