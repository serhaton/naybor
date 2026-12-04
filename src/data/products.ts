/**
 * Gerçek parayla satılan ürünler. Tek ürün: "Reklamları kaldır" (kalıcı).
 * Fiyat burada tutulmaz: mağazanın panelinde belirlenir ve oyuncunun para
 * birimiyle mağazadan okunur. `devPrice` yalnızca geliştirme sürümünde, mağaza
 * bağlanamadığında gösterilir.
 *
 * Mağazadaki ürün kimliği:
 *  - App Store Connect: com.serhatonal.naybor.noads
 *  - Play Console:      noads   (Play'de kimlikler uygulamaya özeldir, büyük harf kabul edilmez)
 */
import { Platform } from 'react-native';

export const STORE_PREFIX = Platform.OS === 'android' ? '' : 'com.serhatonal.naybor.';

export type ProductId = 'noads';

export interface Product {
  id: ProductId;
  devPrice: string;
}

export const products: readonly Product[] = [{ id: 'noads', devPrice: '$2.99' }];

export const storeId = (id: ProductId): string => STORE_PREFIX + id;

export function productForStoreId(id: string): Product | undefined {
  return products.find((product) => storeId(product.id) === id);
}

export function hasNoAds(entitlements: readonly ProductId[]): boolean {
  return entitlements.includes('noads');
}
