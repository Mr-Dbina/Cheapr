import { searchAll } from './connectors/index.ts'
import type { Listing as StoreListing, SearchAllResult } from './connectors/types'
import { SHIPPED_STORE_IDS, STORES } from './stores.ts'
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
const rawWordsOf = (s: string) => s.replace(/[™®©]/g, ' ').split(/[^A-Za-z0-9.+-]+/).filter(Boolean)

/**
 * A code without digits ("HHRCFS") is a model when it has 4+ letters, is typed in capitals or next to the brand,
 * and 2+ titles write it in capitals. Ordinary words ("Shirt", "Classic") are not written that way, so they never count.
 * The capitals must also be most titles that name the word: a category noun ("Shampoo", "Mouse") sits in nearly every title
 * and only a few sellers shout it, while a model code is written in capitals wherever it appears.
 */
function isLetterModel(query: string, i: number, brandWords: Set<string>, listings: StoreListing[]): boolean {
  const raw = rawWordsOf(query)
  const w = raw[i]
  if (!/^[A-Za-z]{4,}$/.test(w) || brandWords.has(w.toLowerCase())) return false
  const nextToBrand = [raw[i - 1], raw[i + 1]].some(n => n && brandWords.has(n.toLowerCase()))
  if (w !== w.toUpperCase() && !nextToBrand) return false
  const code = w.toUpperCase()
  // A title in all capitals writes every word that way, so it says nothing.
  const mixedCase = listings.filter(l => /[a-z]/.test(l.title)).map(l => rawWordsOf(fullTitle(l)))
  const inCapitals = mixedCase.filter(t => t.includes(code)).length
  const naming = mixedCase.filter(t => t.some(x => x.toUpperCase() === code)).length
  return inCapitals >= 2 && inCapitals * 2 > naming
}

// A code with internal hyphens is one token: "wh-ch520" compares as "whch520", family "whch".
const joinHyphens = (w: string) => w.replace(/-/g, '')

/**
 * The model codes a search names, as family and number: "rk61" is family "rk", number "61". A code of digits only takes the
 * word before it as its family, so "go 4" is family "go", number "4".
 */
function modelCodes(words: string[]): { family: string; num: string }[] {
  return words.flatMap((w, i) => {
    if (!/\d/.test(w) || SPEC.test(w)) return []
    const m = joinHyphens(w).match(/^([a-z]+)(\d[a-z0-9.]*)$/)
    if (m) return [{ family: m[1], num: m[2] }]
    return /^\d/.test(w) && /^[a-z]+$/.test(words[i - 1] ?? '') ? [{ family: words[i - 1], num: w }] : []
  })
}

/** A title naming a second model of the same family ("RK61 RK71", "Go 4 / Go 5", "WH-CH520 / WH-CH530") may be priced for either one. */
function namesOtherModel(title: string[], codes: { family: string; num: string }[]): boolean {
  return codes.some(({ family, num }) => title.some((w, j) => {
    const other = joinHyphens(w).match(new RegExp(`^${family}(\\d[a-z0-9.]*)$`))?.[1] ?? (w === family && /^\d/.test(title[j + 1] ?? '') ? title[j + 1] : null)
    return other !== null && other !== num
  }))
}

// Sub-model names that are also plain features ("Active Noise Cancellation", "All-day Play"), so they count only right after the code.
const SUB_MODEL = new Set(['play', 'active'])

/** "Buds 6 Play" and "Buds 6 Active" are other products than the Buds 6. */
function namesSubModel(title: string[], words: string[], codes: { family: string; num: string }[]): boolean {
  return codes.some(({ family, num }) => title.some((w, j) => {
    const after = joinHyphens(w) === family + num ? j + 1 : w === family && title[j + 1] === num ? j + 2 : -1
    return after > 0 && SUB_MODEL.has(title[after] ?? '') && !words.includes(title[after])
  }))
}

/** "Vitality Edition" or "Youth Edition" names an edition the search did not ask for: another product, or unsure (FR-9). */
const namesOtherEdition = (title: string[], words: string[]) => title.some((w, j) => w === 'edition' && j > 0 && !words.includes(title[j - 1]))

// Connection types, one closed family in two sides (P-21). Add a word only with a test. A Bluetooth product is wireless, so
// those two never conflict; a cable title and a wireless title do ("Ultimate 2C Wired" and "Ultimate 2C Bluetooth").
const CONNECTIVITY = new Map([['wired', 'cable'], ['usb', 'cable'], ['wireless', 'wireless'], ['bluetooth', 'wireless'], ['2.4g', 'wireless']])

/**
 * Cable titles and wireless titles are not grouped together. A title naming one side only has that side; both (a tri-mode
 * keyboard) or neither has none and stays. The side with a strict majority stays; with no majority nothing is grouped (FR-9).
 * A searched connection word is in every title, so those titles get that side or none and never conflict.
 */
