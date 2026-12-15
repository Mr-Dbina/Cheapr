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
 * Cheapest first. In a grouped card (one product), an unofficial price under 50% of the median of
 * the other listings in the group is flagged, listed last, and can never be the cheapest: it is likely
 * a fake (FR-11). The mixed grid holds different products, so nothing there is flagged (P-10).
 * Sold-out prices also come after the real offers and never win.
 */
export function rankListings(listings: Listing[], officialOnly: boolean, grouped = true): RankedListing[] {
  const othersMedian = (i: number) => {
    const others = listings.filter((_, j) => j !== i).map(l => l.price).sort((a, b) => a - b)
    return others.length ? median(others) : 0
  }
  return listings
    .map((l, i) => {
      const tooLow = grouped && !l.official && l.price < othersMedian(i) * 0.5
      return { ...l, tooLow, comparable: !tooLow && l.inStock !== false }
    })
    .filter(l => l.official || !officialOnly)
    .sort((a, b) =>
      Number(b.comparable) - Number(a.comparable)
      || Number(a.tooLow) - Number(b.tooLow)
      || a.price - b.price)
    .map((l, i) => ({ ...l, cheapest: i === 0 && l.comparable }))
}
