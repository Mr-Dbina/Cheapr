import { STORES } from '@/lib/stores'
import type { StoreId } from '@/lib/types'

export function StoreBadge({ store }: { store: StoreId }) {
  const { name, color } = STORES[store]
  return (
    <span style={{ backgroundColor: color }} className="inline-block rounded-[7px] px-2.5 py-0.5 text-xs font-bold whitespace-nowrap text-white">
      {name}
    </span>
  )
}