function splitConnectivity(matches: StoreListing[]): StoreListing[] {
  const sides = matches.map(l => {
    const s = new Set(wordsOf(fullTitle(l)).flatMap(w => CONNECTIVITY.get(w) ?? []))
    return s.size === 1 ? [...s][0] : null
  })
  const cable = sides.filter(s => s === 'cable').length
  const wireless = sides.filter(s => s === 'wireless').length
  if (!cable || !wireless) return matches
  if (cable === wireless) return []
  const keep = cable > wireless ? 'cable' : 'wireless'
  return matches.filter((_, i) => sides[i] === keep || sides[i] === null)
}

// Version-count words, one closed family (P-24): "Tri-Mode" and "Dual Mode" are two versions at two prices. Add a word only with a
// test. A count counts only on "mode" ("Dual Mode", "dual-mode", "3-Mode", "Trimode"), so "Dual Microphones" names no version.
const VERSION_COUNT = new Map([['single', '1'], ['dual', '2'], ['two', '2'], ['tri', '3'], ['triple', '3'], ['three', '3'], ['quad', '4'], ['four', '4']])
const countOf = (w: string) => VERSION_COUNT.get(w) ?? (/^[1-4]$/.test(w) ? w : undefined)

/**
 * Titles naming different version counts are not grouped together. A title naming one count has that version; none, or two
 * counts, has none and stays. Tri-mode titles often name every connection mode too, so only these words are compared here.
 * The count with a strict majority stays; with no majority nothing is grouped (FR-9). A searched count is in every title.
 */
const splitVersionCount = (matches: StoreListing[]) => keepMajority(matches, matches.map(l => {
  const words = wordsOf(fullTitle(l))
  const s = new Set(words.flatMap((w, i) => {
    const joined = w.match(/^([a-z0-9]+?)-?modes?$/)?.[1]
    const c = joined ? countOf(joined) : /^modes?$/.test(words[i + 1] ?? '') ? countOf(w) : undefined
    return c ? [c] : []
  }))
  return s.size === 1 ? [...s][0] : null
}))

/** Keeps the label with a strict majority of the labelled titles, plus the titles with no label; no majority groups nothing (FR-9). */
function keepMajority(matches: StoreListing[], labels: (string | null)[]): StoreListing[] {
  const counts = new Map<string, number>()
  labels.forEach(v => v && counts.set(v, (counts.get(v) ?? 0) + 1))
  if (counts.size < 2) return matches
  const named = labels.filter(Boolean).length
  const keep = [...counts].find(([, n]) => n * 2 > named)?.[0]
  return keep ? matches.filter((_, i) => labels[i] === keep || labels[i] === null) : []
}

// Size units, one closed family (P-25): a 1.4L and a 10L cooker are two products. Add a unit only with a test. Not "g": "2.4G" is wireless.
const SIZE_UNIT = new Map([['l', 'l'], ['ltr', 'l'], ['liter', 'l'], ['liters', 'l'], ['litre', 'l'], ['litres', 'l'], ['ml', 'ml'], ['kg', 'kg']])

/**
 * Titles naming different sizes are not grouped together. "1.8L" and "1.8 Liters" are one size. A title naming several sizes
 * ("in 7 Sizes", "1.4L / 1.8L") is priced for one of them, so it is its own label. No size: no label, the title stays.
 */
const splitSize = (matches: StoreListing[]) => keepMajority(matches, matches.map(l => {
  const words = wordsOf(fullTitle(l))
  if (words.includes('sizes')) return 'several'
  const s = new Set(words.flatMap((w, i) => {
    const [, n, unit] = w.match(/^(\d+(?:\.\d+)?)([a-z]+)$/) ?? (/^\d+(\.\d+)?$/.test(w) ? [w, w, words[i + 1] ?? ''] : [])
    return n && SIZE_UNIT.has(unit) ? [`${Number(n)}${SIZE_UNIT.get(unit)}`] : []
  }))
  return s.size > 1 ? 'several' : s.size ? [...s][0] : null
}))

/**
 * Titles naming different part numbers ("A1614", "A1611H11": 1 or 2 letters, then 3+ digits) are different versions (P-26).
 * Letters after the number are a SKU suffix, so "A1611H11" is "A1611". The searched code written another way ("CH520" for
 * "WH-CH520") is not a part number: its digits are the searched number. A title naming two part numbers is its own label.
 */
const splitPartNumber = (matches: StoreListing[], codes: { num: string }[]) => keepMajority(matches, matches.map(l => {
  const s = new Set(wordsOf(fullTitle(l)).flatMap(w => {
    const part = joinHyphens(w).match(/^([a-z]{1,2})(\d{3,})[a-z0-9]*$/)
    return part && !codes.some(c => c.num === part[2]) ? [part[1] + part[2]] : []
  }))
  return s.size > 1 ? 'several' : s.size ? [...s][0] : null
}))

