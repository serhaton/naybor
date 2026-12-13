/**
 * Kullanıcı tercihleri ve cihaza özel küçük durumlar. MMKV'ye kalıcı yazılır;
 * uygulama açılışında senkron okunur (bekleme yok). Buluta gitmez.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { emptyPool, grantHelp, parsePool, spendHelp, type HelpKind, type HelpPool } from '@/game/helpRights';
import type { LanguagePreference } from '@/i18n/locale';
import { zustandKvStorage } from '@/services/storage';

/**
 * Erken uyarı: 'on' = çözümsüz hamleden hemen sonra; 'off' = hiç.
 * 'auto' = ilk dünyada hemen, sonrasında gecikmeli (çözümsüz yolda LATE_WARNING_MOVES hamle daha yapılınca).
 */
export type EarlyWarning = 'auto' | 'on' | 'off';

/**
 * Yardım kademesi:
 *  - easy: hazır olanlar çerçeveyle gösterilir,
 *  - normal: sayım noktaları ve yüz ifadeleri (gülen = hazır) görünür,
 *  - master: nokta ve ifade yok; oyuncu komşuları kendi sayar (basılı tutma yine çalışır).
 */
export type Assist = 'easy' | 'normal' | 'master';

export interface SettingsState {
  language: LanguagePreference;
  music: boolean;
  sfx: boolean;
  haptics: boolean;
  assist: Assist;
  earlyWarning: EarlyWarning;
  /** Renk körlüğü dostu mod: daha güçlü desen ve şekil farkı. */
  colorBlind: boolean;
  /** Açılış introsu izlendi ya da atlandı. */
  introSeen: boolean;
  /** Bir kez gösterilen ipucu balonları ve tanışma kartları. */
  seen: string[];
  /** Günlük ipucu ve geri alma hakları (game/helpRights.ts). */
  help: HelpPool;
  /** Günün Bulmacası hatırlatması (yerel bildirim). Varsayılan kapalı; sistem izni ayrıca sorulur. */
  reminders: boolean;
  /** Puanlama isteği sayaçları. */
  reviewAsked: number;
  reviewLastAt: number;
  /** Sonsuz modda oynanan tahta sayısı (tohum). */
  endlessPlayed: number;

  setLanguage: (language: LanguagePreference) => void;
  setEarlyWarning: (value: EarlyWarning) => void;
  setAssist: (value: Assist) => void;
  toggle: (key: 'music' | 'sfx' | 'haptics' | 'colorBlind') => void;
  markSeen: (key: string) => void;
  setIntroSeen: (seen: boolean) => void;
  spendHelp: (kind: HelpKind, dayKey: string) => void;
  grantHelp: (kind: HelpKind, dayKey: string) => void;
  setReminders: (on: boolean) => void;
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
      assist: 'normal',
      earlyWarning: 'auto',
      colorBlind: false,
      introSeen: false,
      seen: [],
      help: emptyPool(),
      reminders: false,
      reviewAsked: 0,
      reviewLastAt: 0,
      endlessPlayed: 0,

      setLanguage: (language) => set({ language }),
      setEarlyWarning: (earlyWarning) => set({ earlyWarning }),
      setAssist: (assist) => set({ assist }),
      toggle: (key) => set((s) => ({ [key]: !s[key] }) as Partial<SettingsState>),
      markSeen: (key) => set((s) => (s.seen.includes(key) ? s : { seen: [...s.seen, key] })),
      setIntroSeen: (introSeen) => set({ introSeen }),
      spendHelp: (kind, dayKey) => set((s) => ({ help: spendHelp(s.help, kind, dayKey) })),
      grantHelp: (kind, dayKey) => set((s) => ({ help: grantHelp(s.help, kind, dayKey) })),
      setReminders: (reminders) => set({ reminders }),
      noteReviewAsked: (now) => set((s) => ({ reviewAsked: s.reviewAsked + 1, reviewLastAt: now })),
      bumpEndless: () => set((s) => ({ endlessPlayed: s.endlessPlayed + 1 })),
      resetTutorials: () => set({ seen: [], introSeen: false, help: emptyPool(), endlessPlayed: 0 }),
    }),
    {
      name: 'settings.v1',
      storage: createJSONStorage(() => zustandKvStorage),
      version: 2,
      // v2: "hazır çerçevesi" anahtarı yerine yardım kademesi geldi; eski kayıtlar Normal'e (çerçevesiz) geçer.
      migrate: (persisted, version) => (version < 2 && typeof persisted === 'object' && persisted !== null ? { ...persisted, assist: 'normal' } : persisted),
      // Bozuk ya da eksik kayıt: varsayılanlarla birleştirilir, asla çökmez.
      merge: (persisted, current) => {
        if (typeof persisted !== 'object' || persisted === null) return current;
        const saved = persisted as Partial<SettingsState>;
        return {
          ...current,
          ...saved,
          assist: saved.assist === 'easy' || saved.assist === 'master' ? saved.assist : 'normal',
          seen: Array.isArray(saved.seen) ? saved.seen.filter((x) => typeof x === 'string') : [],
          help: parsePool(saved.help),
          reminders: saved.reminders === true,
        };
      },
    },
  ),
);

/** Gecikmeli uyarı: tahta çözümsüz hale geldikten sonra bu kadar hamle daha yapılırsa haber verilir. */
export const LATE_WARNING_MOVES = 2;

/**
 * Bu seviyede uyarı ne zaman gelir? 'now' = çözümsüz hamleden hemen sonra,
 * 'late' = oyuncu çözümsüz yolda birkaç hamle daha yapınca (boşuna uğraşmasın ama
 * her hamleyi uyarıyla sınayamasın), 'never' = hiç.
 */
export function warningMode(setting: EarlyWarning, world: number): 'now' | 'late' | 'never' {
  if (setting === 'off') return 'never';
  return setting === 'on' || world <= 1 ? 'now' : 'late';
}
