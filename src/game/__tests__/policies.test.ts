import { shouldShowBanner, shouldShowInterstitial, shouldStartAds, type InterstitialContext } from '../adPolicy';
import { achievements, earnedAchievements } from '../achievements';
import { dailyKey, untilNextDaily } from '@/services/clock';

import { dailyNumber, dailyStreak, shareText } from '../daily';
import { REVIEW_RULE, shouldAskForReview } from '../reviewPolicy';
import { completedCount, emptySave, highestUnlocked, mergeSaves, parseSave, sanitizeSave, totalScore, totalStars } from '../save';

const base: InterstitialContext = {
  levelNumber: 12,
  levelsSinceLast: 3,
  msSinceLastFullscreen: Infinity,
  noAds: false,
  rewardedJustShown: false,
  nearCharacterIntro: false,
  reviewAsked: false,
};

describe('geçiş reklamı kuralı', () => {
  test('koşullar tutunca gösterilir', () => expect(shouldShowInterstitial(base)).toBe(true));
  test('10. seviyeden önce hiç gösterilmez', () => {
    expect(shouldShowInterstitial({ ...base, levelNumber: 9 })).toBe(false);
    expect(shouldShowInterstitial({ ...base, levelNumber: 10 })).toBe(true);
  });
  test('her 3 seviyede bir VE 120 saniye: iki koşul birlikte', () => {
    expect(shouldShowInterstitial({ ...base, levelsSinceLast: 2 })).toBe(false);
    expect(shouldShowInterstitial({ ...base, msSinceLastFullscreen: 119_999 })).toBe(false);
    expect(shouldShowInterstitial({ ...base, levelsSinceLast: 3, msSinceLastFullscreen: 120_000 })).toBe(true);
  });
  test('reklamsız oyuncuya, ödüllü reklamdan hemen sonra, tanışma yakınında ve puanlama isteğiyle asla', () => {
    expect(shouldShowInterstitial({ ...base, noAds: true })).toBe(false);
    expect(shouldShowInterstitial({ ...base, rewardedJustShown: true })).toBe(false);
    expect(shouldShowInterstitial({ ...base, nearCharacterIntro: true })).toBe(false);
    expect(shouldShowInterstitial({ ...base, reviewAsked: true })).toBe(false);
  });
});

describe('banner kuralı', () => {
  test('yalnızca oyun ekranı ve harita; öğretici seviyelerde yok', () => {
    expect(shouldShowBanner({ place: 'game', noAds: false, levelNumber: 6, adsStarted: true })).toBe(false);
    expect(shouldShowBanner({ place: 'game', noAds: false, levelNumber: 8, adsStarted: true })).toBe(false);
    expect(shouldShowBanner({ place: 'game', noAds: false, levelNumber: 9, adsStarted: true })).toBe(true);
    expect(shouldShowBanner({ place: 'map', noAds: false, adsStarted: true })).toBe(true);
    for (const place of ['intro', 'card', 'settings', 'shop', 'home', 'album'] as const) {
      expect(shouldShowBanner({ place, noAds: false, adsStarted: true })).toBe(false);
    }
  });
  test('reklamsız oyuncuya ve SDK başlamadan önce yok', () => {
    expect(shouldShowBanner({ place: 'map', noAds: true, adsStarted: true })).toBe(false);
    expect(shouldShowBanner({ place: 'map', noAds: false, adsStarted: false })).toBe(false);
  });
  test('reklam SDK\'sı öğretici bitmeden başlamaz', () => {
    expect(shouldStartAds(7)).toBe(false);
    expect(shouldStartAds(8)).toBe(true);
  });
});

