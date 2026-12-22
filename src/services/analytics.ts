/**
 * Ölçüm (analytics): oyuncuların oyunda ne yaptığını anlamak için adsız olaylar.
 * Ekranlar ve servisler ölçüm kütüphanesini doğrudan çağırmaz; yalnızca buradaki
 * `track` kullanılır. Böylece olay adları tek yerde durur ve arkadaki sağlayıcı
 * (Firebase Analytics) değişse de oyun kodu değişmez.
 *
 * Sağlayıcı `setAnalyticsBackend` ile bağlanır (bkz. services/analytics.firebase.ts).
 * Bağlı değilse olaylar yok sayılır: testlerde ve sağlayıcısız derlemelerde
 * hiçbir şey olmaz. Ölçüm asla oyunu bozmamalı: hatalar yutulur.
 *
 * Kişisel veri gönderilmez: ad, e-posta, cihaz kimliği ya da serbest metin yok.
 *
 * Olay parametreleri GA'da kırılım olarak görünsün diye özel boyut/metrik olarak
 * tanımlıdır: yeni parametre eklenince scripts/analytics/ga_definitions.py de güncellenir.
 */

export type PlayMode = 'campaign' | 'daily' | 'endless';

/** Bir tahtayı tanımlayan ortak alanlar. */
interface Board {
  mode: PlayMode;
  /** Kampanyada seviye numarası; diğer modlarda 0. */
  level: number;
  /** Kampanyada dünya (1–9); diğer modlarda 0. */
  world: number;
  /** Sonsuz modda zorluk; diğer modlarda boş. */
  difficulty: string;
  /** Oyuncunun zorluk kademesi: easy / normal / master. */
  assist: string;
}

/** Olaylar ve taşıdıkları değerler. Adlar Firebase kurallarına uyar (küçük harf, alt çizgi, en çok 40 karakter). */
export interface AnalyticsEvents {
  /** Açılış öğreticisi bitti ya da atlandı. `step`: kaçıncı sahnede. */
  intro_end: { skipped: boolean; step: number };
  /** Tahta açıldı ya da baştan başlatıldı. `attempt`: 0 ilk deneme. */
  level_start: Board & { attempt: number; practice: boolean };
  /** Tahta temizlendi. */
  level_complete: Board & {
    stars: number;
    score: number;
    /** Yapılan bütün çıkarma hamleleri (geri alınanlar ve önceki denemeler dahil). */
    moves: number;
    /** Kusursuz çözümün hamle sayısı (tahtadaki karakter sayısı). */
    par: number;
    hints: number;
    undos: number;
    rescues: number;
    attempt: number;
    /** Tahtada geçen süre (bu deneme). */
    seconds: number;
    max_combo: number;
    practice: boolean;
    /** Günün Bulmacası serisi (diğer modlarda 0). */
    streak: number;
  };
  /** Oyuncu tahtayı bitirmeden çıktı. */
  level_quit: Board & { remaining: number; moves: number; attempt: number; seconds: number; practice: boolean };
  /** Çıkmaza girildi. `reason`: locked (biri hiç çıkamaz) / blocked (hazır kimse yok). */
  level_stuck: Board & { reason: string; remaining: number; moves: number };
  /**
   * Yardım verildi. `kind`: hint (ipucu kullanıldı) / hint_refill, undo_refill (reklamla +3 hak) / rescue.
   * `method`: free (günün hakkı), tutorial (öğretici ya da alıştırma turu), video (ödüllü reklam).
   */
  help_used: { kind: string; method: string; mode: PlayMode; level: number };
  /** Ücretsiz hak bitti, reklam teklifi açıldı. `kind`: hint / undo. */
  help_offer: { kind: string; mode: PlayMode; level: number };
  /** Ödüllü reklam sonucu. `placement`: hint / undo / rescue / double. `result`: earned / closed / unavailable / offline / cancelled. */
  ad_rewarded: { placement: string; result: string };
  /** Seviyeler arası geçiş reklamı gösterildi. */
  ad_interstitial: { level: number };
  /** Yeni bir karakterle tanışıldı (Albüm'e girdi). */
  character_meet: { character: string; level: number };
  /** Başarım açıldı (GA'nın önerilen olayı). */
  unlock_achievement: { achievement_id: string };
  /** Sonuç paylaşıldı (GA'nın önerilen olayı). */
  share: { content_type: string };
  shop_view: Record<string, never>;
  /** Gerçek parayla satın alma denemesi ve sonucu (ödeme bilgisi yok). */
  iap_result: { product: string; status: string };
  iap_restore: { result: string };
  /** Sistemin puanlama penceresi istendi. `trigger`: level / streak. */
  review_prompt: { trigger: string };
  /** Günlük hatırlatma açıldı ya da kapandı (`on` 0 ise izin verilmedi ya da kapatıldı). `from`: offer / settings. */
  reminder_toggle: { on: boolean; from: string };
  /** Hatırlatma bildirimine dokunularak oyun açıldı. */
  reminder_open: Record<string, never>;
}

export type AnalyticsEvent = keyof AnalyticsEvents;

/** Oyuncuyu gruplamak için kalıcı özellikler (hepsi adsız, metin). */
export interface AnalyticsUserProps {
  /** Açılmış en ileri kampanya seviyesi. */
  max_level?: string;
  total_stars?: string;
  /** Zorluk kademesi: easy / normal / master. */
  assist_mode?: string;
  early_warning?: string;
  color_blind?: string;
  no_ads?: string;
  best_streak?: string;
  reminders?: string;
}

export interface AnalyticsBackend {
  log(event: string, params: Record<string, string | number>): void | Promise<void>;
  setUserProps(props: Record<string, string>): void | Promise<void>;
  screen(name: string): void | Promise<void>;
}

let backend: AnalyticsBackend | null = null;

export function setAnalyticsBackend(next: AnalyticsBackend | null): void {
  backend = next;
}

function safely(run: (backend: AnalyticsBackend) => void | Promise<void>): void {
  if (!backend) return;
  try {
    void Promise.resolve(run(backend)).catch(() => undefined);
  } catch {
    // Ölçüm hatası oyunu etkilemez.
  }
}

/** Mantıksal değerler 1/0 olur; Firebase yalnızca metin ve sayı taşır. */
export function flatten(params: object): Record<string, string | number> {
  const flat: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    flat[key] = typeof value === 'boolean' ? (value ? 1 : 0) : (value as string | number);
  }
  return flat;
}

export function track<E extends AnalyticsEvent>(event: E, params: AnalyticsEvents[E]): void {
  safely((b) => b.log(event, flatten(params)));
}

export function setUserProps(props: AnalyticsUserProps): void {
  safely((b) => b.setUserProps(props as Record<string, string>));
}

export function trackScreen(name: string): void {
  safely((b) => b.screen(name));
}
