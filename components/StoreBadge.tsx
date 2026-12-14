import { STORES } from '@/lib/stores'
import type { StoreId } from '@/lib/types'

export function StoreBadge({ store }: { store: StoreId }) {
  const { name, color } = STORES[store]
  return (
    <span className="inline-flex items-center gap-2 text-sm font-medium">
      <span aria-hidden style={{ backgroundColor: color }} className="size-2.5 flex-none rounded-[3px] ring-1 ring-text/20" />
      {name}
    </span>
  )
}
