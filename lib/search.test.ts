import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Listing as StoreListing } from './connectors/types.ts'
import { rankListings } from './rank.ts'
import { toResult } from './search.ts'
import type { Listing } from './types.ts'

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

test('A2 (FR-15, FR-17): every store failing is one message with each store and its cause', async () => {
  const { everyStoreFailed, storeProblems } = await import('./failures.ts')
  const errors = [
    { storeId: 'lazada' as const, reason: 'Lazada blocked this search: simulated block', blocked: true as const },
    ...(['datablitz', 'pcworx', 'dynaquest', 'digitalwalker', 'beyondthebox'] as const).map(storeId => ({ storeId, reason: 'fetch failed' })),
  ]
  const r = toResult('logitech g304', { listings: [], errors })
  assert.equal(everyStoreFailed(r), true)
  assert.deepEqual(storeProblems(r), [
    'Lazada blocked this search.',
    'Datablitz could not be checked: fetch failed.',
    'PCWorx could not be checked: fetch failed.',
    'DynaQuest could not be checked: fetch failed.',
    'Digital Walker could not be checked: fetch failed.',
    'Beyond the Box could not be checked: fetch failed.',
  ])
})

test('A2 (FR-15): some stores failing, or a valid empty answer, is not "every store failed"', async () => {
  const { everyStoreFailed } = await import('./failures.ts')
  const some = toResult('logitech g304', { listings: [item({ price: 1695 })], errors: [{ storeId: 'pcworx', reason: 'timeout' }] })
  assert.equal(everyStoreFailed(some), false)
  assert.equal(everyStoreFailed(toResult('nothing here', { listings: [], errors: [] })), false)
  // One shipped store (Digital Walker) answered, so not every store failed.
  const oneAnswered = toResult('x', { listings: [], errors: (['lazada', 'datablitz', 'pcworx', 'dynaquest', 'beyondthebox'] as const).map(storeId => ({ storeId, reason: 'timeout' })) })
  assert.equal(everyStoreFailed(oneAnswered), false)
})

test('FR-6 gate: an unshipped store (Beyond the Box, A9) is left out of live results, rows and errors', async () => {
  const { shippedOnly } = await import('./search.ts')
  const r = shippedOnly({
    listings: [item({ price: 1695 }), item({ storeId: 'beyondthebox', price: 1500 }), item({ storeId: 'lazada', price: 1590 })],
    errors: [{ storeId: 'beyondthebox', reason: 'timeout' }, { storeId: 'pcworx', reason: 'timeout' }],
  })
  assert.deepEqual(r.listings.map(l => l.storeId), ['datablitz', 'lazada'])
  assert.deepEqual(r.errors.map(e => e.storeId), ['pcworx'])
})

test('FR-6 gate: every shipped store failing is "every store failed", with the unshipped store hidden', async () => {
  const { everyStoreFailed } = await import('./failures.ts')
  const { shippedOnly } = await import('./search.ts')
  const errors = (['lazada', 'datablitz', 'pcworx', 'dynaquest', 'digitalwalker', 'beyondthebox'] as const).map(storeId => ({ storeId, reason: 'timeout' }))
  assert.equal(everyStoreFailed(toResult('x', shippedOnly({ listings: [], errors }))), true)
})

// A4 (FR-11): group median ₱1,000; an unofficial price under 50% of the median of the other listings is flagged.
const row = (store: Listing['store'], price: number, official = true): Listing =>
  ({ id: `${store}-${price}`, store, title: 'Logitech G304', seller: store, price, official, inStock: true, url: `https://x.ph/${store}`, kind: 'mouse' })
const group = (price: number, official = false) => [row('datablitz', 1000), row('pcworx', 1000), row('dynaquest', 1000), row('lazada', price, official)]
const lazadaRow = (rows: ReturnType<typeof rankListings>) => rows.find(r => r.store === 'lazada')!

test('A4 (FR-11): below 50% of the group median is flagged, last, and never cheapest', () => {
  const rows = rankListings(group(499), false)
  assert.equal(lazadaRow(rows).tooLow, true)
  assert.equal(lazadaRow(rows).cheapest, false)
  assert.equal(rows[rows.length - 1].store, 'lazada')
})

test('A4 (FR-11): at 50% of the group median is not flagged and can be the cheapest', () => {
  const rows = rankListings(group(500), false)
  assert.deepEqual([lazadaRow(rows).tooLow, lazadaRow(rows).cheapest], [false, true])
})

test('A4 (FR-11): above 50% of the group median is not flagged', () => {
  const rows = rankListings(group(501), false)
  assert.deepEqual([lazadaRow(rows).tooLow, lazadaRow(rows).cheapest], [false, true])
})

test('A4 (FR-11): an official price is never flagged, and the mixed grid is never flagged (P-10)', () => {
  assert.equal(lazadaRow(rankListings(group(100, true), false)).tooLow, false)
  assert.equal(lazadaRow(rankListings(group(100), false, false)).tooLow, false)
  assert.equal(rankListings(group(100).slice(3), false)[0].tooLow, false, 'no other listings, no median')
})

test('P-17 (FR-11): a group with no official listing still flags under 50% of the median', () => {
  const noOfficial = [row('datablitz', 1000, false), row('pcworx', 1000, false), row('dynaquest', 1000, false)]
  const rows = rankListings([...noOfficial, row('lazada', 499, false)], false)
  assert.deepEqual([lazadaRow(rows).tooLow, lazadaRow(rows).cheapest], [true, false])
  assert.equal(rows.filter(r => r.tooLow).length, 1, 'the 1,000 listings are not flagged')
  assert.equal(rows[0].cheapest && rows[0].price, 1000)
  assert.equal(lazadaRow(rankListings([...noOfficial, row('lazada', 500, false)], false)).tooLow, false)
})

test('partial words: an unfinished or shorter search keeps the full title in the mixed grid', () => {
  const rows = [item({ storeId: 'lazada', title: 'Promatrix Whey Protein 5lbs Chocolate', brand: 'Promatrix', price: 2500 }), item({ storeId: 'lazada', title: 'Other Brand Whey Protein', brand: 'Other', price: 2000 })]
  for (const q of ['promat whey', 'promatrix whey', 'promatrix whey protein', 'Promatrix  WHEY']) {
    const r = toResult(q.trim().replace(/\s+/g, ' '), { listings: rows, errors: [] })
    const titles = r.mode === 'mixed' ? r.listings.map(l => l.title) : r.cluster.listings.map(l => l.title)
    assert.deepEqual(titles, ['Promatrix Whey Protein 5lbs Chocolate'], q)
  }
})

test('empty result: with Lazada skipped the hint says no store checked on this link lists it, not "check the spelling"', async () => {
  const { emptyHint } = await import('./failures.ts')
  const skipped = toResult('promatrix whey protein', { listings: [], errors: [{ storeId: 'lazada', reason: 'Lazada needs the local server', localOnly: true }] })
  assert.equal(emptyHint(skipped), 'No store checked on this link lists this item. Lazada, which sells most items, needs the local server.')
  assert.equal(emptyHint(toResult('promatrix whey protein', { listings: [], errors: [] })), 'Check the spelling, or try a brand and model.')
})
