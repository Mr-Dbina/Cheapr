import type { StoreId } from '../types'

export interface Listing {
  storeId: StoreId
  title: string
  /** null when the store does not give one. */
  brand: string | null
  model: string | null
  /** Name of the variant the price belongs to; null when there is only one or it is unknown. */
  variantTitle: string | null
  url: string
  imageUrl?: string
  price: number
  currency: 'PHP'
  inStock: boolean
  official: true
  /** ISO time the store was asked, not the time the result was shown. */
  lastChecked: string
}

export interface Connector {
  storeId: StoreId
  /** Rejects when the store cannot be read. No matches is an empty list, not an error. */
  search(query: string, signal: AbortSignal): Promise<Listing[]>
}

export interface StoreError {
  storeId: StoreId
  reason: string
}

export interface SearchAllResult {
  listings: Listing[]
  errors: StoreError[]
}
