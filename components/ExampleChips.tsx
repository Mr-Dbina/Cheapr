import Link from 'next/link'

const EXAMPLES = [
  { query: 'Logitech G304' },
  { query: 'Keychron K2' },
  { query: 'RTX 4060' },
  { query: 'mechanical keyboard', note: '(broad)' },
]

export function ExampleChips() {
  return (
    <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2 text-sm">
      <span className="text-muted">Try:</span>
      {EXAMPLES.map(({ query, note }) => (
        <Link key={query} href={`/search?q=${encodeURIComponent(query)}`} className="inline-flex min-h-11 items-center rounded-full border border-line px-3.5 hover:border-accent">
          {query} {note}
        </Link>
      ))}
    </div>
  )
}
