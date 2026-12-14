import assert from 'node:assert/strict'
import { test } from 'node:test'
import { searchMock } from './mock-data.ts'
import { rankListings } from './rank.ts'

const listingsFor = async (q: string) => {
  const r = await searchMock(q)
  assert.equal(r.mode, 'matched')
  return r.mode === 'matched' ? r.cluster.listings : []
}

test('brand or model queries match one product, broad queries stay mixed', async () => {
  for (const q of ['Logitech G304', 'g304', 'Keychron K2', 'RTX 4060', 'sony headphones']) assert.equal((await searchMock(q)).mode, 'matched', q)
  for (const q of ['mechanical keyboard', 'wireless earbuds', 'nonsense']) assert.equal((await searchMock(q)).mode, 'mixed', q)
})

test('same query gives the same result', async () => {
  assert.deepEqual(await searchMock('razer viper'), await searchMock('razer viper'))
})

test('official only hides unverified sellers and sorts by price', async () => {
  const rows = rankListings(await listingsFor('Logitech G304'), true)
  assert.ok(rows.length > 1 && rows.every(r => r.official))
  assert.deepEqual(rows.map(r => r.price), rows.map(r => r.price).sort((a, b) => a - b))
  assert.deepEqual(rows.map(r => r.cheapest), rows.map((_, i) => i === 0))
})

test('a price far below the official ones is flagged, last, and never cheapest', async () => {
  const rows = rankListings(await listingsFor('Logitech G304'), false)
  const last = rows[rows.length - 1]
  assert.ok(last.tooLow && !last.cheapest)
  assert.ok(last.price < rows[0].price)
  assert.equal(rows.filter(r => r.cheapest).length, 1)
})

test('no listings gives no rows', () => {
  assert.deepEqual(rankListings([], false), [])
})
