/**
 * Başarım ve skor eşitleyici. İlerleme her değiştiğinde koşulu sağlanan
 * başarımları bulur: yenisini kayda yazar, ekranda kısa bir not gösterir
 * (useAchievementToast) ve oyun servisine (Game Center / Play Games) bildirir;
 * üç liderlik tablosuna güncel skoru gönderir. Giriş yapılmadıysa yalnızca
 * yerel kayıt tutulur; giriş yapılınca hepsi yeniden bildirilir.
 */
import { create } from 'zustand';

import { SCREENSHOT_MODE } from '@/config';
import { earnedAchievements, leaderboards } from '@/game/achievements';
import { dailyStreak } from '@/game/daily';
import { totalScore, totalStars } from '@/game/save';
import { progress, useProgress } from '@/store/progress';

import { track } from './analytics';
import { dailyKey } from './clock';
import { gameCenter, useGameCenter } from './gameCenter';

/** Ekranda gösterilmeyi bekleyen yeni başarımlar. */
export const useAchievementToast = create<{ queue: string[] }>(() => ({ queue: [] }));

export function dismissAchievementToast(): void {
  useAchievementToast.setState((s) => ({ queue: s.queue.slice(1) }));
}

let started = false;
let running = false;
let again = false;
/** Oyun servisine bu oturumda bildirilmiş başarımlar ve gönderilmiş skorlar. */
const reported = new Set<string>();
const sentScores: Record<string, number> = {};

async function check(): Promise<void> {
  // Aynı anda tek denetim: bu sırada gelen değişiklikler bir tur daha döndürür.
  if (running) {
    again = true;
    return;
  }
  running = true;
  try {
    do {
      again = false;
      const save = progress.get();
      const streak = dailyStreak(save.daily, dailyKey());
      const earned = earnedAchievements({ save, streak });
      const fresh = earned.filter((id) => !save.achievements.includes(id));
      if (fresh.length > 0) {
        progress.unlockAchievements(fresh);
        for (const id of fresh) track('unlock_achievement', { achievement_id: id });
        if (!SCREENSHOT_MODE) useAchievementToast.setState((s) => ({ queue: [...s.queue, ...fresh] }));
      }
      for (const id of earned) {
        if (!reported.has(id) && (await gameCenter.reportAchievement(id))) reported.add(id);
      }
      const scores: Record<string, number> = {
        [leaderboards.totalScore]: totalScore(save),
        [leaderboards.totalStars]: totalStars(save),
        [leaderboards.dailyStreak]: Math.max(streak, save.bestStreak),
      };
      for (const [board, score] of Object.entries(scores)) {
        if (score > 0 && sentScores[board] !== score && (await gameCenter.submitScore(board, score))) sentScores[board] = score;
      }
    } while (again);
  } finally {
    running = false;
  }
}

/** Uygulama açılışında bir kez çağrılır (kök yerleşimden). */
export function startAchievements(): void {
  if (started) return;
  started = true;
  const run = () => void check();
  useProgress.subscribe(run);
  useGameCenter.subscribe((now, before) => {
    if (now.signedIn !== before.signedIn) run();
  });
  run();
}
