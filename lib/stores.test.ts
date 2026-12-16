import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CANDIDATE_SHOPIFY_STORES, SHOPIFY_STORES } from './connectors/stores.ts'
import type { Listing } from './connectors/types.ts'
import { shippedOnly } from './search.ts'
import { SHIPPED_STORE_IDS, STORE_IDS, STORES } from './stores.ts'
import type { StoreId } from './types.ts'

const CATEGORIES = ['electronics', 'fashion', 'home', 'appliances', 'sports', 'beauty', 'baby', 'toys',
  'pharmacy', 'pets', 'books', 'hobby', 'supplements', 'watches', 'outdoor', 'general']
const NEW_STORES: [StoreId, string][] = [
  ['penshoppe', 'fashion'], ['bench', 'fashion'], ['smhome', 'home'], ['mandauefoam', 'home'],
  ['robinsonsappliances', 'appliances'], ['tobys', 'sports'], ['happyskin', 'beauty'], ['babycompany', 'baby'],
  ['toykingdom', 'toys'], ['southstar', 'pharmacy'], ['petexpress', 'pets'],
]

test('N1: every store has a category from the closed list', () => {
  for (const id of STORE_IDS) assert.ok(CATEGORIES.includes(STORES[id].category), id)
  assert.equal(STORES.lazada.category, 'general')
  for (const id of ['datablitz', 'pcworx', 'dynaquest', 'digitalwalker'] as const) assert.equal(STORES[id].category, 'electronics')
})

test('N1: the shipped list is unchanged (4 Shopify gadget stores plus Lazada)', () => {
  assert.deepEqual([...SHIPPED_STORE_IDS].sort(), ['datablitz', 'digitalwalker', 'dynaquest', 'lazada', 'pcworx'])
})

test('N1: the 11 new stores are registered with their category, not shipped, not searched live', () => {
  const candidates = CANDIDATE_SHOPIFY_STORES.map(s => s.storeId)
  for (const [id, category] of NEW_STORES) {
    assert.equal(STORES[id].category, category, id)
    assert.ok(candidates.includes(id), id)
    assert.ok(!SHIPPED_STORE_IDS.includes(id), id)
    assert.ok(!SHOPIFY_STORES.some(s => s.storeId === id), id)
  }
  assert.equal(candidates.length, NEW_STORES.length)
})

test('N1: live results never include a new store, rows or errors', () => {
  const row = (storeId: StoreId, price: number): Listing => ({
    storeId, title: 'Made-up Shirt Basic Tee', brand: 'Acme', model: null, variantTitle: null,
    url: `https://example.ph/${storeId}-${price}`, price, currency: 'PHP', inStock: true, official: true, lastChecked: '2026-12-16T00:00:00.000Z',
  })
  const r = shippedOnly({
    listings: [row('lazada', 300), ...NEW_STORES.map(([id], n) => row(id, 100 + n))],
    errors: NEW_STORES.map(([storeId]) => ({ storeId, reason: 'timeout' })),
  })
  assert.deepEqual(r.listings.map(l => l.storeId), ['lazada'])
  assert.deepEqual(r.errors, [])
})