import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Listing as StoreListing } from './connectors/types.ts'
import { rankListings } from './rank.ts'
import { toResult } from './search.ts'

const item = (over: Partial<StoreListing>): StoreListing => ({
  storeId: 'datablitz', title: 'Logitech G304 Lightspeed Wireless Mouse', brand: 'Logitech', model: null, variantTitle: null,
  url: `https://example.ph/${over.storeId ?? 'datablitz'}-${over.price}`, price: 1695, currency: 'PHP', inStock: true, official: true,
  lastChecked: '2026-12-15T00:00:00.000Z', ...over,
})

// One product in four stores, plus two unverified Lazada sellers: one plausible, one far too cheap.
const listingsFor = (q: string) => {
  const r = toResult(q, {
    listings: [
      item({ price: 1695 }),
      item({ storeId: 'pcworx', price: 1650 }),
      item({ storeId: 'dynaquest', price: 1720 }),
      item({ storeId: 'lazada', price: 1590 }),
      item({ storeId: 'lazada', price: 1490, official: false }),
      item({ storeId: 'lazada', price: 590, official: false }),
    ],
    errors: [],
  })
  assert.equal(r.mode, 'matched')
  return r.mode === 'matched' ? r.cluster.listings : []
}

test('official only hides unverified sellers and sorts by price', () => {
  const rows = rankListings(listingsFor('Logitech G304'), true)
  assert.ok(rows.length > 1 && rows.every(r => r.official))
  assert.deepEqual(rows.map(r => r.price), rows.map(r => r.price).sort((a, b) => a - b))
  assert.deepEqual(rows.map(r => r.cheapest), rows.map((_, i) => i === 0))
})

test('a price far below the official ones is flagged, last, and never cheapest', () => {
  const rows = rankListings(listingsFor('Logitech G304'), false)
  const last = rows[rows.length - 1]
  assert.ok(last.tooLow && !last.cheapest)
  assert.ok(last.price < rows[0].price)
  assert.equal(rows.filter(r => r.cheapest).length, 1)
})

test('no listings gives no rows', () => {
  assert.deepEqual(rankListings([], false), [])
})
