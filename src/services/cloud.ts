/**
 * Bulut yedeği: iOS'ta iCloud anahtar-değer deposu, Android'de Play Games
 * kayıtlı oyunları. Tek bir kayıt (JSON metni) tutulur; birleştirme
 * game/save.ts'tedir. Bulut yoksa ya da oyuncu giriş yapmadıysa hiçbir şey
 * olmaz: oyun yerel kayıtla eksiksiz çalışır.
 */
import { Platform } from 'react-native';

import native from '../../modules/game-center/src/NayborGameCenterModule';
import { useGameCenter } from './gameCenter';

const KEY = 'naybor.save.v1';

type ICloud = typeof import('@nauverse/expo-cloud-settings');

function loadICloud(): ICloud | null {
  if (Platform.OS !== 'ios') return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('@nauverse/expo-cloud-settings') as ICloud;
  } catch {
    return null;
  }
}

const icloud = loadICloud();

export const cloud = {
  /** Buluttaki kayıt metni; yoksa ya da okunamazsa null. Asla hata fırlatmaz. */
  async read(): Promise<string | null> {
    try {
      if (Platform.OS === 'ios') {
        if (!icloud || !icloud.isAvailable()) return null;
        return icloud.getString(KEY) ?? null;
      }
      if (!native?.cloudReadAll || !useGameCenter.getState().signedIn) return null;
      const all = await native.cloudReadAll(KEY);
      return all[KEY] ?? null;
    } catch {
      return null;
    }
  },

  /** Kaydı buluta yazar; yazılamazsa false. Asla hata fırlatmaz. */
  async write(value: string): Promise<boolean> {
    try {
      if (Platform.OS === 'ios') {
        if (!icloud || !icloud.isAvailable()) return false;
        icloud.setString(KEY, value);
        return true;
      }
      if (!native?.cloudWrite || !useGameCenter.getState().signedIn) return false;
      await native.cloudWrite(KEY, value);
      return true;
    } catch {
      return false;
    }
  },

  /** Başka cihazdan değişiklik gelince (iOS) ya da giriş yapılınca (Android) haber verir. */
  subscribe(onChange: () => void): () => void {
    try {
      if (Platform.OS === 'ios') {
        if (!icloud) return () => {};
        const subscription = icloud.addChangeListener(() => onChange());
        return () => subscription.remove();
      }
      return useGameCenter.subscribe((now, before) => {
        if (now.signedIn && !before.signedIn) onChange();
      });
    } catch {
      return () => {};
    }
  },
};