describe('puanlama isteği', () => {
  const now = 1_800_000_000_000;
  test('15. seviye 3 yıldızla bitince', () => {
    expect(shouldAskForReview({ trigger: { type: 'level', levelNumber: 15, stars: 3 }, asked: 0, lastAskedAt: 0, now })).toBe(true);
    expect(shouldAskForReview({ trigger: { type: 'level', levelNumber: 15, stars: 2 }, asked: 0, lastAskedAt: 0, now })).toBe(false);
    expect(shouldAskForReview({ trigger: { type: 'level', levelNumber: 14, stars: 3 }, asked: 0, lastAskedAt: 0, now })).toBe(false);
  });
  test('3 günlük seri tamamlanınca', () => {
    expect(shouldAskForReview({ trigger: { type: 'streak', days: 3 }, asked: 0, lastAskedAt: 0, now })).toBe(true);
    expect(shouldAskForReview({ trigger: { type: 'streak', days: 2 }, asked: 0, lastAskedAt: 0, now })).toBe(false);
  });
  test('60 günde en çok bir, toplamda en çok 3 kez', () => {
    const trigger = { type: 'level', levelNumber: 40, stars: 3 } as const;
    expect(shouldAskForReview({ trigger, asked: 1, lastAskedAt: now - REVIEW_RULE.minGapMs + 1, now })).toBe(false);
    expect(shouldAskForReview({ trigger, asked: 1, lastAskedAt: now - REVIEW_RULE.minGapMs, now })).toBe(true);
    expect(shouldAskForReview({ trigger, asked: 3, lastAskedAt: 0, now })).toBe(false);
  });
});

describe('kayıt', () => {
  test('bozuk kayıt çökertmez, boş kayda döner', () => {
    expect(parseSave('{bozuk')).toEqual(emptySave());
    expect(parseSave(null)).toEqual(emptySave());
    expect(sanitizeSave(42)).toEqual(emptySave());
    expect(sanitizeSave({ stars: 'x', met: 7, daily: [], counters: null })).toEqual(emptySave());
  });
  test('geçersiz alanlar atılır, geçerliler kalır', () => {
    const save = sanitizeSave({
      stars: { 1: 3, 2: 9, 999: 3, abc: 2, 3: -1 },
      scores: { 1: 450, 5: 100 },
      met: ['kiki', 'ejderha', 'kiki'],
      home: { bobo: 12.7, kaya: 5 },
      daily: { '2027-01-02': { stars: 3, score: 200, trail: 'ggg', tries: 1 }, kötü: { stars: 3 } },
      counters: { maxCombo: 99, inspects: 4 },
    });
    expect(save.stars).toEqual({ '1': 3, '2': 3 });
    expect(save.scores).toEqual({ '1': 450 });
    expect(save.met).toEqual(['bobo', 'kiki']);
    expect(save.home).toEqual({ bobo: 12 });
    expect(Object.keys(save.daily)).toEqual(['2027-01-02']);
    expect(save.counters.maxCombo).toBe(5);
    expect(save.counters.inspects).toBe(4);
  });
  test('birleştirme: ilerleme asla geri gitmez ve sıradan bağımsızdır', () => {
    const a = sanitizeSave({ stars: { 1: 3, 2: 1 }, scores: { 1: 400, 2: 100 }, met: ['kiki'], home: { bobo: 10 }, achievements: ['x'], counters: { fastestMs: 20000, inspects: 3 } });
    const b = sanitizeSave({ stars: { 2: 2, 3: 3 }, scores: { 2: 250, 3: 300 }, met: ['durbi'], home: { bobo: 4, kiki: 2 }, achievements: ['y'], counters: { fastestMs: 12000, inspects: 9 } });
    const merged = mergeSaves(a, b);
    expect(merged).toEqual(mergeSaves(b, a));
    expect(merged.stars).toEqual({ '1': 3, '2': 2, '3': 3 });
    expect(merged.scores).toEqual({ '1': 400, '2': 250, '3': 300 });
    expect(merged.met.sort()).toEqual(['bobo', 'durbi', 'kiki']);
    expect(merged.home).toEqual({ bobo: 10, kiki: 2 });
    expect(merged.achievements.sort()).toEqual(['x', 'y']);
    expect(merged.counters.fastestMs).toBe(12000);
    expect(merged.counters.inspects).toBe(9);
    expect(completedCount(merged)).toBe(3);
    expect(highestUnlocked(merged)).toBe(4);
    expect(totalStars(merged)).toBe(8);
    expect(totalScore(merged)).toBe(950);
  });
});

