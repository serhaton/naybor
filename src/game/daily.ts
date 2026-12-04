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

/**
 * Paylaşım özeti (emoji, Wordle tarzı). Çözümü ele vermez: yalnızca hamlelerin
 * nasıl gittiğini gösterir.
 *
 *   Naybor #42 ⭐⭐⭐
 *   🟡🟡🟡🟡🟡
 *   🟡🟡↩️🟡💡🟡
 *   🔥 7
 */
export function shareText(options: { title: string; dateKey: string; result: DailyResult; streak: number; streakLabel: string; url: string }): string {
  const { title, dateKey, result, streak, streakLabel, url } = options;
  const symbols: Record<string, string> = { g: '🟡', u: '↩️', h: '💡', r: '🛟' };
  const cells = [...result.trail].map((c) => symbols[c] ?? '🟡');
  const rows: string[] = [];
  for (let i = 0; i < cells.length; i += 6) rows.push(cells.slice(i, i + 6).join(''));
  const lines = [`${title} #${dailyNumber(dateKey)} ${'⭐'.repeat(result.stars)}`, ...rows];
  if (streak > 1) lines.push(`🔥 ${streak} ${streakLabel}`);
  lines.push(url);
  return lines.join('\n');
}
