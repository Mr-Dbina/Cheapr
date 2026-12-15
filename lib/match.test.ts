// A7 match check, offline: judges every saved fixture in spike/match-fixtures/ against its query's `expect`. No network.
// Every judged query must pass: A8 turned the A7 misses (q02, q03, q04, q08) from TODO tests into real ones.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { HOLDOUT_SET, judge, loadFixture, loadGrades, loadQueries, type MatchQuery, REGRESSION_SET, RESULTS_FILE } from '../spike/match-judge.ts'
import type { Listing } from './connectors/types.ts'
import { sameProduct, toResult } from './search.ts'

const queries = loadQueries()
const grades = loadGrades()
const live: { verdicts?: { id: string; status: string }[] } = existsSync(RESULTS_FILE) ? JSON.parse(readFileSync(RESULTS_FILE, 'utf8')) : {}
const liveStatus = (id: string) => live.verdicts?.find(v => v.id === id)?.status
// Misses from the strict regrade (P-24, 2026-12-15). After A8e their cards are safe mixed grids, but each expects a grouped card:
// TODO tests until the user decides their expect (the two listings, one each, have no majority, so no single product is shown).
const STRICT_MISSES: Record<string, string> = {
  q06: 'A8e: a mixed grid (the 7-size listing and the 10L, one each); expects a grouped card',
  h02: 'A8e: a mixed grid (A1614 and A1611H11, one each); expects a grouped card',
}

for (const q of queries) {
  const f = loadFixture(q.id)
  const recorded = liveStatus(q.id)
  if (!f || (recorded && !['pass', 'miss', 'too few rows to judge'].includes(recorded))) {
    test(`match ${q.id} "${q.query}"`, { skip: recorded ?? 'no fixture saved yet' }, () => {})
    continue
  }
  const name = `match ${q.id} "${q.query}" expects ${q.expect}`
  test(name, { skip: recorded === 'too few rows to judge' && 'too few rows to judge', todo: STRICT_MISSES[q.id] }, () => {
    const v = judge(q, f, grades)
    assert.equal(v.status, 'pass', JSON.stringify(v))
  })
}

// A8: the exact group for each A7 miss. `kept` is the A7 group less the listings graded as another product.
const groupOf = (id: string) => {
  const q = queries.find(x => x.id === id)!
  return sameProduct(q.query, loadFixture(id)!.listings).map(l => l.url)
}
for (const [id, kept, rule] of [
  ['q02', 9, 'a title naming another edition or a sub-model right after the code'],
  ['q03', 6, 'a title naming two models of the family ("Go 4 / Go 5")'],
  ['q04', 8, 'a title naming two models of the family ("RK61 RK71") and, A8d, the dual-mode titles in a tri-mode majority'],
] as const) {
  test(`A8 ${id}: the group keeps ${kept} listings and drops ${rule}`, () => {
    const group = groupOf(id)
    const wrong = new Set(grades[id]!.notTheProduct.map(n => n.url))
    assert.deepEqual(group.filter(u => wrong.has(u)), [], 'no graded wrong listing is grouped')
    assert.equal(group.length, kept)
  })
}
test('A8d q04: the dual-mode RK61 titles leave the tri-mode group; tri-mode titles and the title naming no mode count stay', () => {
  const group = sameProduct('royal kludge rk61 keyboard', loadFixture('q04')!.listings).map(l => l.title)
  assert.ok(group.every(t => !/dual mode/i.test(t)), 'no dual-mode title is grouped')
  assert.equal(group.filter(t => /tri-mode/i.test(t)).length, 7)
  assert.ok(group.some(t => t.includes('2.4G Wireless Wired Hot Swappable with Bluetooth 5.0')), 'a title with no version-count word stays')
})
test('A8e q06: the 7-size listing and the 10L listing, one each, are not grouped (a safe grid)', () => {
  assert.deepEqual(groupOf('q06'), [])
  assert.equal(toResult('hanabishi HHRCFS', loadFixture('q06')!).mode, 'mixed')
})
test('A8 q08: "sunsilk shampoo" names no model, so it is a mixed grid', () => {
  assert.deepEqual(groupOf('q08'), [])
  assert.equal(toResult('sunsilk shampoo', loadFixture('q08')!).mode, 'mixed')
})

