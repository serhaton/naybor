import { HELP } from '@/engine';
import { emptyPool, freePerDay, grantHelp, helpLeft, parsePool, spendHelp } from '@/game/helpRights';
import { REMINDER_DAYS, REMINDER_HOUR, planReminders } from '@/game/reminderPlan';
import type { DailyResult } from '@/game/save';
import { dailyKey } from '@/services/clock';

const DAY = '2026-12-13';
const NEXT = '2026-12-14';

describe('günlük yardım hakları', () => {
  const hint = freePerDay('hint', false);
  const undo = freePerDay('undo', false);

  it('ipucu günde 1 (Reklamları kaldır ile 3), geri alma günde 3', () => {
    expect(hint).toBe(HELP.freeHintsPerDay);
    expect(hint).toBe(1);
    expect(freePerDay('hint', true)).toBe(3);
    expect(undo).toBe(3);
    expect(freePerDay('undo', true)).toBe(3);
  });

  it('türler birbirinden bağımsızdır', () => {
    let pool = emptyPool();
    for (let i = 0; i < 3; i++) pool = spendHelp(pool, 'undo', DAY);
    expect(helpLeft(pool, 'undo', DAY, undo)).toBe(0);
    expect(helpLeft(pool, 'hint', DAY, hint)).toBe(1);
  });

  it('reklam yalnızca kendi türüne 3 hak ekler', () => {
    let pool = spendHelp(emptyPool(), 'hint', DAY);
    expect(helpLeft(pool, 'hint', DAY, hint)).toBe(0);
    pool = grantHelp(pool, 'hint', DAY);
    expect(helpLeft(pool, 'hint', DAY, hint)).toBe(HELP.perAd);
    expect(helpLeft(pool, 'undo', DAY, undo)).toBe(3);
  });

  it('ertesi gün sayaçlar ve reklam hakları sıfırlanır', () => {
    let pool = grantHelp(emptyPool(), 'undo', DAY);
    for (let i = 0; i < 6; i++) pool = spendHelp(pool, 'undo', DAY);
    expect(helpLeft(pool, 'undo', DAY, undo)).toBe(0);
    expect(helpLeft(pool, 'undo', NEXT, undo)).toBe(3);
    expect(spendHelp(pool, 'undo', NEXT)).toEqual({ day: NEXT, used: { hint: 0, undo: 1 }, bonus: { hint: 0, undo: 0 } });
  });

  it('bozuk kayıttan boş havuz çıkar', () => {
    expect(parsePool(null)).toEqual(emptyPool());
    expect(parsePool({ day: DAY, used: { hint: -2, undo: 'x' }, bonus: { hint: 3 } })).toEqual({ day: DAY, used: { hint: 0, undo: 0 }, bonus: { hint: 3, undo: 0 } });
  });
});

const solved: DailyResult = { stars: 3, score: 100, trail: 'g', tries: 1 };

function shift(date: Date, days: number, hour: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, hour, 0, 0, 0);
}

describe('hatırlatma planı', () => {
  const morning = new Date(2026, 11, 13, 9, 0, 0);

  it('hiç oynanmamışsa her akşam 19:00 için hatırlatma kurar', () => {
    const plan = planReminders({}, morning);
    expect(plan).toHaveLength(REMINDER_DAYS);
    for (const [index, reminder] of plan.entries()) {
      expect(reminder.at).toEqual(shift(morning, index, REMINDER_HOUR));
    }
    expect(plan[0]?.kind).toBe('puzzle');
    expect(plan[REMINDER_DAYS - 1]?.kind).toBe('comeback');
  });

  it('saat 19:00 geçtiyse bugünü atlar', () => {
    const evening = new Date(2026, 11, 13, 20, 0, 0);
    const plan = planReminders({}, evening);
    expect(plan[0]?.at).toEqual(shift(evening, 1, REMINDER_HOUR));
  });

  it('o anın bulmacası çözüldüyse hatırlatmaz, yarın seriyi hatırlatır', () => {
    const todayAt = shift(morning, 0, REMINDER_HOUR);
    const yesterdayAt = shift(morning, -1, REMINDER_HOUR);
    const daily = { [dailyKey(todayAt)]: solved, [dailyKey(yesterdayAt)]: solved };
    const plan = planReminders(daily, morning);
    expect(plan.some((r) => dailyKey(r.at) === dailyKey(todayAt))).toBe(false);
    expect(plan[0]).toEqual({ at: shift(morning, 1, REMINDER_HOUR), kind: 'streak', streak: 2 });
    // Sonraki günler henüz çözülmedi: seri sayısı yazılmaz.
    expect(plan[1]?.kind).not.toBe('streak');
  });
});
