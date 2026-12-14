import type { ReactNode } from 'react'
import type { ProductKind } from '@/lib/types'

const SHAPES: Record<ProductKind, ReactNode> = {
  mouse: <><rect x="6" y="3" width="12" height="18" rx="6" /><path d="M12 7v3" /></>,
  keyboard: <><rect x="2" y="6" width="20" height="12" rx="2" /><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8" /></>,
  gpu: <><path d="M3 4v16M3 7h16a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H3M7 17v3h6v-3" /><circle cx="9" cy="12" r="2" /><circle cx="16" cy="12" r="2" /></>,
  audio: <><path d="M4 14v-2a8 8 0 0 1 16 0v2" /><rect x="3" y="14" width="4" height="6" rx="1.5" /><rect x="17" y="14" width="4" height="6" rx="1.5" /></>,
  battery: <><rect x="2" y="7" width="17" height="10" rx="2" /><path d="M22 11v2M6 10.5v3M10 10.5v3" /></>,
  other: <><path d="M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8" /></>,
}

export function ProductIcon({ kind, className }: { kind: ProductKind; className: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className={className}>
      {SHAPES[kind]}
    </svg>
  )
}
