/**
 * İlerleme deposu: yıldızlar, puanlar, albüm, günlük sonuçlar, sayaçlar.
 * Yerelde MMKV'de tek bir JSON kaydı olarak durur (sürümlü; bozuksa boş kayıtla
 * toparlanır) ve bulut yedeğiyle birleştirilir (services/cloud.ts).
 */
import { create } from 'zustand';

import type { Kind } from '@/engine';
import { dailyStreak } from '@/game/daily';
import { emptySave, mergeSaves, parseSave, type DailyResult, type SaveData } from '@/game/save';
import { cloud } from '@/services/cloud';
import { kv } from '@/services/storage';

const LOCAL_KEY = 'save.v1';
const CLOUD_DELAY_MS = 2500;

interface ProgressState {
  save: SaveData;
}

function loadLocal(): SaveData {
  try {
    return parseSave(kv.getString(LOCAL_KEY));
  } catch {
    return emptySave();
  }
}

export const useProgress = create<ProgressState>(() => ({ save: loadLocal() }));

let cloudTimer: ReturnType<typeof setTimeout> | null = null;

function pushToCloudSoon(): void {
  if (cloudTimer) clearTimeout(cloudTimer);
  cloudTimer = setTimeout(() => {
    cloudTimer = null;
    void cloud.write(JSON.stringify(useProgress.getState().save));
  }, CLOUD_DELAY_MS);
}

/** Kaydı değiştirir, diske yazar ve buluta göndermeyi planlar. */
function update(change: (save: SaveData) => SaveData | void): void {
  const current = useProgress.getState().save;
  const draft: SaveData = JSON.parse(JSON.stringify(current)) as SaveData;
  const next = change(draft) ?? draft;
  next.updatedAt = Date.now();
  useProgress.setState({ save: next });
  try {
    kv.set(LOCAL_KEY, JSON.stringify(next));
  } catch {
    // Disk dolu vb.: oyun bellekteki kayıtla sürer.
  }
  pushToCloudSoon();
}

/** Buluttaki kaydı okur ve yereldekiyle birleştirir. */
async function pullFromCloud(): Promise<void> {
  const remote = await cloud.read();
  if (!remote) {
    // Bulut boş: yerel kayıt varsa yedeklensin.
    if (useProgress.getState().save.updatedAt > 0) pushToCloudSoon();
    return;
  }
  const local = useProgress.getState().save;
  const merged = mergeSaves(local, parseSave(remote));
  if (JSON.stringify(merged) === JSON.stringify(local)) return;
  useProgress.setState({ save: merged });
  try {
    kv.set(LOCAL_KEY, JSON.stringify(merged));
  } catch {
    // yok say
  }
  pushToCloudSoon();
}

let started = false;

/** Uygulama açılışında bir kez: bulutla birleştir ve değişiklikleri dinle. */
export function startProgressSync(): void {
  if (started) return;
  started = true;
  void pullFromCloud();
  cloud.subscribe(() => void pullFromCloud());
}

export interface LevelResult {
  levelId: number;
  stars: number;
  score: number;
  /** Bu oynanışta geri alma kullanılmadı mı? */
  noUndo: boolean;
  durationMs: number;
  /** Bu seviye bu oturumda kaç kez baştan denendi? */
  restarts: number;
  /** Usta zorluğunda (nokta ve ifade olmadan) oynandı mı? Öğretici seviyeler sayılmaz. */
  hard?: boolean;
  /** Hiç boşa hamle (geri alma, baştan) ve ipucu olmadan bitti mi? */
  flawless?: boolean;
}

export const progress = {
  get: (): SaveData => useProgress.getState().save,

  /** Kampanya seviyesi bitti. Yıldız ve puan yalnızca yükselir. */
  completeLevel(result: LevelResult): { firstTime: boolean; improved: boolean } {
    const key = String(result.levelId);
    const before = useProgress.getState().save;
    const firstTime = !before.stars[key];
    const improved = result.stars > (before.stars[key] ?? 0) || result.score > (before.scores[key] ?? 0);
    update((save) => {
      save.stars[key] = Math.max(save.stars[key] ?? 0, result.stars);
      save.scores[key] = Math.max(save.scores[key] ?? 0, result.score);
      if (result.noUndo) save.counters.noUndoWins++;
      if (save.counters.fastestMs === 0 || result.durationMs < save.counters.fastestMs) save.counters.fastestMs = result.durationMs;
      if (result.restarts >= 10) save.counters.stubborn++;
      if (result.hard) {
        if (!save.hard.includes(result.levelId)) save.hard.push(result.levelId);
        if (result.flawless) save.counters.hardFlawless++;
      }
    });
    return { firstTime, improved };
  },

  /** Günün Bulmacası bitti. Aynı günün daha iyi sonucu eskisinin yerini alır. */
  completeDaily(dateKey: string, result: DailyResult): void {
    update((save) => {
      const previous = save.daily[dateKey];
      if (!previous || result.stars > previous.stars || (result.stars === previous.stars && result.score > previous.score)) {
        save.daily[dateKey] = result;
      }
      save.bestStreak = Math.max(save.bestStreak, dailyStreak(save.daily, dateKey));
    });
  },

  completeEndless(): void {
    update((save) => {
      save.counters.endlessWins++;
    });
  },

  /** Eve gönderilen karakterler (her modda sayılır). */
  addHome(kinds: readonly Kind[]): void {
    if (kinds.length === 0) return;
    update((save) => {
      for (const kind of kinds) save.home[kind] = (save.home[kind] ?? 0) + 1;
    });
  },

  noteCombo(combo: number): void {
    if (combo > useProgress.getState().save.counters.maxCombo) {
      update((save) => {
        save.counters.maxCombo = Math.min(5, combo);
      });
    }
  },

  noteInspect(): void {
    update((save) => {
      save.counters.inspects++;
    });
  },

  /** Yeni bir türle tanışıldı (Albüm'e eklenir). */
  meet(kind: Kind): void {
    if (useProgress.getState().save.met.includes(kind)) return;
    update((save) => {
      save.met.push(kind);
    });
  },

  unlockAchievements(ids: readonly string[]): void {
    const fresh = ids.filter((id) => !useProgress.getState().save.achievements.includes(id));
    if (fresh.length === 0) return;
    update((save) => {
      save.achievements.push(...fresh);
    });
  },

  /** "İlerlemeyi sıfırla": yerel ve buluttaki kayıt boşalır. */
  reset(): void {
    const epoch = Date.now();
    update(() => ({ ...emptySave(), epoch }));
    if (cloudTimer) clearTimeout(cloudTimer);
    cloudTimer = null;
    void cloud.write(JSON.stringify(useProgress.getState().save));
  },

  /** Ekran görüntüsü modu ve geliştirici araçları: kaydı doğrudan değiştirir (buluta göndermez). */
  replaceForDemo(save: SaveData): void {
    useProgress.setState({ save });
  },
};
