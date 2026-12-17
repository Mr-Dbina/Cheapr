import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSearchAll } from './connectors/index.ts'
import type { Connector } from './connectors/types.ts'
import { routeQuery, selectStores } from './routing.ts'
import { SHIPPED_STORE_IDS } from './stores.ts'
import type { StoreId } from './types.ts'

// Made-up queries and store lists only. Penshoppe is a fashion store, Toby's a sports store (lib/stores.ts).
const MIXED: StoreId[] = ['lazada', 'datablitz', 'penshoppe', 'pcworx', 'tobys']

test('N3: with the real shipped list every query asks the same 5 stores as before', () => {
  for (const q of ['linen t-shirt', 'xyzzy', 'badminton racket', 'dog leash', 'gaming laptop', 'stroller', '', '   ']) {
    assert.deepEqual(selectStores(q, SHIPPED_STORE_IDS), SHIPPED_STORE_IDS, q)
  }
})

test('N3: Lazada is always asked', () => {
  for (const q of ['linen t-shirt', 'xyzzy', 'laptop sleeve', 'yoga mat']) assert.ok(selectStores(q, MIXED).includes('lazada'), q)
})

test('N3: a fashion query asks Lazada and the fashion store, not the gadget stores', () => {
  assert.deepEqual(selectStores('linen t-shirt', MIXED), ['lazada', 'penshoppe'])
  assert.deepEqual(selectStores('puting sapatos', MIXED), ['lazada', 'penshoppe'])
})

test('N3: an unknown query asks Lazada and the electronics stores only', () => {
  assert.deepEqual(selectStores('xyzzy', MIXED), ['lazada', 'datablitz', 'pcworx'])
})

test('N3: a matched category with no shipped store falls back to the electronics stores', () => {
  assert.deepEqual(selectStores('cat litter', MIXED), ['lazada', 'datablitz', 'pcworx'])
})

test('N3: a query naming two categories asks both, in list order, no duplicates', () => {
  const ids = selectStores('polo shirt and badminton racket', MIXED)
  assert.deepEqual(ids, ['lazada', 'penshoppe', 'tobys'])
  assert.equal(new Set(selectStores('gaming mouse jersey', [...MIXED, 'datablitz'])).size, selectStores('gaming mouse jersey', [...MIXED, 'datablitz']).length)
})

test('N3: empty and whitespace queries do not throw and match nothing', () => {
  assert.equal(routeQuery('').size, 0)
  assert.equal(routeQuery('  \t ').size, 0)
  assert.equal(routeQuery('!!! ---').size, 0)
})

test('N3: whole words only, with one trailing s or es dropped', () => {
  assert.ok(!routeQuery('capture card').has('fashion'))
  assert.ok(!routeQuery('keyboard').has('fashion'))
  assert.ok(routeQuery('keyboards').has('electronics'))
  assert.ok(routeQuery('red dresses').has('fashion'))
  assert.ok(routeQuery('Sneaker').has('fashion'))
  assert.ok(routeQuery('POWER-BANK').has('electronics'))
  assert.ok(!routeQuery('powerful').has('electronics'))
})

test('N3: searchAll sends no request to a store routing did not choose', async () => {
  const asked: StoreId[] = []
  const fake = (storeId: StoreId) => ({ storeId, search: async () => { asked.push(storeId); return [] } }) as unknown as Connector
  const searchAll = createSearchAll(MIXED.map(fake), 1000, selectStores)
  const { errors } = await searchAll('linen t-shirt')
  assert.deepEqual(asked.sort(), ['lazada', 'penshoppe'])
  assert.deepEqual(errors, [])
})
