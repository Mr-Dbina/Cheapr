import { formatPeso } from '@/lib/format'
import type { RankedListing } from '@/lib/rank'
import { ListingTags } from './ListingTags'
import { StoreBadge } from './StoreBadge'

export function MixedResultsGrid({ listings }: { listings: RankedListing[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-4">
      {listings.map(l => (
        <li key={l.id}>
          <a
            href={l.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-full flex-col gap-1.5 rounded-2xl border border-line bg-surface p-3 hover:border-accent"
          >
            <div aria-hidden className="grid h-28 place-items-center rounded-xl bg-surface-2 text-4xl">{l.emoji}</div>
            <div className="flex flex-wrap items-center gap-1.5">
              <StoreBadge store={l.store} />
              {/* These are different products, so "Cheapest" would mislead here. */}
              <ListingTags listing={{ ...l, cheapest: false }} />
            </div>
            <h2 className="text-sm leading-snug font-semibold break-words">{l.title}</h2>
            <p className="text-xs text-muted">{l.seller}</p>
            <p className="mt-auto text-lg font-extrabold tabular-nums">{formatPeso(l.price)}</p>
            <span className="sr-only">Opens in a new tab</span>
          </a>
        </li>
      ))}
    </ul>
  )
}
