'use client' // Error boundaries must be Client Components.

// The page could not be built at all, for example an unexpected server error. Store failures do not land here (FR-17).
export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert" className="py-14 text-center">
      <h1 className="text-xl font-semibold">Something went wrong with this search</h1>
      <p className="mt-1 text-muted">The page could not load. Try again, or search for something else.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-5 min-h-11 cursor-pointer rounded-[10px] bg-accent px-6 font-semibold text-accent-ink transition-opacity hover:opacity-90"
      >
        Try again
      </button>
    </div>
  )
}
