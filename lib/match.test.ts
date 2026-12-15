// A7 match check, offline: judges every saved fixture in spike/match-fixtures/ against its query's `expect`. No network.
// A query that missed in the live run (spike/match-results.json) is a TODO test: it shows as a known failure until A8 fixes it.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { judge, loadFixture, loadGrades, loadQueries, type MatchQuery, RESULTS_FILE } from '../spike/match-judge.ts'
import type { Listing } from './connectors/types.ts'

const queries = loadQueries()
const grades = loadGrades()
const live: { verdicts?: { id: string; status: string }[] } = existsSync(RESULTS_FILE) ? JSON.parse(readFileSync(RESULTS_FILE, 'utf8')) : {}
const liveStatus = (id: string) => live.verdicts?.find(v => v.id === id)?.status

for (const q of queries) {
  const f = loadFixture(q.id)
  const recorded = liveStatus(q.id)
  if (!f || (recorded && !['pass', 'miss', 'too few rows to judge'].includes(recorded))) {
    test(`match ${q.id} "${q.query}"`, { skip: recorded ?? 'no fixture saved yet' }, () => {})
    continue
  }
  const name = `match ${q.id} "${q.query}" expects ${q.expect}`
  test(name, { todo: recorded === 'miss' ? 'live miss in A7, for A8' : undefined, skip: recorded === 'too few rows to judge' && 'too few rows to judge' }, () => {
    const v = judge(q, f, grades)
    assert.equal(v.status, 'pass', JSON.stringify(v))
  })
}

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
