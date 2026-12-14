import { STORES } from './stores.ts'
import type { Listing, ProductKind, SearchResult, StoreId } from './types'

// Sample data only. Replace searchMock with the real search; components depend on SearchResult alone.

const BRANDS = [
  'Logitech', 'Keychron', 'Royal Kludge', 'Razer', 'Anker', 'JBL', 'Sony', 'Samsung', 'Xiaomi',
  'Nvidia', 'ASUS', 'Gigabyte', 'MSI', 'SanDisk', 'TP-Link',
]

const MODELS: { pattern: RegExp; brand: string; name: string; price: number; kind: ProductKind; stores: StoreId[] }[] = [
  { pattern: /\bg304\b/i, brand: 'Logitech', name: 'Logitech G304 Lightspeed Wireless Mouse', price: 1695, kind: 'mouse', stores: ['datablitz', 'pcworx', 'dynaquest', 'digitalwalker'] },
  { pattern: /\bk2\b/i, brand: 'Keychron', name: 'Keychron K2 Wireless Mechanical Keyboard', price: 4990, kind: 'keyboard', stores: ['datablitz', 'digitalwalker', 'beyondthebox'] },
  { pattern: /\brtx ?4060\b/i, brand: 'Nvidia', name: 'GeForce RTX 4060 8GB Graphics Card', price: 18995, kind: 'gpu', stores: ['datablitz', 'pcworx', 'dynaquest'] },
]

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7) >>> 0
const hasWord = (query: string, word: string) => ` ${query.toLowerCase()} `.includes(` ${word.toLowerCase()} `)

function listing(store: StoreId, title: string, price: number, kind: ProductKind, unverifiedSeller?: string): Listing {
  return {
    id: `${store}-${unverifiedSeller ?? 'official'}-${title}`,
    store,
    title,
    seller: unverifiedSeller ?? (store === 'lazada' ? 'LazMall store' : STORES[store].name),
    price: Math.round(price),
    official: !unverifiedSeller,
    url: STORES[store].searchUrl + encodeURIComponent(title),
    kind,
  }
}

function matched(query: string): SearchResult | null {
  const model = MODELS.find(m => m.pattern.test(query))
  const brand = model?.brand ?? BRANDS.find(b => hasWord(query, b))
  if (!brand) return null

  const name = model?.name ?? query.replace(/\S+/g, w => w[0].toUpperCase() + w.slice(1))
  const base = model?.price ?? 990 + (hash(query.toLowerCase()) % 40) * 100
  const kind = model?.kind ?? 'other'
  const stores = model?.stores ?? (['datablitz', 'pcworx', 'digitalwalker'] satisfies StoreId[])
  return {
    mode: 'matched',
    query,
    cluster: {
      brand,
      name,
      listings: [
        listing('lazada', name, base * 1.04, kind),
        // 0% to 12% above or below the base price, the same every time for the same store and product
        ...stores.map(s => listing(s, name, base * (0.94 + (hash(s + name) % 13) / 100), kind)),
        listing('lazada', name, base * 0.88, kind, 'Gadget Corner PH'),
        listing('lazada', name, base * 0.35, kind, 'bigsale_0926'),
      ],
    },
  }
}

const CATALOG: Listing[] = [
  listing('lazada', 'Royal Kludge RK61 Mechanical Keyboard', 1899, 'keyboard'),
  listing('datablitz', 'Redragon K552 Mechanical Keyboard', 1795, 'keyboard'),
  listing('pcworx', 'Rakk Lam-Ang Mechanical Keyboard', 1495, 'keyboard'),
  listing('digitalwalker', 'Keychron C1 Mechanical Keyboard', 2990, 'keyboard'),
  listing('dynaquest', 'Tecware Phantom Mechanical Keyboard', 2195, 'keyboard'),
  listing('lazada', 'RGB Mechanical Keyboard 61 Keys', 649, 'keyboard', 'KeyZone PH'),
  listing('datablitz', 'Razer DeathAdder Essential Gaming Mouse', 1195, 'mouse'),
  listing('pcworx', 'Logitech G102 Gaming Mouse', 895, 'mouse'),
  listing('dynaquest', 'Logitech G304 Wireless Gaming Mouse', 1695, 'mouse'),
  listing('lazada', 'Silent Wireless Gaming Mouse', 259, 'mouse', 'TechBuddy'),
  listing('beyondthebox', 'Anker Soundcore Wireless Earbuds', 1990, 'audio'),
  listing('digitalwalker', 'JBL Wave Buds Wireless Earbuds', 2340, 'audio'),
  listing('lazada', 'Wireless Earbuds with Charging Case', 199, 'audio', 'AudioHub'),
  listing('beyondthebox', 'Anker Zolo 20000mAh Power Bank', 1995, 'battery'),
  listing('datablitz', 'Ugreen 20000mAh Power Bank', 1079, 'battery'),
  listing('lazada', 'Fast Charge Power Bank 30000mAh', 399, 'battery', 'PowerPlus'),
]

function mixed(query: string): SearchResult {
  const words = query.toLowerCase().split(/\s+/)
  return { mode: 'mixed', query, listings: CATALOG.filter(l => words.every(w => l.title.toLowerCase().includes(w))) }
}

export async function searchMock(q: string): Promise<SearchResult> {
  const query = q.trim().replace(/\s+/g, ' ')
  return matched(query) ?? mixed(query)
}
