import { setTimeout as sleep } from 'node:timers/promises'
import type { ShopifyStore } from './stores'
import type { Connector, Listing } from './types'

const USER_AGENT = 'CheaprBot/0.1 (price comparison; low volume)'
const REQUEST_GAP_MS = 1000
// Each lookup costs a second, and the whole store has five.
const MAX_VARIANT_LOOKUPS = 2
const VARIANT_BUDGET_MS = 3500
// Where a store sends a visitor it refuses: its login page, its password page, or Shopify's bot challenge.
const BLOCK_PATH = /^\/(account\/login|password|challenge)(\/|$)/

/** searchAll reports an error with this name as blocked (FR-14). */
class BlockedError extends Error {
  name = 'BlockedError'
}

type Json = Record<string, unknown>
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)
const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)

interface Parsed {
  listing: Listing
  hasPriceRange: boolean
}

/** Throws when the response is not the shape we know, so the store fails with a clear reason. */
export function parseSuggest(body: unknown, store: ShopifyStore, lastChecked: string): Parsed[] {
  const resources = isObject(body) ? body.resources : null
  const results = isObject(resources) ? resources.results : null
  const products = isObject(results) ? results.products : null
  if (!Array.isArray(products)) throw new Error('unexpected response')

  const byUrl = new Map<string, Parsed>()
  for (const p of products as unknown[]) {
    if (!isObject(p)) throw new Error('unexpected response')
    const title = text(p.title)
    const path = text(p.url)
    if (!title || !path || typeof p.available !== 'boolean') throw new Error('unexpected response')
    const price = Number(p.price_min ?? p.price)
    if (!(price > 0)) {
      console.warn(`[${store.storeId}] dropped, no usable price: ${title}`)
      continue
    }
    const { origin, pathname } = new URL(path, store.origin)
    if (origin !== store.origin) throw new Error('unexpected response')
    const url = origin + pathname
    if (byUrl.has(url)) continue
    const vendor = text(p.vendor)
    byUrl.set(url, {
      hasPriceRange: Number(p.price_max) > price,
      listing: {
        storeId: store.storeId,
        title,
        brand: vendor && !store.notBrands?.includes(vendor) ? vendor : null,
        model: null,
        variantTitle: null,
        url,
        imageUrl: text(p.image) ?? undefined,
        price,
        ...(Number(p.price_max) > price && { priceFrom: true as const }),
        currency: 'PHP',
        inStock: p.available,
        official: true,
        lastChecked,
      },
    })
  }
  return [...byUrl.values()]
}

/** The lowest variant you can buy, or the lowest of all when everything is sold out. */
export function lowestVariant(body: unknown): { price: number; variantTitle: string | null } | null {
  if (!isObject(body) || !Array.isArray(body.variants)) return null
  const variants = (body.variants as unknown[])
    .filter(isObject)
    // This endpoint gives prices in centavos.
    .map(v => ({ price: Number(v.price) / 100, variantTitle: text(v.title), available: v.available === true }))
    .filter(v => v.price > 0)
    .sort((a, b) => Number(b.available) - Number(a.available) || a.price - b.price)
  return variants.length ? { price: variants[0].price, variantTitle: variants[0].variantTitle } : null
}

export function shopifyConnector(store: ShopifyStore, gapMs = REQUEST_GAP_MS): Connector {
  // shortcut: the 1 request per second limit is per server process, move it to the database when there are several.
  let nextSlot = 0

  async function getJson(path: string, signal: AbortSignal): Promise<unknown> {
    signal.throwIfAborted()
    const now = Date.now()
    const slot = Math.max(now, nextSlot)
    nextSlot = slot + gapMs
    await sleep(slot - now, undefined, { signal })
    const res = await fetch(store.origin + path, {
      signal,
      cache: 'no-store',
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    })
    // A refusal stops this store's search at once: no retry, no workaround (FR-14).
    const finalPath = res.url ? new URL(res.url).pathname : ''
    if (res.status === 403 || res.headers.get('cf-mitigated') === 'challenge' || BLOCK_PATH.test(finalPath)
      || (res.ok && /html/i.test(res.headers.get('content-type') ?? ''))) {
      throw new BlockedError(`${store.storeId} blocked this search: ${res.status === 403 ? 'http 403' : `a page instead of JSON (${finalPath || 'html'})`}`)
    }
    if (!res.ok) throw new Error(`http ${res.status}`)
    // The body has no currency. Prices are only known to be PHP on the Philippine storefront.
    const locale = res.headers.get('content-language')
    if (locale && !/-PH$/i.test(locale)) throw new Error(`not the PH storefront (${locale})`)
    return res.json()
  }

  return {
    storeId: store.storeId,
    async search(query, signal) {
      const stop = new AbortController()
      const variantSignal = AbortSignal.any([signal, AbortSignal.timeout(VARIANT_BUDGET_MS), stop.signal])
      const params = new URLSearchParams({ q: query, 'resources[type]': 'product', 'resources[limit]': '10' })
      const body = await getJson(`/search/suggest.json?${params}`, signal)
      const parsed = parseSuggest(body, store, new Date().toISOString())

      const ranged = parsed.filter(p => p.hasPriceRange).slice(0, MAX_VARIANT_LOOKUPS)
      await Promise.all(ranged.map(async ({ listing }) => {
        try {
          Object.assign(listing, lowestVariant(await getJson(new URL(listing.url).pathname + '.js', variantSignal)))
        } catch (e) {
          // A block stops the whole store, including lookups still waiting for their turn.
          if (e instanceof BlockedError) { stop.abort(e); throw e }
          // The listing still has its lowest price; only the variant name is missing.
          console.warn(`[${store.storeId}] no variant details for ${listing.url}: ${e instanceof Error ? e.message : e}`)
        }
      }))
      return parsed.map(p => p.listing)
    },
  }
}
