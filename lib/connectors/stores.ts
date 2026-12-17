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
  // N3b (2026-12-17): moved from CANDIDATE_SHOPIFY_STORES after N2 passed 10 of 10 (docs/N2-STORE-CHECK.md).
  { storeId: 'penshoppe', origin: 'https://penshoppe.com' },
  { storeId: 'bench', origin: 'https://shop.bench.com.ph' },
  { storeId: 'tobys', origin: 'https://tobys.com' },
  { storeId: 'happyskin', origin: 'https://happyskincosmetics.com' },
]


// N1 (2026-12-16): probed S1 in N0c (docs/STORE-PROBE.md), not price-checked, not shipped.
// Kept out of SHOPIFY_STORES so live searches send them no request until a store ships.
export const CANDIDATE_SHOPIFY_STORES: ShopifyStore[] = [
  { storeId: 'smhome', origin: 'https://smhome.ph' },
  { storeId: 'mandauefoam', origin: 'https://mandauefoam.ph' },
  { storeId: 'robinsonsappliances', origin: 'https://robinsonsappliances.com.ph' },
  { storeId: 'babycompany', origin: 'https://babycompany.ph' },
  { storeId: 'toykingdom', origin: 'https://toykingdom.ph' },
  { storeId: 'southstar', origin: 'https://southstardrug.com.ph' },
  { storeId: 'petexpress', origin: 'https://petexpress.com.ph' },
]