/**
 * Mağaza servisi: "Reklamları kaldır" satın alması (iki platformda expo-iap).
 *
 *   startStore()                 // uygulama açılışında bir kez
 *   const { prices, entitlements } = useStore();
 *   await buy('noads');          // 'purchased' | 'cancelled' | 'pending' | 'failed'
 *   await restore();             // 'restored' | 'nothing' | 'failed'
 *
 * Sahiplik her açılışta mağazadan yenilenir: ürün iade edildiyse listeden
 * düşer, yeni cihazda kendiliğinden geri gelir. Çevrimdışı açılışta son bilinen
 * sahiplik kullanılır.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { SCREENSHOT_MODE } from '@/config';
import { productForStoreId, products, storeId, type ProductId } from '@/data/products';
import { zustandKvStorage } from '@/services/storage';
import { track } from '@/services/analytics';

import { DevBackend } from './DevBackend';
import { ExpoIapBackend } from './ExpoIapBackend';
import type { BuyResult, StoreBackend, StorePurchase } from './types';

export interface StoreState {
  /** Mağaza bağlı ve satın alma yapılabilir. */
  ready: boolean;
  /** Taklit mağaza (geliştirme): para alınmaz. */
  simulated: boolean;
  /** Ürün → oyuncunun para birimiyle fiyat. Fiyatı olmayan ürün satılamaz. */
  prices: Partial<Record<ProductId, string>>;
  /** Sahip olunan kalıcı ürünler. */
  entitlements: ProductId[];
}

export const useStore = create<StoreState>()(
  persist(
    (): StoreState => ({ ready: false, simulated: false, prices: {}, entitlements: [] }),
    {
      name: 'store.v1',
      storage: createJSONStorage(() => zustandKvStorage),
      partialize: ({ entitlements }) => ({ entitlements }),
    },
  ),
);

let backend: StoreBackend | null = null;
let starting: Promise<void> | null = null;

async function deliver(purchase: StorePurchase): Promise<void> {
  const product = productForStoreId(purchase.productId);
  if (!product) return;
  useStore.setState((s) => (s.entitlements.includes(product.id) ? s : { entitlements: [...s.entitlements, product.id] }));
}

/** Sahipliği mağazadan yeniler; okunamazsa eldeki liste korunur. */
async function refreshEntitlements(): Promise<boolean> {
  const owned = await backend?.owned();
  if (!owned) return false;
  const ids = owned.map((p) => productForStoreId(p.productId)?.id).filter((id): id is ProductId => !!id);
  useStore.setState({ entitlements: [...new Set(ids)] });
  return true;
}

async function connect(): Promise<void> {
  const ids = products.map((product) => storeId(product.id));
  const unprefix = (found: Record<string, string>) =>
    Object.fromEntries(
      Object.entries(found).flatMap(([id, price]) => {
        const product = productForStoreId(id);
        return product ? [[product.id, price]] : [];
      }),
    );

  let candidate: StoreBackend = new ExpoIapBackend();
  let connected = await candidate.connect(deliver, () => false);
  let prices = connected ? unprefix(await candidate.prices(ids)) : {};

  // Geliştirme: gerçek mağaza yoksa ya da ürün henüz tanımlı değilse taklit mağaza.
  if (__DEV__ && Object.keys(prices).length === 0) {
    candidate = new DevBackend(Object.fromEntries(products.map((p) => [storeId(p.id), p.devPrice])));
    connected = await candidate.connect(deliver, () => false);
    prices = unprefix(await candidate.prices(ids));
  }

  backend = candidate;
  useStore.setState({ ready: connected, simulated: candidate.simulated, prices });
  if (connected) await refreshEntitlements();
}

/** Uygulama açılışında bir kez çağrılır (kök yerleşimden). */
export function startStore(): Promise<void> {
  if (SCREENSHOT_MODE) return Promise.resolve();
  starting ??= connect().catch(() => undefined);
  return starting;
}

/** Ürünü satın alır. Sahiplik, sonuç dönmeden önce işlenmiştir. */
export async function buy(id: ProductId): Promise<BuyResult> {
  await startStore();
  const result: BuyResult = backend && useStore.getState().prices[id] ? await backend.buy(storeId(id)) : { status: 'failed' };
  track('iap_result', { product: id, status: result.status });
  return result;
}

/**
 * "Satın alımları geri yükle": önce mağazayla eşitlenir, sonra sahiplik yenilenir.
 *  - 'restored': ürün bulundu.
 *  - 'nothing': mağazaya ulaşıldı ama bu hesapta geri yüklenecek ürün yok.
 *  - 'failed': mağazaya ulaşılamadı.
 */
export async function restore(): Promise<'restored' | 'nothing' | 'failed'> {
  await startStore();
  await backend?.sync();
  const result = !(await refreshEntitlements()) ? 'failed' : useStore.getState().entitlements.length > 0 ? 'restored' : 'nothing';
  track('iap_restore', { result });
  return result;
}

export type { BuyResult } from './types';
