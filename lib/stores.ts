import type { StoreId } from './types'

export const STORES: Record<StoreId, { name: string; color: string; searchUrl: string }> = {
  lazada: { name: 'Lazada', color: '#2a2f9e', searchUrl: 'https://www.lazada.com.ph/catalog/?q=' },
  datablitz: { name: 'Datablitz', color: '#b91c1c', searchUrl: 'https://ecommerce.datablitz.com.ph/search?q=' },
  pcworx: { name: 'PCWorx', color: '#0f766e', searchUrl: 'https://pcworx.ph/search?q=' },
  dynaquest: { name: 'DynaQuest', color: '#1d4ed8', searchUrl: 'https://dynaquestpc.com/search?q=' },
  digitalwalker: { name: 'Digital Walker', color: '#3f3f46', searchUrl: 'https://digitalwalker.ph/search?q=' },
  beyondthebox: { name: 'Beyond the Box', color: '#7e22ce', searchUrl: 'https://beyondthebox.ph/search?q=' },
}

export const STORE_IDS = Object.keys(STORES) as StoreId[]
// FR-6: a Shopify store shows in live results only after its 10-price check passed (A9). Beyond the Box is not shipped (P-23).
export const SHIPPED_STORE_IDS: StoreId[] = STORE_IDS.filter(id => id !== 'beyondthebox')
