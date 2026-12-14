import { searchAll } from './connectors/index.ts'
import type { Listing as StoreListing, SearchAllResult } from './connectors/types'
import { BRANDS, searchMock } from './mock-data.ts'
import { STORES } from './stores.ts'
import type { Listing, ProductKind, SearchResult } from './types'

const KINDS: [RegExp, ProductKind][] = [
  [/power ?bank/i, 'battery'],
  [/graphics card|geforce|radeon/i, 'gpu'],
  [/keyboard/i, 'keyboard'],
  [/mouse/i, 'mouse'],
  [/headset|headphone|earbud|earphone|speaker|soundbar/i, 'audio'],
]

// A title with one of these, when the search has none, is another product: "G304 X" is not a G304.
const OTHER_PRODUCT = new Set([
  'x', 'xt', 'ti', 'super', 'superlight', 'hyperspeed', 'pro', 'max', 'plus', 'ultra', 'mini', 'lite', 'se', 'he', 'fe', 'evo', 'duo', 'v2', 'v3', 'v4',
  'for', 'case', 'cover', 'keycap', 'keycaps', 'protector', 'skates', 'bundle', 'combo', '+',
])
// "20000mAh" or "165W" describes a product but does not name one.
const SPEC = /^\d+(\.\d+)?(mah|gb|tb|w|hz|k|mm|inch)$/

const normalize = (s: string) => s.toLowerCase().replace(/[™®©]/g, ' ')
// Hyphens stay, so "Ultra-Portable" is not read as an Ultra model.
const wordsOf = (s: string) => normalize(s).split(/[^a-z0-9.+-]+/).filter(Boolean)
const squash = (s: string) => normalize(s).replace(/[^a-z0-9]+/g, '')
const fullTitle = (l: StoreListing) => (l.brand ? `${l.brand} ${l.title}` : l.title)
const capacity = (l: StoreListing) => normalize(l.title).match(/\b\d+(\.\d+)?\s?(gb|tb|mah)\b/)?.[0].replace(/\s/g, '') ?? ''

/** Listings that are surely the searched product. Empty when unsure: no match is better than a wrong "cheapest". */
export function sameProduct(query: string, listings: StoreListing[]): StoreListing[] {
  const words = wordsOf(query)
  const hasBrand = BRANDS.some(b => ` ${words.join(' ')} `.includes(` ${b.toLowerCase()} `))
  if (!hasBrand || !words.some(w => /\d/.test(w) && !SPEC.test(w))) return []
  const matches = listings.filter(l => {
    const title = new Set(wordsOf(fullTitle(l)))
    return words.every(w => title.has(w)) && ![...title].some(w => OTHER_PRODUCT.has(w) && !words.includes(w))
  })
  return new Set(matches.map(capacity)).size > 1 ? [] : matches
}

function toListing(l: StoreListing): Listing {
  return {
    id: l.url,
    store: l.storeId,
    title: l.variantTitle ? `${l.title} (${l.variantTitle})` : l.title,
    seller: STORES[l.storeId].name,
    price: l.price,
    official: l.official,
    inStock: l.inStock,
    url: l.url,
    kind: KINDS.find(([pattern]) => pattern.test(l.title))?.[1] ?? 'other',
  }
}

export function toResult(query: string, { listings, errors }: SearchAllResult, lazadaSample: Listing[]): SearchResult {
  const failed = errors.map(e => e.storeId)
  const sample = lazadaSample.map(l => ({ ...l, sample: true }))
  const byPrice = (a: StoreListing, b: StoreListing) => Number(b.inStock) - Number(a.inStock) || a.price - b.price

  const matches = sameProduct(query, listings).sort(byPrice)
  if (matches.length) {
    // One row per store: the same product in two colors is not two offers.
    const best = matches.filter((l, i) => matches.findIndex(m => m.storeId === l.storeId) === i)
    return {
      mode: 'matched',
      query,
      failed,
      cluster: { brand: best[0].brand ?? '', name: toListing(best[0]).title, listings: [...best.map(toListing), ...sample] },
    }
  }

  // Stores pad short results with unrelated products, so every searched word must be there.
  const words = wordsOf(query).map(squash)
  const relevant = listings.filter(l => words.every(w => squash(fullTitle(l)).includes(w)))
  return { mode: 'mixed', query, failed, listings: relevant.length ? [...relevant.map(toListing), ...sample] : [] }
}

/** Real prices from the gadget stores. Lazada has no connector yet, so its rows are sample data and marked so. */
export async function search(q: string): Promise<SearchResult> {
  const [stores, mock] = await Promise.all([searchAll(q), searchMock(q)])
  const rows = mock.mode === 'matched' ? mock.cluster.listings : mock.listings
  return toResult(mock.query, stores, rows.filter(l => l.store === 'lazada'))
}
