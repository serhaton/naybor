/**
 * Geliştirici uzaktan kumandası (yalnızca geliştirme sürümü).
 *
 * Simülatörde dokunmadan ekran değiştirmek için: Mac'te küçük bir dosya sunucusu
 * çalışıyorsa (scripts/store-shots.py başlatır) uygulama oradaki `cmd.json`
 * dosyasını dinler ve yazan rotaya gider:
 *
 *   { "id": 7, "route": "/shot/board?lang=tr" }
 *
 * Sunucu yoksa (normal geliştirme, gerçek cihaz) ilk denemede vazgeçer ve bir
 * daha sormaz. Yayın sürümünde hiç çalışmaz. Android emülatöründe önce
 * `adb reverse tcp:8799 tcp:8799` gerekir.
 */
import { router } from 'expo-router';

import { DEV_TOOLS } from '@/config';

const URL = 'http://localhost:8799/cmd.json';
const POLL_MS = 500;

export function startDevRemote(): void {
  if (!DEV_TOOLS) return;
  let lastId = -1;

  const poll = async () => {
    try {
      const response = await fetch(`${URL}?t=${Date.now()}`);
      const command = (await response.json()) as { id: number; route: string };
      if (command.id !== lastId) {
        lastId = command.id;
        router.dismissTo('/');
        if (command.route !== '/') setTimeout(() => router.push(command.route as never), 150);
      }
      setTimeout(poll, POLL_MS);
    } catch {
      // Sunucu yok: ilk denemede vazgeç; çalışırken koparsa da dur.
    }
  };
  void poll();
}
