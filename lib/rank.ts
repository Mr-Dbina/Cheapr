import type { Listing } from './types'

export interface RankedListing extends Listing {
  tooLow: boolean
  /** A real offer you can buy now. Only these count for "cheapest" and for price differences. */
  comparable: boolean
  cheapest: boolean
}

const median = (sorted: number[]) => {
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

/**
 * Cheapest first. An unofficial price under 60% of the median official price is
 * flagged, listed last, and can never be the cheapest: it is likely a fake.
 * Sold-out and sample prices also come after the real offers and never win.
 */
export function rankListings(listings: Listing[], officialOnly: boolean): RankedListing[] {
  const officialPrices = listings.filter(l => l.official && !l.sample).map(l => l.price).sort((a, b) => a - b)
  const floor = officialPrices.length ? median(officialPrices) * 0.6 : 0
  return listings
    .filter(l => l.official || !officialOnly)
    .map(l => {
      const tooLow = !l.official && l.price < floor
      return { ...l, tooLow, comparable: !tooLow && !l.sample && l.inStock !== false }
    })
    .sort((a, b) =>
      Number(b.comparable) - Number(a.comparable)
      || Number(a.sample ?? false) - Number(b.sample ?? false)
      || Number(a.tooLow) - Number(b.tooLow)
      || a.price - b.price)
    .map((l, i) => ({ ...l, cheapest: i === 0 && l.comparable }))
}
