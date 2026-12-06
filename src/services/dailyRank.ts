/**
 * Günün Bulmacası sıralaması: bugünkü bitiş süresini oyuncunun zorluk
 * kademesindeki günlük tabloya gönderir ve o günkü sırasını okur (ana ekrandaki
 * rozet). Giriş yapılmadıysa süre cihazda bekler; giriş yapılınca gönderilir.
 * Oyun servisi yoksa hiçbir şey yapmaz: rozet görünmez, oyun aynen çalışır.
 */
import { Platform } from 'react-native';
import { create } from 'zustand';

import { dailyTimeBoards } from '@/game/achievements';
import { loadDailyTime, saveDailyTime } from '@/game/dailyLocal';
import type { Assist } from '@/store/settings';

import { dailyKey } from './clock';
import { gameCenter, useGameCenter } from './gameCenter';

export interface DailyRankState {
  dateKey: string;
  assist: Assist | null;
  /** Bugünkü süre (ms); bulmaca bugün bitirilmediyse null. */
  ms: number | null;
  /** Bugünkü sıra; bilinmiyorsa null. */
  rank: number | null;
  total: number;
}

export const useDailyRank = create<DailyRankState>(() => ({ dateKey: '', assist: null, ms: null, rank: null, total: 0 }));

/** Gönderilen skorun tabloda görünmesi birkaç saniye sürebilir: kısa aralıklarla yeniden bakılır. */
const RETRY_MS = [1500, 4000, 9000];
let running = false;
let started = false;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function syncDailyRank(): Promise<void> {
  if (running) return;
  running = true;
  try {
    const dateKey = dailyKey();
    const time = loadDailyTime(dateKey);
    if (!time) {
      if (useDailyRank.getState().dateKey !== dateKey) useDailyRank.setState({ dateKey, assist: null, ms: null, rank: null, total: 0 });
      return;
    }
    const known = useDailyRank.getState();
    useDailyRank.setState({ dateKey, assist: time.assist, ms: time.ms, rank: known.dateKey === dateKey ? known.rank : null, total: known.dateKey === dateKey ? known.total : 0 });
    if (!useGameCenter.getState().signedIn) return;
    const board = dailyTimeBoards[time.assist];
    let justSent = false;
    if (!time.sent) {
      // Game Center salise, Play Games (süre biçimi) milisaniye bekler; en az 1
      // (0 skor bazı tablolarda "yok" sayılır).
      const score = Platform.OS === 'android' ? Math.round(time.ms) : Math.round(time.ms / 10);
      if (!(await gameCenter.submitScore(board, Math.max(1, score)))) return;
      saveDailyTime({ ...time, sent: true });
      justSent = true;
    }
    for (const delay of justSent ? RETRY_MS : [0]) {
      if (delay > 0) await wait(delay);
      const entry = await gameCenter.loadRank(board);
      if (entry) {
        useDailyRank.setState({ rank: entry.rank, total: entry.total });
        return;
      }
    }
  } finally {
    running = false;
  }
}

/** Uygulama açılışında bir kez: giriş yapılınca bekleyen süre gönderilir. */
export function startDailyRank(): void {
  if (started) return;
  started = true;
  useGameCenter.subscribe((now, before) => {
    if (now.signedIn && !before.signedIn) void syncDailyRank();
  });
  void syncDailyRank();
}
