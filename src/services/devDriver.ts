/**
 * Geliştirici sürücüsü (yalnızca geliştirme sürümü): seviyeleri kendi kendine
 * oynatır. Simülatörde dokunmadan "intro → 360. seviye" akışını sınamak içindir:
 *
 *   xcrun simctl openurl booted "naybor://dev?from=1&to=360"
 *   adb shell am start -a android.intent.action.VIEW -d "naybor://dev?from=1&to=360"
 *
 * `seed=N` verilirse ilk N seviye bitmiş sayılır (yalnız bellekte). Yayın
 * sürümünde bu dosyanın hiçbir etkisi yoktur.
 */
import { create } from 'zustand';

import { DEV_TOOLS } from '@/config';

export interface DevAutoplay {
  /** Bu seviyeye kadar (dahil) kendi kendine oynar. */
  to: number;
  /** Hamleler arası süre (ms). */
  stepMs: number;
}

export const useDevDriver = create<{ autoplay: DevAutoplay | null; finished: number }>(() => ({ autoplay: null, finished: 0 }));

export const devDriver = {
  start(to: number, stepMs = 140): void {
    if (DEV_TOOLS) useDevDriver.setState({ autoplay: { to, stepMs }, finished: 0 });
  },
  stop(): void {
    useDevDriver.setState({ autoplay: null });
  },
  noteFinished(levelId: number): void {
    useDevDriver.setState({ finished: levelId });
    const hermes = (globalThis as { HermesInternal?: { getInstrumentedStats?: () => Record<string, number> } }).HermesInternal?.getInstrumentedStats?.();
    const heap = hermes ? ` (JS ${Math.round((hermes.js_allocatedBytes ?? 0) / 1048576)}/${Math.round((hermes.js_heapSize ?? 0) / 1048576)} MB)` : '';
    console.log(`[dev] seviye ${levelId} bitti${heap}`);
  },
};
