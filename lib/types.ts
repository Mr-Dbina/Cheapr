export type StoreId = 'lazada' | 'datablitz' | 'pcworx' | 'dynaquest' | 'digitalwalker' | 'beyondthebox'
  | 'penshoppe' | 'bench' | 'smhome' | 'mandauefoam' | 'robinsonsappliances' | 'tobys' | 'happyskin' | 'babycompany' | 'toykingdom' | 'southstar' | 'petexpress'

export type StoreCategory = 'electronics' | 'fashion' | 'home' | 'appliances' | 'sports' | 'beauty' | 'baby' | 'toys'
  | 'pharmacy' | 'pets' | 'books' | 'hobby' | 'supplements' | 'watches' | 'outdoor' | 'general'

export type ProductKind = 'mouse' | 'keyboard' | 'gpu' | 'audio' | 'battery' | 'other'

export interface Listing {
  id: string
  store: StoreId
  title: string
  seller: string
  /** Item price in PHP. Shipping is not included: the stores' search data does not show it. */
  price: number
  /** Other sizes or variants cost more: show "from". */
  priceFrom?: boolean
  /** Name of the size or variant the price is for, when the store gives it. */
  variant?: string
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

/**
 * `failed` lists the stores that could not be checked, `blocked` the ones that showed a CAPTCHA, `localOnly` the ones only the local server can read.
 * `reasons` gives why each failed store could not be checked.
 */
type Missing = { failed?: StoreId[]; blocked?: StoreId[]; localOnly?: StoreId[]; reasons?: Partial<Record<StoreId, string>> }
export type SearchResult =
  | ({ mode: 'matched'; query: string; cluster: ProductCluster } & Missing)
  | ({ mode: 'mixed'; query: string; listings: Listing[] } & Missing)
