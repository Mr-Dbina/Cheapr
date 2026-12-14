import type { RankedListing } from '@/lib/rank'

export function ListingTags({ listing }: { listing: RankedListing }) {
  const tag = 'inline-block rounded-md bg-surface-2 px-2 py-0.5 text-xs font-medium text-warn'
  return (
    <>
      {listing.sample && <span className={tag}>Sample price</span>}
      {listing.inStock === false && <span className={tag}>Sold out</span>}
      {!listing.official && <span className={tag}>Unverified</span>}
      {listing.tooLow && <span className={tag}>Price looks too low</span>}
    </>
  )
}
