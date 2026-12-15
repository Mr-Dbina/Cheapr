import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { SearchBar } from '@/components/SearchBar'
import { NewPrices } from '@/components/NewPrices'
import { SearchResults } from '@/components/SearchResults'
import { newestResult, releaseB } from '@/lib/db'
import { MAX_QUERY_LENGTH } from '@/lib/query'
import { ageText, isFresh, queryKey } from '@/lib/release-b'
import { search, toResult } from '@/lib/search'

// Lazada is read with Playwright, which needs Node.
export const runtime = 'nodejs'

type Props = { searchParams: Promise<{ q?: string | string[] }> }

async function readQuery(searchParams: Props['searchParams']) {
  const { q } = await searchParams
  return (Array.isArray(q) ? q[0] : q ?? '').trim().slice(0, MAX_QUERY_LENGTH)
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return { title: (await readQuery(searchParams)) || 'Search' }
}

export default async function SearchPage({ searchParams }: Props) {
  const query = await readQuery(searchParams)
  if (!query) redirect('/')
  if (releaseB()) return <SavedSearch query={query} />
  const result = await search(query)
  return (
    <div className="pt-2 pb-16">
      <SearchBar key={query} defaultValue={query} />
      <SearchResults result={result} />
    </div>
  )
}

// Release B (FR-18, FR-19, FR-21): the site never searches the stores. It shows the newest saved result to everyone, and asks
// the worker for new prices when that result is 6 hours old or missing.
async function SavedSearch({ query }: { query: string }) {
  const saved = await newestResult(queryKey(query))
  const fresh = !!saved && isFresh(saved.createdAt)
  return (
    <div className="pt-2 pb-16">
      <SearchBar key={query} defaultValue={query} />
      {saved && <p className="mt-3 text-sm text-muted">Prices saved {ageText(saved.createdAt)}.</p>}
      {!fresh && <NewPrices key={query} query={query} hasSaved={!!saved} />}
      {saved && <SearchResults result={toResult(query, saved)} />}
    </div>
  )
}