// A8b: h01 and h02 were tuned on, so they are regression tests now, judged on their saved fixtures and grades.
// A8c: h05 joined them (P-21); its expect is mixed-grid by the user's decision: the search names two products, neither a majority.
const regGrades = loadGrades(REGRESSION_SET)
for (const [id, size, rule] of [
  ['h01', 36, 'the WH-CH520 / WH-CH530 title (a hyphenated code is one token)'],
  ['h02', 0, 'A8e: the A1614 and A1611H11 titles, one each, no majority (different part numbers)'],
  ['h05', 0, 'the Bluetooth and the Wired titles, one each, no majority (conflicting connection types)'],
] as const) {
  const q = loadQueries(REGRESSION_SET).find(x => x.id === id)!
  const f = loadFixture(id, REGRESSION_SET)!
  test(`${id === 'h05' ? 'A8c' : 'A8b'} regression ${id} "${q.query}" passes`, { todo: STRICT_MISSES[id] }, () => {
    const v = judge(q, f, regGrades)
    assert.equal(v.status, 'pass', JSON.stringify(v))
  })
  test(`${id === 'h05' ? 'A8c' : 'A8b'} regression ${id} groups ${size} and drops ${rule}`, () => {
    assert.equal(sameProduct(q.query, f.listings).length, size)
  })
}
test('A8b h03: an invalid hold-out (no store listed the HD9252) is a safe mixed grid on its saved fixture', () => {
  const q = loadQueries(HOLDOUT_SET).find(x => x.id === 'h03')!
  assert.equal(q.invalid, 'invalid hold-out: no store listed the product')
  assert.equal(toResult(q.query, loadFixture('h03', HOLDOUT_SET)!).mode, 'mixed')
})

// The judge itself, on made-up rows (not fixtures).
const row = (title: string, url: string, over: Partial<Listing> = {}): Listing => ({
  storeId: 'lazada', title, brand: 'Logitech', model: null, variantTitle: null, url, price: 1500, currency: 'PHP', inStock: true, official: true,
  lastChecked: '2026-12-15T00:00:00.000Z', ...over,
})
const g304: MatchQuery = { id: 'qx', query: 'logitech g304 mouse', kind: 'gadget-model', why: '', expect: 'grouped-one-product' }
const rows = [row('Logitech G304 Lightspeed Wireless Mouse', 'a'), row('Logitech G304 Wireless Gaming Mouse', 'b', { storeId: 'pcworx' }), row('Logitech G102 Mouse', 'c')]

test('judge: a clean group passes grouped-one-product', () => {
  assert.equal(judge(g304, { listings: rows, errors: [] }).status, 'pass')
})
test('judge: a group with a listing the grader marked wrong is a miss', () => {
  const v = judge(g304, { listings: rows, errors: [] }, { qx: { notTheProduct: [{ url: 'b', title: '', reason: 'test' }] } })
  assert.equal(v.status, 'miss')
})
test('judge: a mixed grid is a miss for grouped-one-product and a pass for mixed-grid', () => {
  const noModel = { ...g304, query: 'logitech mouse' }
  assert.equal(judge(noModel, { listings: rows, errors: [] }).status, 'miss')
  assert.equal(judge({ ...noModel, expect: 'mixed-grid' }, { listings: rows, errors: [] }).status, 'pass')
})
test('judge: fewer than 3 rows is too few to judge', () => {
  assert.equal(judge(g304, { listings: rows.slice(0, 2), errors: [] }).status, 'too-few-rows')
})
