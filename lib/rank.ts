import type { Listing } from './types'

export interface RankedListing extends Listing {
  tooLow: boolean
  cheapest: boolean
}

const median = (sorted: number[]) => {
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

/**
 * Cheapest first. An unofficial price under 60% of the median official price is
 * flagged, listed last, and can never be the cheapest: it is likely a fake.
 */
export function rankListings(listings: Listing[], officialOnly: boolean): RankedListing[] {
  const officialPrices = listings.filter(l => l.official).map(l => l.price).sort((a, b) => a - b)
  const floor = officialPrices.length ? median(officialPrices) * 0.6 : 0
  return listings
    .filter(l => l.official || !officialOnly)
    .map(l => ({ ...l, tooLow: !l.official && l.price < floor }))
    .sort((a, b) => Number(a.tooLow) - Number(b.tooLow) || a.price - b.price)
    .map((l, i) => ({ ...l, cheapest: i === 0 && !l.tooLow }))
}
