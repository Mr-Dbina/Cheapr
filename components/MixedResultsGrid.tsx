import { formatPeso } from '@/lib/format'
import type { RankedListing } from '@/lib/rank'
import { STORES } from '@/lib/stores'
import { ListingTags } from './ListingTags'
import { From, StoreLink } from './PriceComparisonCard'
import { ProductIcon } from './ProductIcon'
import { StoreBadge } from './StoreBadge'

// These are different products, so the top card says "lowest price in these results", never "cheapest".
/** `listings` comes from rankListings: in-stock prices first, lowest first. */
export function MixedResultsGrid({ listings }: { listings: RankedListing[] }) {
  const lowest = listings[0]?.comparable ? listings[0] : undefined
  const rest = lowest ? listings.slice(1) : listings
  return (
    <>
      {lowest && (
        <article className="mb-4 flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <div className="grid size-14 flex-none place-items-center rounded-xl bg-surface-2 text-muted">
              <ProductIcon kind={lowest.kind} className="size-7" />
            </div>
            <div className="min-w-0">
              <p className="text-sm text-muted">Lowest price in these results</p>
              <h2 className="leading-snug font-medium break-words">{lowest.title}</h2>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                <StoreBadge store={lowest.store} />
                {lowest.seller !== STORES[lowest.store].name && <span className="text-sm break-words text-muted">{lowest.seller}</span>}
                <ListingTags listing={lowest} />
              </div>
            </div>
          </div>
          <div className="flex flex-none flex-col gap-3 sm:items-end">
            <p className="text-4xl font-semibold tracking-tight tabular-nums">{lowest.priceFrom && <From />}{formatPeso(lowest.price)}</p>
            <StoreLink listing={lowest} className="w-full bg-accent text-accent-ink hover:opacity-90 sm:w-auto sm:px-8" />
          </div>
        </article>
      )}
      {rest.length > 0 && (
        <>
          {lowest && <h2 className="mb-3 font-medium">More results, lowest price first. These are different products: compare the names.</h2>}
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {rest.map(l => (
              <li key={l.id}>
                <a
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-full flex-col gap-2 rounded-2xl border border-line bg-surface p-3 transition-colors hover:border-accent"
                >
                  <div className="grid h-28 place-items-center rounded-lg bg-surface-2 text-muted">
                    <ProductIcon kind={l.kind} className="size-10" />
                  </div>
                  <h2 className="text-sm leading-snug font-medium break-words">{l.title}</h2>
                  <p className="text-xl font-semibold tabular-nums">{l.priceFrom && <From />}{formatPeso(l.price)}</p>
                  <StoreBadge store={l.store} />
                  {l.seller !== STORES[l.store].name && <p className="text-sm break-words text-muted">{l.seller}</p>}
                  <div className="flex flex-wrap gap-1 empty:hidden"><ListingTags listing={l} /></div>
                  <span className="sr-only">Opens in a new tab</span>
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