describe('günlük seri ve paylaşım', () => {
  const result = { stars: 3, score: 300, trail: 'gggugghg', tries: 1 };
  test('seri art arda günleri sayar; bugün çözülmemişse dünden sayar', () => {
    const daily = { '2027-03-01': result, '2027-03-02': result, '2027-03-03': result };
    expect(dailyStreak(daily, '2027-03-03')).toBe(3);
    expect(dailyStreak(daily, '2027-03-04')).toBe(3);
    expect(dailyStreak(daily, '2027-03-05')).toBe(0);
    expect(dailyStreak({ '2027-02-28': result, '2027-03-01': result }, '2027-03-01')).toBe(2);
  });
  test('paylaşım metni çözümü ele vermez', () => {
    const text = shareText({ title: 'Naybor', dateKey: '2026-12-10', result, timeMs: 83_000, labels: { points: 'puan', minutes: 'dk', seconds: 'sn' }, streak: 7, streakLabel: 'gün', url: 'https://x' });
    expect(text.split('\n')[0]).toBe('Naybor #10 ⭐⭐⭐');
    expect(text.split('\n')[1]).toBe('⏱ 1 dk 23 sn · 🏆 300 puan');
    expect(text).toContain('🔥 7 gün');
    expect(text).toContain('↩️');
    expect(dailyNumber('2026-12-01')).toBe(1);
    expect(dailyNumber('2026-11-20')).toBe(1);
  });
});

describe('başarımlar', () => {
  test('en az 20 başarım, kimlikler tekil', () => {
    expect(achievements.length).toBeGreaterThanOrEqual(20);
    expect(new Set(achievements.map((a) => a.id)).size).toBe(achievements.length);
  });
  test('boş kayıtta hiçbiri kazanılmaz; koşullar sağlanınca kazanılır', () => {
    expect(earnedAchievements({ save: emptySave(), streak: 0 })).toEqual([]);
    const stars: Record<string, number> = {};
    for (let id = 1; id <= 40; id++) stars[String(id)] = 3;
    const save = sanitizeSave({ stars, met: ['kiki'], home: { bobo: 120 }, counters: { noUndoWins: 1, maxCombo: 5, fastestMs: 9000, stubborn: 1, inspects: 50 } });
    const earned = earnedAchievements({ save, streak: 7 });
    for (const id of ['nb_ach_first_neighbor', 'nb_ach_local', 'nb_ach_world_1', 'nb_ach_spotless', 'nb_ach_sparkling', 'nb_ach_combo_master', 'nb_ach_quick_hands', 'nb_ach_stubborn', 'nb_ach_curious', 'nb_ach_meet_kiki', 'nb_ach_daily_7', 'nb_ach_home_100']) {
      expect(earned).toContain(id);
    }
    expect(earned).not.toContain('nb_ach_world_2');
    expect(earned).not.toContain('nb_ach_master');
  });
});

describe('Günün Bulmacası günü', () => {
  test('her saat diliminde aynı anda, 21:00 UTC\'de döner', () => {
    expect(dailyKey(new Date('2026-12-05T20:59:59Z'))).toBe('2026-12-05');
    expect(dailyKey(new Date('2026-12-05T21:00:00Z'))).toBe('2026-12-06');
    expect(dailyKey(new Date('2026-12-31T22:00:00Z'))).toBe('2027-01-01');
    expect(untilNextDaily(new Date('2026-12-05T20:00:00Z'))).toBe(3_600_000);
    expect(untilNextDaily(new Date('2026-12-05T21:00:00Z'))).toBe(86_400_000);
  });
});
