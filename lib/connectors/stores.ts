import type { StoreId } from '../types'

export interface ShopifyStore {
  storeId: StoreId
  origin: string
  /** Vendor values that are the shop itself or a Shopify default, not a brand. */
  notBrands?: string[]
}

// Checked 2026-12-14: every store answers /search/suggest.json, robots.txt allows it and
// /products/*.js, and /meta.json says the currency is PHP.
export const SHOPIFY_STORES: ShopifyStore[] = [
  { storeId: 'datablitz', origin: 'https://ecommerce.datablitz.com.ph' },
  { storeId: 'pcworx', origin: 'https://pcworx.ph', notBrands: ['My Store', 'PCWORX'] },
  { storeId: 'dynaquest', origin: 'https://dynaquestpc.com' },
  { storeId: 'digitalwalker', origin: 'https://digitalwalker.ph' },
  { storeId: 'beyondthebox', origin: 'https://beyondthebox.ph' },
]
