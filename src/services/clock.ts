/**
 * Takvim yardımcıları. Günlük ödüller (çark, ücretsiz ipucu) oyuncunun yerel
 * gününe göre sayılır; Günün Bulmacası ise herkes için aynı anda değişir.
 */

/** Bugünün yerel tarihi: YYYY-AA-GG. */
export function todayKey(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Yerel gece yarısına (çark, ücretsiz ipucu) kalan süre, ms. */
export function untilTomorrow(now: Date = new Date()): number {
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return Math.max(0, midnight.getTime() - now.getTime());
}

/**
 * Günün Bulmacası'nın günü dünyanın her yerinde aynı anda döner: 21:00 UTC
 * (Türkiye'de gece yarısı). Günlük süre tabloları da tam o anda sıfırlanır;
 * böylece aynı tabloda yarışan herkes aynı bulmacayı çözmüş olur.
 */
const DAILY_OFFSET_MS = 3 * 3_600_000;
const DAY_MS = 86_400_000;

/** Günün Bulmacası'nın tarihi: YYYY-AA-GG (cihazın saat diliminden bağımsız). */
export function dailyKey(now: Date = new Date()): string {
  return new Date(now.getTime() + DAILY_OFFSET_MS).toISOString().slice(0, 10);
}

/** Yeni Günün Bulmacası'na kalan süre, ms. */
export function untilNextDaily(now: Date = new Date()): number {
  return DAY_MS - ((now.getTime() + DAILY_OFFSET_MS) % DAY_MS);
}
