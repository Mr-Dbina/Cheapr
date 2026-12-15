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
  /** Other variants cost more: `price` is the lowest. */
  priceFrom?: true
  currency: 'PHP'
  inStock: boolean
  official: boolean
  /** 0 to 5, when the store shows one. */
  rating?: number
  soldCount?: number
  /** ISO time the store was asked, not the time the result was shown. */
  lastChecked: string
}

export interface Connector {
  storeId: StoreId
  /** Overrides searchAll's default timeout and cache time. */
  timeoutMs?: number
  cacheTtlMs?: number
  /** Rejects when the store cannot be read. No matches is an empty list, not an error. */
  search(query: string, signal: AbortSignal): Promise<Listing[]>
}

export interface StoreError {
  storeId: StoreId
  reason: string
  /** The store showed a CAPTCHA or block page. */
  blocked?: true
  /** The store can only be read from the local server, and this is not it. */
  localOnly?: true
}

export interface SearchAllResult {
  listings: Listing[]
  errors: StoreError[]
}
