import { selectStores } from './routing.ts'
import { SHIPPED_STORE_IDS, STORE_IDS, STORES } from './stores.ts'
import type { SearchResult } from './types'

/** No store could be checked, so "no products found" would be wrong (FR-15, FR-17). A store that answered with nothing is not a failure. */
export function everyStoreFailed(result: SearchResult): boolean {
  const missing = new Set([...(result.failed ?? []), ...(result.blocked ?? []), ...(result.localOnly ?? [])])
  // Only the stores routing asked count (N3): a store not asked is not a failure.
  return selectStores(result.query, SHIPPED_STORE_IDS).every(id => missing.has(id))
}

/** One line per store that could not be checked, in store order, saying why. */
export function storeProblems(result: SearchResult): string[] {
  return STORE_IDS.flatMap(id => {
    const name = STORES[id].name
    if (result.blocked?.includes(id)) return [`${name} blocked this search.`]
    if (result.localOnly?.includes(id)) return [`${name} prices are only available when the local server is running.`]
    if (result.failed?.includes(id)) return [`${name} could not be checked: ${result.reasons?.[id] ?? 'unknown error'}.`]
    return []
  })
}

/** Why a search found nothing. Without Lazada (local server only) the stores asked sell few kinds of items, so spelling is not the likely cause. */
export function emptyHint(result: SearchResult): string {
  return result.localOnly?.includes('lazada')
    ? 'No store checked on this link lists this item. Lazada, which sells most items, needs the local server.'
    : 'Check the spelling, or try a brand and model.'
}
