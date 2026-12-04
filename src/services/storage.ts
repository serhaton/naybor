/**
 * Yerel anahtar-değer deposu (MMKV): senkron ve çok hızlı. Ayarlar ve ilerleme
 * burada durur; uygulama açılışında beklemeden okunur.
 */
import { createMMKV } from 'react-native-mmkv';
import type { StateStorage } from 'zustand/middleware';

export const kv = createMMKV({ id: 'naybor' });

/** zustand `persist` ara katmanının beklediği arayüze uyarlama. */
export const zustandKvStorage: StateStorage = {
  getItem: (name) => kv.getString(name) ?? null,
  setItem: (name, value) => kv.set(name, value),
  removeItem: (name) => {
    kv.remove(name);
  },
};
