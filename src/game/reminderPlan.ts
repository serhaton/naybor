/**
 * Günün Bulmacası hatırlatmalarının planı (saf hesap; bildirimi services/reminders.ts kurar).
 *
 * Kural: her akşam yerel saatle REMINDER_HOUR'da, o anki günün bulmacası
 * çözülmediyse bir hatırlatma. Bulmacanın günü cihaz saatinden bağımsız döner
 * (services/clock.ts → dailyKey); bu yüzden "çözüldü mü" sorusu hatırlatmanın
 * çalacağı anın bulmacasına sorulur.
 *
 * Plan; açılışta, uygulama öne her geldiğinde, bulmaca çözüldüğünde ve ayar ya
 * da dil değişince baştan kurulur. Yalnızca birkaç gün ilerisi kurulur: oyuncu
 * uzun süre hiç açmazsa hatırlatmalar susar.
 *
 *   streak   — seri sürüyor: "N günlük serini bozma".
 *   puzzle   — bugün/yarın, seri yok: "günün bulmacası hazır".
 *   comeback — birkaç gündür açılmadı: "Naybor'lar seni bekliyor".
 *
 * Seri sayısı yalnızca doğru olacağı bilinen günlere yazılır: kayıtta olmayan
 * (henüz yaşanmamış) günler çözülmemiş sayılır, böylece yanlış sayı gitmez.
 */
import { dailyKey } from '@/services/clock';

import { dailyStreak } from './daily';
import type { DailyResult } from './save';

/** Hatırlatma saati (yerel). */
export const REMINDER_HOUR = 19;
/** Bugün dahil kaç gün ilerisi planlanır. */
export const REMINDER_DAYS = 7;

export interface PlannedReminder {
  at: Date;
  kind: 'streak' | 'puzzle' | 'comeback';
  /** `streak` türünde hatırlatılacak seri. */
  streak: number;
}

export function planReminders(daily: Record<string, DailyResult>, now: Date): PlannedReminder[] {
  const plan: PlannedReminder[] = [];
  const planned = new Set<string>();
  for (let day = 0; day < REMINDER_DAYS; day++) {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, REMINDER_HOUR, 0, 0, 0);
    if (at.getTime() <= now.getTime()) continue;
    const key = dailyKey(at);
    // O anın bulmacası çözüldüyse ya da aynı bulmaca için zaten hatırlatma varsa atla.
    if (daily[key] || planned.has(key)) continue;
    planned.add(key);
    const streak = dailyStreak(daily, key);
    if (streak > 0) plan.push({ at, kind: 'streak', streak });
    else if (day <= 1) plan.push({ at, kind: 'puzzle', streak: 0 });
    else plan.push({ at, kind: 'comeback', streak: 0 });
  }
  return plan;
}
