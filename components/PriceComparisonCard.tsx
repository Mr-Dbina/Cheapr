import { formatPeso } from '@/lib/format'
import type { RankedListing } from '@/lib/rank'
import { STORES } from '@/lib/stores'
import { ListingTags } from './ListingTags'
import { ProductIcon } from './ProductIcon'
import { StoreBadge } from './StoreBadge'

/** `listings` comes from rankListings and is not empty. The first one is the cheapest, unless nothing can be bought now. */
export function PriceComparisonCard({ name, listings }: { name: string; listings: RankedListing[] }) {
  const [best, ...others] = listings
  // Fake-looking and sold-out prices must not affect the savings shown.
  const saving = Math.max(best.price, ...listings.filter(l => l.comparable).map(l => l.price)) - best.price

  return (
    <div className="grid items-start gap-4 md:grid-cols-[320px_1fr] lg:grid-cols-[360px_1fr]">
      <article className="rounded-2xl border border-line bg-surface p-5">
        <div className="flex items-center gap-4">
          <div className="grid size-14 flex-none place-items-center rounded-xl bg-surface-2 text-muted">
            <ProductIcon kind={best.kind} className="size-7" />
          </div>
          <h2 className="min-w-0 leading-snug font-medium break-words">{name}</h2>
        </div>
        <p className="mt-6 text-sm text-muted">{best.cheapest ? 'Cheapest price' : 'Lowest listed price'}</p>
        <p className="mt-1 text-5xl font-semibold tracking-tight tabular-nums">{best.priceFrom && <From />}{formatPeso(best.price)}</p>
        {saving > 0 && <p className="mt-2 text-sm font-medium text-ok">{formatPeso(saving)} less than the highest price here</p>}
        <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <StoreBadge store={best.store} />
          <Seller listing={best} />
          <ListingTags listing={best} />
        </div>
        <StoreLink listing={best} className="mt-4 w-full bg-accent text-accent-ink hover:opacity-90" />
      </article>

      {others.length > 0 && (
        <section aria-labelledby="others" className="rounded-2xl border border-line bg-surface">
          <h2 id="others" className="px-5 pt-5 pb-3 font-medium">Other prices</h2>
          <ul>
            {others.map(l => (
              <li key={l.id} className="flex items-center gap-3 border-t border-line px-5 py-3 sm:gap-5">
                <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                  <StoreBadge store={l.store} />
                  <Seller listing={l} />
                  <div className="flex flex-wrap gap-1 empty:hidden"><ListingTags listing={l} /></div>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-lg font-semibold">{l.priceFrom && <From />}{formatPeso(l.price)}</p>
                  {l.variant && <p className="text-sm break-words text-muted">{l.variant}</p>}
                  {l.comparable && l.price > best.price && <p className="text-sm text-muted">{formatPeso(l.price - best.price)} more</p>}
                </div>
                <StoreLink listing={l} className="border border-line hover:border-accent" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

/** Other sizes or variants cost more. */
export function From() {
  return <span className="mr-1 align-baseline text-sm font-normal text-muted">from</span>
}

/** Shown only when it adds something: a store selling its own stock would repeat its name. */
function Seller({ listing }: { listing: RankedListing }) {
  if (listing.seller === STORES[listing.store].name) return null
  return <span className="max-w-full text-sm break-words text-muted">{listing.seller}</span>
}

export function StoreLink({ listing, className }: { listing: RankedListing; className: string }) {
  return (
    <a
      href={listing.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Go to store: ${STORES[listing.store].name}, ${listing.seller} (opens in a new tab)`}
      className={`inline-flex min-h-11 flex-none items-center justify-center rounded-[10px] px-4 text-sm font-medium transition ${className}`}
    >
      Go to store
    </a>
  )
}
