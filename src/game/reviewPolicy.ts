/**
 * Mağaza puanlama isteğinin kuralı (saf hesap).
 *
 * İşletim sisteminin kendi penceresi yalnızca oyuncunun keyfi yerindeyken
 * istenir: 15. seviye (ya da sonrası) 3 yıldızla bitince ya da 3 günlük seri
 * tamamlanınca. En fazla 60 günde bir, toplamda en çok 3 kez. Asla
 * başarısızlıktan ya da reklamdan hemen sonra (çağıran taraf bunu garanti eder:
 * istek yalnızca seviye sonu kartında, reklamdan önce yapılır).
 */
export const REVIEW_RULE = {
  firstLevel: 15,
  streakDays: 3,
  minGapMs: 60 * 24 * 60 * 60 * 1000,
  maxAsks: 3,
} as const;

export interface ReviewContext {
  trigger: { type: 'level'; levelNumber: number; stars: number } | { type: 'streak'; days: number };
  /** Şimdiye kadar yapılan istek sayısı. */
  asked: number;
  /** Son isteğin zamanı (ms); hiç yoksa 0. */
  lastAskedAt: number;
  now: number;
}

export function shouldAskForReview({ trigger, asked, lastAskedAt, now }: ReviewContext): boolean {
  if (asked >= REVIEW_RULE.maxAsks) return false;
  if (asked > 0 && now - lastAskedAt < REVIEW_RULE.minGapMs) return false;
  if (trigger.type === 'level') return trigger.stars === 3 && trigger.levelNumber >= REVIEW_RULE.firstLevel;
  return trigger.days >= REVIEW_RULE.streakDays;
}
