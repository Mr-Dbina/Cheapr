import type { RankedListing } from '@/lib/rank'

export function ListingTags({ listing }: { listing: RankedListing }) {
  const tag = 'inline-block rounded-md px-1.5 py-0.5 text-xs font-semibold'
  return (
    <>
      {listing.cheapest && <span className={`${tag} bg-ok text-ok-ink`}>Cheapest</span>}
      {!listing.official && <span className={`${tag} bg-surface-2 text-warn`}>Unverified</span>}
      {listing.tooLow && <span className={`${tag} bg-surface-2 text-warn`}>Price looks too low</span>}
    </>
  )
}
