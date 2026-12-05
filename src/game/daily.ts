/** Günün Bulmacası: seri hesabı ve paylaşım metni (saf fonksiyonlar). */
import type { DailyResult } from './save';

function shiftKey(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

/**
 * Güncel seri: bugün çözüldüyse bugünden, çözülmediyse dünden geriye doğru art
 * arda çözülen gün sayısı. (Bugün henüz çözülmemiş olması seriyi bozmaz.)
 */
export function dailyStreak(daily: Record<string, DailyResult>, todayKey: string): number {
  let cursor = daily[todayKey] ? todayKey : shiftKey(todayKey, -1);
  let streak = 0;
  while (daily[cursor]) {
    streak++;
    cursor = shiftKey(cursor, -1);
  }
  return streak;
}

/** Bulmacanın sıra numarası: 1 Aralık 2026 = 1 (yayından önce de pozitif kalsın). */
export function dailyNumber(dateKey: string): number {
  const [year, month, day] = dateKey.split('-').map(Number) as [number, number, number];
  const days = Math.round((Date.UTC(year, month - 1, day) - Date.UTC(2026, 11, 1)) / 86_400_000);
  return Math.max(1, days + 1);
}

/** 47 000 ms → "47 sn"; 83 000 ms → "1 dk 23 sn". */
export function shareDuration(ms: number, labels: { minutes: string; seconds: string }): string {
  const total = Math.max(1, Math.round(ms / 1000));
  const seconds = `${total % 60} ${labels.seconds}`;
  return total < 60 ? seconds : `${Math.floor(total / 60)} ${labels.minutes} ${seconds}`;
}

/**
 * Paylaşım özeti (emoji, Wordle tarzı). Çözümü ele vermez: yalnızca hamlelerin
 * nasıl gittiğini gösterir.
 *
 *   Naybor #42 ⭐⭐⭐
 *   ⏱ 1 dk 23 sn · 🏆 1240 puan
 *   🟡🟡🟡🟡🟡
 *   🟡🟡↩️🟡💡🟡
 *   🔥 7
 */
export function shareText(options: {
  title: string;
  dateKey: string;
  result: DailyResult;
  /** Bitirme süresi (ms); bilinmiyorsa satırda yer almaz. */
  timeMs?: number | null;
  /** O günkü sıra (oyun servisi); bilinmiyorsa yer almaz. */
  rank?: number | null;
  labels: { points: string; minutes: string; seconds: string };
  streak: number;
  streakLabel: string;
  url: string;
}): string {
  const { title, dateKey, result, timeMs, rank, labels, streak, streakLabel, url } = options;
  const symbols: Record<string, string> = { g: '🟡', u: '↩️', h: '💡', r: '🛟' };
  const cells = [...result.trail].map((c) => symbols[c] ?? '🟡');
  const rows: string[] = [];
  for (let i = 0; i < cells.length; i += 6) rows.push(cells.slice(i, i + 6).join(''));
  const summary = [`🏆 ${result.score} ${labels.points}`];
  if (timeMs != null) summary.unshift(`⏱ ${shareDuration(timeMs, labels)}`);
  if (rank) summary.push(`🏅 #${rank}`);
  const lines = [`${title} #${dailyNumber(dateKey)} ${'⭐'.repeat(result.stars)}`, summary.join(' · '), ...rows];
  if (streak > 1) lines.push(`🔥 ${streak} ${streakLabel}`);
  lines.push(url);
  return lines.join('\n');
}
