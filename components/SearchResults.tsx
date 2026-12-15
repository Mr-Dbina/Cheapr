'use client'

import { useState } from 'react'
import { everyStoreFailed, storeProblems } from '@/lib/failures'
import { rankListings } from '@/lib/rank'
import { STORES } from '@/lib/stores'
import type { SearchResult } from '@/lib/types'
import { ExampleChips } from './ExampleChips'
import { MixedResultsGrid } from './MixedResultsGrid'
import { OfficialOnlyToggle } from './OfficialOnlyToggle'
import { PriceComparisonCard } from './PriceComparisonCard'

export function SearchResults({ result }: { result: SearchResult }) {
  const [officialOnly, setOfficialOnly] = useState(true)
  const all = result.mode === 'matched' ? result.cluster.listings : result.listings
  const listings = rankListings(all, officialOnly, result.mode === 'matched')
  const missing = (
    <>
      {result.localOnly?.map(id => <p key={id} className="mt-1 text-sm text-warn">{STORES[id].name} prices are only available when the local server is running.</p>)}
      {result.blocked?.map(id => <p key={id} className="mt-1 text-sm text-warn">{STORES[id].name} blocked this search. Other stores are shown.</p>)}
      {!!result.failed?.length && <p className="mt-1 text-sm text-warn">Could not check {result.failed.map(id => STORES[id].name).join(', ')}. Try again later.</p>}
    </>
  )

  // Every store failed: say so and why, instead of "no products found" (FR-15, FR-17).
  if (everyStoreFailed(result)) {
    return (
      <div className="py-14 text-center">
        <h1 className="text-xl font-semibold break-words">Could not check any store for “{result.query}”</h1>
        <p className="mt-1 text-muted">Every store failed for this search. Try again later.</p>
        <ul className="mt-3">
          {storeProblems(result).map(line => <li key={line} className="mt-1 text-sm text-warn">{line}</li>)}
        </ul>
      </div>
    )
  }

  if (!all.length) {
    return (
      <div className="py-14 text-center">
        <h1 className="text-xl font-semibold break-words">No products found for “{result.query}”</h1>
        <p className="mt-1 text-muted">Check the spelling, or try a brand and model.</p>
        {missing}
        <ExampleChips />
      </div>
    )
  }

  const stores = new Set(listings.map(l => l.store)).size
  return (
    <section>
      <div className="mt-8 mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight break-words">Results for “{result.query}”</h1>
          <p aria-live="polite" className="text-sm text-muted">
            {result.mode === 'matched'
              ? `${listings.length} ${listings.length === 1 ? 'price' : 'prices'} from ${stores} ${stores === 1 ? 'store' : 'stores'}, shipping not included`
              : `${listings.length} ${listings.length === 1 ? 'product' : 'products'}, shipping not included. Add a brand and model to compare one product.`}
          </p>
          {missing}
          {listings.some(l => l.store === 'lazada') && (
            <p className="mt-1 text-sm text-muted">Lazada prices are from search time. Lazada promos may lower them at checkout.</p>
          )}
        </div>
        <OfficialOnlyToggle checked={officialOnly} onChange={setOfficialOnly} />
      </div>
      {!listings.length ? (
        <p className="py-10 text-center text-muted">No official-store results. Turn off the filter to see all sellers.</p>
      ) : result.mode === 'matched' ? (
        <PriceComparisonCard name={result.cluster.name} listings={listings} />
      ) : (
        <MixedResultsGrid listings={listings} />
      )}
    </section>
  )
}
