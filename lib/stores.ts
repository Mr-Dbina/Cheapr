import type { StoreCategory, StoreId } from './types'

export const STORES: Record<StoreId, { name: string; color: string; searchUrl: string; category: StoreCategory }> = {
  lazada: { name: 'Lazada', color: '#2a2f9e', searchUrl: 'https://www.lazada.com.ph/catalog/?q=', category: 'general' },
  datablitz: { name: 'Datablitz', color: '#b91c1c', searchUrl: 'https://ecommerce.datablitz.com.ph/search?q=', category: 'electronics' },
  pcworx: { name: 'PCWorx', color: '#0f766e', searchUrl: 'https://pcworx.ph/search?q=', category: 'electronics' },
  dynaquest: { name: 'DynaQuest', color: '#1d4ed8', searchUrl: 'https://dynaquestpc.com/search?q=', category: 'electronics' },
  digitalwalker: { name: 'Digital Walker', color: '#3f3f46', searchUrl: 'https://digitalwalker.ph/search?q=', category: 'electronics' },
  beyondthebox: { name: 'Beyond the Box', color: '#7e22ce', searchUrl: 'https://beyondthebox.ph/search?q=', category: 'electronics' },
  // N1 (2026-12-16): registered. N3b (2026-12-17): Penshoppe, BENCH, Toby's Sports, Happy Skin shipped (N2 10 of 10); the rest not shipped.
  penshoppe: { name: 'Penshoppe', color: '#4d7c0f', searchUrl: 'https://penshoppe.com/search?q=', category: 'fashion' },
  bench: { name: 'BENCH', color: '#7c3aed', searchUrl: 'https://shop.bench.com.ph/search?q=', category: 'fashion' },
  smhome: { name: 'SM Home', color: '#1e40af', searchUrl: 'https://smhome.ph/search?q=', category: 'home' },
  mandauefoam: { name: 'Mandaue Foam', color: '#c2410c', searchUrl: 'https://mandauefoam.ph/search?q=', category: 'home' },
  robinsonsappliances: { name: 'Robinsons Appliances', color: '#15803d', searchUrl: 'https://robinsonsappliances.com.ph/search?q=', category: 'appliances' },
  tobys: { name: "Toby's Sports", color: '#b45309', searchUrl: 'https://tobys.com/search?q=', category: 'sports' },
  happyskin: { name: 'Happy Skin', color: '#be185d', searchUrl: 'https://happyskincosmetics.com/search?q=', category: 'beauty' },
  babycompany: { name: 'Baby Company', color: '#0369a1', searchUrl: 'https://babycompany.ph/search?q=', category: 'baby' },
  toykingdom: { name: 'Toy Kingdom', color: '#dc2626', searchUrl: 'https://toykingdom.ph/search?q=', category: 'toys' },
  southstar: { name: 'Southstar Drug', color: '#166534', searchUrl: 'https://southstardrug.com.ph/search?q=', category: 'pharmacy' },
  petexpress: { name: 'Pet Express', color: '#7c2d12', searchUrl: 'https://petexpress.com.ph/search?q=', category: 'pets' },
}

export const STORE_IDS = Object.keys(STORES) as StoreId[]
// FR-6: a Shopify store shows in live results only after its 10-price check passed (A9). Beyond the Box is not shipped (P-23).
// N1: an explicit list, so registering a store never ships it.
export const SHIPPED_STORE_IDS: StoreId[] = ['lazada', 'datablitz', 'pcworx', 'dynaquest', 'digitalwalker', 'penshoppe', 'bench', 'tobys', 'happyskin']