const capacity = (l: StoreListing) => normalize(l.title).match(/\b\d+(\.\d+)?\s?(gb|tb|mah)\b/)?.[0].replace(/\s/g, '') ?? ''

/** Listings that are surely the searched product. Empty when unsure: no match is better than a wrong "cheapest". */
export function sameProduct(query: string, listings: StoreListing[]): StoreListing[] {
  const words = wordsOf(query)
  // Any item: the brand list is the brands the stores returned, so "Hanabishi" counts once a store names it.
  const brands = new Set(listings.flatMap(l => (l.brand ? [wordsOf(l.brand).join(' ')] : [])))
  const hasBrand = [...brands].some(b => ` ${words.join(' ')} `.includes(` ${b} `))
  const brandWords = new Set([...brands].flatMap(b => b.split(' ')))
  if (!hasBrand || !words.some((w, i) => (/\d/.test(w) && !SPEC.test(w)) || isLetterModel(query, i, brandWords, listings))) return []
  const codes = modelCodes(words)
  const matches = splitPartNumber(splitSize(splitVersionCount(splitConnectivity(listings.filter(l => {
    const ordered = wordsOf(fullTitle(l))
    const title = new Set(ordered)
    // "power bank" is in a title that writes "Powerbank": two adjacent searched words joined equal one title word.
    // Words only, not codes: "Go 4" written "GO4" is a code spelling question, outside this rule.
    const joined = (a?: string, b?: string) => !!a && !!b && /^[a-z]+$/.test(a + b) && title.has(a + b)
    const has = (w: string, i: number) => title.has(w) || joined(w, words[i + 1]) || joined(words[i - 1], w)
    return words.every(has) && ![...title].some(w => OTHER_PRODUCT.has(w) && !words.includes(w)) && !namesOtherModel(ordered, codes) && !namesOtherEdition(ordered, words)
      && !namesSubModel(ordered, words, codes)
  })))), codes)
  return new Set(matches.map(capacity)).size > 1 ? [] : matches
}

function toListing(l: StoreListing): Listing {
  return {
    id: l.url,
    store: l.storeId,
    title: l.variantTitle ? `${l.title} (${l.variantTitle})` : l.title,
    seller: STORES[l.storeId].name,
    price: l.price,
    ...(l.priceFrom && { priceFrom: true }),
    ...(l.variantTitle && { variant: l.variantTitle }),
    official: l.official,
    inStock: l.inStock,
    url: l.url,
    kind: KINDS.find(([pattern]) => pattern.test(l.title))?.[1] ?? 'other',
  }
}

export function toResult(query: string, { listings, errors }: SearchAllResult): SearchResult {
  const failed = errors.filter(e => !e.blocked && !e.localOnly).map(e => e.storeId)
  const blocked = errors.filter(e => e.blocked).map(e => e.storeId)
  const localOnly = errors.filter(e => e.localOnly).map(e => e.storeId)
  const reasons = Object.fromEntries(errors.filter(e => !e.blocked && !e.localOnly).map(e => [e.storeId, e.reason]))
  const byPrice = (a: StoreListing, b: StoreListing) => Number(b.inStock) - Number(a.inStock) || a.price - b.price

  const matches = sameProduct(query, listings).sort(byPrice)
  if (matches.length) {
    // One row per store, the same product in two colors is not two offers. Lazada keeps an official and an unverified row,
    // so a cheap unverified seller never hides the LazMall price.
    const best = matches.filter((l, i) => matches.findIndex(m => m.storeId === l.storeId && m.official === l.official) === i)
    return {
      mode: 'matched',
      query,
      failed,
      blocked,
      localOnly,
      reasons,
      cluster: { brand: best[0].brand ?? '', name: toListing(best[0]).title, listings: best.map(toListing) },
    }
  }

  // Stores pad short results with unrelated products, so every searched word must be there.
  const words = wordsOf(query).map(squash)
  const relevant = listings.filter(l => words.every(w => squash(fullTitle(l)).includes(w)))
  return { mode: 'mixed', query, failed, blocked, localOnly, reasons, listings: relevant.map(toListing) }
}

/** Live results keep shipped stores only (FR-6). Saved fixtures are scored as saved, without this gate. */
export const shippedOnly = ({ listings, errors }: SearchAllResult): SearchAllResult => ({
  listings: listings.filter(l => SHIPPED_STORE_IDS.includes(l.storeId)),
  errors: errors.filter(e => SHIPPED_STORE_IDS.includes(e.storeId)),
})

/** Real prices from Lazada and the shipped Shopify stores. */
export async function search(q: string): Promise<SearchResult> {
  return toResult(q.trim().replace(/\s+/g, ' '), shippedOnly(await searchAll(q)))
}
