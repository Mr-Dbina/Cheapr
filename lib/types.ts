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
  /** Missing means not known to be sold out. */
  inStock?: boolean
  url: string
  /** Picks the placeholder icon until listings have real images. */
  kind: ProductKind
}

export interface ProductCluster {
  brand: string
  name: string
  listings: Listing[]
}

/** `failed` lists the stores that could not be checked, `blocked` the ones that showed a CAPTCHA. */
export type SearchResult =
  | { mode: 'matched'; query: string; cluster: ProductCluster; failed?: StoreId[]; blocked?: StoreId[] }
  | { mode: 'mixed'; query: string; listings: Listing[]; failed?: StoreId[]; blocked?: StoreId[] }
