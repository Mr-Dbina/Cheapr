// Shown at once while the search page asks the stores, which can take several seconds (FR-17).
export default function Loading() {
  return (
    <div role="status" className="py-14 text-center">
      <p className="text-xl font-semibold">Checking stores…</p>
      <p className="mt-1 text-muted">Lazada and the other stores can take a few seconds.</p>
    </div>
  )
}
