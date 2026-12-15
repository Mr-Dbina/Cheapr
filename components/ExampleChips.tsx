import Link from 'next/link'

const EXAMPLES = [
  { query: 'rice cooker Hanabishi' },
  { query: 'Logitech G304' },
  { query: 'oversized shirt', note: '(broad)' },
  { query: 'sunscreen', note: '(broad)' },
]

export function ExampleChips() {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-sm">
      <span className="text-muted">Try:</span>
      {EXAMPLES.map(({ query, note }) => (
        <Link key={query} href={`/search?q=${encodeURIComponent(query)}`} className="inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-4 transition-colors hover:border-accent">
          {query} {note}
        </Link>
      ))}
    </div>
  )
}
