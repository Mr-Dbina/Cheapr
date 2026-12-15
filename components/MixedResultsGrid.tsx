import { formatPeso } from '@/lib/format'
import type { RankedListing } from '@/lib/rank'
import { STORES } from '@/lib/stores'
import { ListingTags } from './ListingTags'
import { From } from './PriceComparisonCard'
import { ProductIcon } from './ProductIcon'
import { StoreBadge } from './StoreBadge'

// These are different products, so nothing here is called "cheapest".
export function MixedResultsGrid({ listings }: { listings: RankedListing[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {listings.map(l => (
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
  )
}
