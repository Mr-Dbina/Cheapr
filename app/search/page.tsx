import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { SearchBar } from '@/components/SearchBar'
import { SearchResults } from '@/components/SearchResults'
import { MAX_QUERY_LENGTH } from '@/lib/query'
import { search } from '@/lib/search'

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
  const result = await search(query)
  return (
    <div className="pt-2 pb-16">
      <SearchBar key={query} defaultValue={query} />
      <SearchResults result={result} />
    </div>
  )
}
