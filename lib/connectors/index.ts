import { MAX_QUERY_LENGTH } from '../query.ts'
import { lazadaConnector } from './lazada.ts'
import { shopifyConnector } from './shopify.ts'
import { SHOPIFY_STORES } from './stores.ts'
import { selectStores } from '../routing.ts'
import type { StoreId } from '../types'
import type { Connector, Listing, SearchAllResult, StoreError } from './types'

const STORE_TIMEOUT_MS = 5000
const CACHE_TTL_MS = 60 * 60 * 1000
const CACHE_MAX = 500

/** One store failing or hanging never affects the others. Failed stores are not cached. */
/** select picks the stores to ask for a query (N3 routing); by default every connector is asked. */
export function createSearchAll(connectors: Connector[], timeoutMs = STORE_TIMEOUT_MS,
  select: (query: string, ids: StoreId[]) => StoreId[] = (_, ids) => ids) {
  // shortcut: in memory, so each server process has its own and a restart clears it. Use Supabase when it is added.
  const cache = new Map<string, { expires: number; listings: Listing[] }>()

  async function searchStore(connector: Connector, query: string): Promise<Listing[]> {
    const key = `${connector.storeId}|${query.toLowerCase()}`
    const hit = cache.get(key)
    if (hit && hit.expires > Date.now()) return hit.listings

    const signal = AbortSignal.timeout(connector.timeoutMs ?? timeoutMs)
    const timedOut = new Promise<never>((_, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true })
    })
    const listings = await Promise.race([connector.search(query, signal), timedOut])
    cache.delete(key)
    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!)
    cache.set(key, { expires: Date.now() + (connector.cacheTtlMs ?? CACHE_TTL_MS), listings })
    return listings
  }

  return async function searchAll(q: string): Promise<SearchAllResult> {
    const query = q.trim().replace(/\s+/g, ' ')
    if (!query || query.length > MAX_QUERY_LENGTH) throw new RangeError(`Query must be 1 to ${MAX_QUERY_LENGTH} characters`)

    const listings: Listing[] = []
    const errors: StoreError[] = []
    const chosen = select(query, connectors.map(c => c.storeId))
    const asked = connectors.filter(c => chosen.includes(c.storeId))
    const settled = await Promise.allSettled(asked.map(c => searchStore(c, query)))
    settled.forEach((r, i) => {
      if (r.status === 'fulfilled') return listings.push(...r.value)
      const e: unknown = r.reason
      const reason = e instanceof Error ? (e.name === 'TimeoutError' ? 'timeout' : e.message) : String(e)
      console.warn(`[${asked[i].storeId}] search failed: ${reason}`)
      errors.push({ storeId: asked[i].storeId, reason, ...(e instanceof Error && e.name === 'BlockedError' && { blocked: true as const }),
        ...(e instanceof Error && e.name === 'LocalOnlyError' && { localOnly: true as const }) })
    })
    return { listings, errors }
  }
}

export const searchAll = createSearchAll([lazadaConnector, ...SHOPIFY_STORES.map(s => shopifyConnector(s))], STORE_TIMEOUT_MS, selectStores)
