/**
 * Kullanıcı tercihleri ve cihaza özel küçük durumlar. MMKV'ye kalıcı yazılır;
 * uygulama açılışında senkron okunur (bekleme yok). Buluta gitmez.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { LanguagePreference } from '@/i18n/locale';
import { zustandKvStorage } from '@/services/storage';

/** Erken uyarı: 'auto' = ilk iki dünyada açık, sonrasında kapalı. */
export type EarlyWarning = 'auto' | 'on' | 'off';

export interface SettingsState {
  language: LanguagePreference;
  music: boolean;
  sfx: boolean;
  haptics: boolean;
  /** Hazır olanları çerçeveyle göster (kapatınca zorlaşır). */
  showReady: boolean;
  earlyWarning: EarlyWarning;
  /** Renk körlüğü dostu mod: daha güçlü desen ve şekil farkı. */
  colorBlind: boolean;
  /** Açılış introsu izlendi ya da atlandı. */
  introSeen: boolean;
  /** Bir kez gösterilen ipucu balonları ve tanışma kartları. */
  seen: string[];
  /** Günlük ücretsiz ipucu sayacı. */
  hintDay: string;
  hintsUsedToday: number;
  /** Puanlama isteği sayaçları. */
  reviewAsked: number;
  reviewLastAt: number;
  /** Sonsuz modda oynanan tahta sayısı (tohum). */
  endlessPlayed: number;

  setLanguage: (language: LanguagePreference) => void;
  setEarlyWarning: (value: EarlyWarning) => void;
  toggle: (key: 'music' | 'sfx' | 'haptics' | 'showReady' | 'colorBlind') => void;
  markSeen: (key: string) => void;
  setIntroSeen: (seen: boolean) => void;
  spendHint: (dayKey: string) => void;
  noteReviewAsked: (now: number) => void;
  bumpEndless: () => void;
  /** "İlerlemeyi sıfırla": ipucu balonları ve intro yeniden gösterilir; tercihler kalır. */
  resetTutorials: () => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      language: 'system',
      music: true,
      sfx: true,
      haptics: true,
      showReady: true,
      earlyWarning: 'auto',
      colorBlind: false,
      introSeen: false,
      seen: [],
      hintDay: '',
      hintsUsedToday: 0,
      reviewAsked: 0,
      reviewLastAt: 0,
      endlessPlayed: 0,

      setLanguage: (language) => set({ language }),
      setEarlyWarning: (earlyWarning) => set({ earlyWarning }),
      toggle: (key) => set((s) => ({ [key]: !s[key] }) as Partial<SettingsState>),
      markSeen: (key) => set((s) => (s.seen.includes(key) ? s : { seen: [...s.seen, key] })),
      setIntroSeen: (introSeen) => set({ introSeen }),
      spendHint: (dayKey) => set((s) => ({ hintDay: dayKey, hintsUsedToday: s.hintDay === dayKey ? s.hintsUsedToday + 1 : 1 })),
      noteReviewAsked: (now) => set((s) => ({ reviewAsked: s.reviewAsked + 1, reviewLastAt: now })),
      bumpEndless: () => set((s) => ({ endlessPlayed: s.endlessPlayed + 1 })),
      resetTutorials: () => set({ seen: [], introSeen: false, hintDay: '', hintsUsedToday: 0, endlessPlayed: 0 }),
    }),
    {
      name: 'settings.v1',
      storage: createJSONStorage(() => zustandKvStorage),
      version: 1,
      // Bozuk ya da eksik kayıt: varsayılanlarla birleştirilir, asla çökmez.
      merge: (persisted, current) => {
        if (typeof persisted !== 'object' || persisted === null) return current;
        const saved = persisted as Partial<SettingsState>;
        return {
          ...current,
          ...saved,
          seen: Array.isArray(saved.seen) ? saved.seen.filter((x) => typeof x === 'string') : [],
        };
      },
    },
  ),
);

/** Bu seviyede erken uyarı açık mı? */
export function earlyWarningOn(setting: EarlyWarning, world: number): boolean {
  return setting === 'on' || (setting === 'auto' && world <= 2);
}

/** Bugün kalan ücretsiz ipucu. */
export function freeHintsLeft(state: Pick<SettingsState, 'hintDay' | 'hintsUsedToday'>, dayKey: string, perDay: number): number {
  return Math.max(0, perDay - (state.hintDay === dayKey ? state.hintsUsedToday : 0));
}
