export type StoreId = 'lazada' | 'datablitz' | 'pcworx' | 'dynaquest' | 'digitalwalker' | 'beyondthebox'

export type ProductKind = 'mouse' | 'keyboard' | 'gpu' | 'audio' | 'battery' | 'other'

export interface Listing {
  id: string
  store: StoreId
  title: string
  seller: string
  /** Item price in PHP. Shipping is not included: the stores' search data does not show it. */
  price: number
  /** Sold by the retailer itself, or carrying Lazada's LazMall mark. */
  official: boolean
  url: string
  /** Picks the placeholder icon until listings have real images. */
  kind: ProductKind
}

export interface ProductCluster {
  brand: string
  name: string
  listings: Listing[]
}

export type SearchResult =
  | { mode: 'matched'; query: string; cluster: ProductCluster }
  | { mode: 'mixed'; query: string; listings: Listing[] }
