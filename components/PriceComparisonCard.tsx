import { formatPeso } from '@/lib/format'
import type { RankedListing } from '@/lib/rank'
import { STORES } from '@/lib/stores'
import { ListingTags } from './ListingTags'
import { StoreBadge } from './StoreBadge'

export function PriceComparisonCard({ name, listings }: { name: string; listings: RankedListing[] }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-surface">
      <header className="flex items-center gap-3.5 p-4.5">
        <div aria-hidden className="grid size-16 flex-none place-items-center rounded-xl bg-surface-2 text-3xl">{listings[0]?.emoji}</div>
        <div className="min-w-0">
          <h2 className="text-lg leading-snug font-bold break-words">{name}</h2>
          <p className="text-sm text-muted">Item prices only, shipping not included</p>
        </div>
      </header>
      <ul>
        {listings.map(l => (
          <li
            key={l.id}
            className={`grid grid-cols-[1fr_auto] items-center gap-x-3.5 gap-y-2 border-t border-line px-4.5 py-3.5 sm:grid-cols-[130px_1fr_auto_auto] ${l.cheapest ? 'bg-ok-soft' : ''}`}
          >
            <div><StoreBadge store={l.store} /></div>
            <div className="col-start-1 flex min-w-0 flex-wrap items-center gap-1.5 text-sm sm:col-start-2">
              <span className="font-semibold break-words">{l.seller}</span>
              <ListingTags listing={l} />
            </div>
            <div className="col-start-2 row-span-2 row-start-1 text-right text-xl font-extrabold tabular-nums sm:col-start-3 sm:row-span-1">
              {formatPeso(l.price)}
            </div>
            <a
              href={l.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Go to ${STORES[l.store].name}, ${l.seller} (opens in a new tab)`}
              className={`col-span-2 inline-flex min-h-11 items-center justify-center rounded-[10px] px-3.5 text-sm font-semibold sm:col-span-1 sm:col-start-4 sm:row-start-1 ${l.cheapest ? 'bg-brand-button text-white' : 'border border-line bg-surface hover:border-accent'}`}
            >
              Go to store
            </a>
          </li>
        ))}
      </ul>
    </article>
  )
}
