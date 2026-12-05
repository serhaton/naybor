/** Geliştirici sürücüsünün giriş noktası (yalnızca geliştirme sürümü; bkz. services/devDriver.ts). */
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { DEV_TOOLS } from '@/config';
import { emptySave } from '@/game/save';
import { devDriver } from '@/services/devDriver';
import { progress } from '@/store/progress';
import { useSettings } from '@/store/settings';

export default function DevRoute() {
  const params = useLocalSearchParams<{ from?: string; to?: string; seed?: string; ms?: string; lang?: string; go?: string; assist?: string }>();
  const [ready, setReady] = useState(false);
  const from = Math.max(1, Number(params.from) || 1);

  useEffect(() => {
    if (!DEV_TOOLS) return;
    useSettings.setState({
      introSeen: true,
      ...(params.lang === 'tr' || params.lang === 'en' ? { language: params.lang } : {}),
      ...(params.assist === 'easy' || params.assist === 'normal' || params.assist === 'master' ? { assist: params.assist } : {}),
    });
    const seed = Number(params.seed) || from - 1;
    if (seed > 0) {
      const current = progress.get();
      const save = { ...emptySave(), ...current, stars: { ...current.stars }, scores: { ...current.scores } };
      for (let id = 1; id <= seed; id++) {
        save.stars[String(id)] ??= 3;
        save.scores[String(id)] ??= 400;
      }
      progress.replaceForDemo(save);
    }
    if (params.to) devDriver.start(Number(params.to), Number(params.ms) || 140);
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, [from, params.assist, params.lang, params.ms, params.seed, params.to]);

  if (!DEV_TOOLS) return <Redirect href="/" />;
  if (!ready) return null;
  if (params.go) return <Redirect href={`/${params.go}` as never} />;
  return <Redirect href={`/level/${from}`} />;
}
