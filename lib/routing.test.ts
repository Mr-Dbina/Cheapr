import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createSearchAll } from './connectors/index.ts'
import type { Connector } from './connectors/types.ts'
import { routeQuery, selectStores } from './routing.ts'
import { SHIPPED_STORE_IDS, STORES } from './stores.ts'
import type { StoreId } from './types.ts'

// Made-up queries and store lists only. Penshoppe is a fashion store, Toby's a sports store (lib/stores.ts).
const MIXED: StoreId[] = ['lazada', 'datablitz', 'penshoppe', 'pcworx', 'tobys']

const GADGETS: StoreId[] = ['lazada', 'datablitz', 'pcworx', 'dynaquest', 'digitalwalker']

test('N3b: with the real shipped list each store is chosen by words of its own category', () => {
  const own: [string, StoreId[]][] = [
    ['linen t-shirt', ['penshoppe', 'bench']], ['badminton racket', ['tobys']], ['lip balm', ['happyskin']],
    ['gaming laptop', ['datablitz', 'pcworx', 'dynaquest', 'digitalwalker']],
  ]
  for (const [q, ids] of own) {
    const chosen = selectStores(q, SHIPPED_STORE_IDS)
    assert.equal(chosen[0], 'lazada', q)
    for (const id of ids) assert.ok(chosen.includes(id), `${q}: ${id}`)
  }
})

test('N3b: electronics and unknown queries ask Lazada and the 4 gadget stores only, none of the new four', () => {
  for (const q of ['keyboard', 'xyzzy', 'dog leash', 'stroller', '', '   ']) {
    assert.deepEqual(selectStores(q, SHIPPED_STORE_IDS), GADGETS, q)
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

test('N3c: an unshipped store in the injected list is never asked', async () => {
  const asked: StoreId[] = []
  const fake = (storeId: StoreId) => ({ storeId, search: async () => { asked.push(storeId); return [] } }) as unknown as Connector
  const searchAll = createSearchAll([...MIXED, 'beyondthebox' as StoreId].map(fake), 1000, selectStores)
  for (const q of ['keyboard', 'xyzzy', 'linen t-shirt']) await searchAll(q)
  assert.ok(asked.length && !asked.includes('beyondthebox'))
})

test('N3c: with every registered store, only shipped stores are asked, per query', () => {
  const all = Object.keys(STORES) as StoreId[]
  const expect: [string, StoreId[]][] = [
    ['bucket hat', ['lazada', 'penshoppe', 'bench']], ['badminton racket', ['lazada', 'tobys']],
    ['lip balm', ['lazada', 'happyskin']], ['keyboard', ['lazada', ...GADGETS.slice(1)]], ['xyzzy', GADGETS],
  ]
  for (const [q, ids] of expect) {
    assert.deepEqual(selectStores(q, all), ids, q)
    assert.deepEqual(selectStores(q, SHIPPED_STORE_IDS), ids, q)
  }
  for (const q of [...expect.map(e => e[0]), 'sofa', 'diapers', 'dog food', 'vitamin c', 'lego', 'aircon']) {
    assert.ok(selectStores(q, all).every(id => SHIPPED_STORE_IDS.includes(id)), q)
  }
})

test('N4a: "micellar water" asks Lazada and Happy Skin only, not the electronics fallback', () => {
  assert.deepEqual(selectStores('micellar water', SHIPPED_STORE_IDS), ['lazada', 'happyskin'])
})
