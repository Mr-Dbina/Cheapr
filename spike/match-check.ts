// A7 match check (SM-1, FR-7, FR-9). Live: node spike/match-check.ts   Score saved fixtures only, no network: node spike/match-check.ts --score
// Live runs the 20 queries one at a time through searchAll (Lazada's own queue keeps 4 s between searches) and saves each
// query's rows to spike/match-fixtures/ exactly as the stores returned them. A Lazada block stops the run, never retried.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createSearchAll } from '../lib/connectors/index.ts'
import { lazadaConnector } from '../lib/connectors/lazada.ts'
import { shopifyConnector } from '../lib/connectors/shopify.ts'
import { SHOPIFY_STORES } from '../lib/connectors/stores.ts'
import type { StoreId } from '../lib/types.ts'
import {
  FIXTURES_DIR, type Fixture, fixturePath, judge, loadFixture, loadGrades, loadQueries, RESULTS_FILE, SHOPIFY_IDS, SM1_IDS, type StoreRun,
} from './match-judge.ts'

const queries = loadQueries()
const STORE_IDS: StoreId[] = ['lazada', ...SHOPIFY_STORES.map(s => s.storeId)]

interface Run { log: string[]; ranAt: string; stopped: string | null; notRun: Record<string, string> }

if (!process.argv.includes('--score')) {
  mkdirSync(FIXTURES_DIR, { recursive: true })
  const run: Run = { log: [], ranAt: new Date().toISOString(), stopped: null, notRun: {} }
  const blockedShopify = new Map<StoreId, string>()
  let searchAll = createSearchAll([lazadaConnector, ...SHOPIFY_STORES.map(s => shopifyConnector(s))])

  for (const q of queries) {
    if (run.stopped) {
      run.notRun[q.id] = 'not run (blocked)'
      run.log.push(`${q.id} ${q.query} | not run (blocked)`)
      continue
    }
    const started = Date.now()
    const { listings, errors } = await searchAll(q.query)
    const durationMs = Date.now() - started
    const stores: Fixture['stores'] = {}
    for (const id of STORE_IDS) {
      const e = errors.find(x => x.storeId === id)
      const rows = listings.filter(l => l.storeId === id).length
      const skipped = blockedShopify.get(id)
      stores[id] = skipped ? { status: 'skipped', reason: `blocked earlier: ${skipped}` }
        : e ? { status: e.blocked ? 'blocked' : 'failed', reason: e.reason }
        : rows ? { status: 'ok', rows } : { status: 'empty' }
    }
    const fixture: Fixture = { id: q.id, query: q.query, ranAt: new Date(started).toISOString(), durationMs, stores, listings, errors }
    writeFileSync(fixturePath(q.id), JSON.stringify(fixture, null, 2) + '\n')

    const show = (id: StoreId, s: StoreRun) => `${id} ${s.status === 'ok' ? `ok ${s.rows}` : s.status === 'empty' ? 'empty' : `${s.status} (${s.reason})`}`
    const line = `${q.id} ${q.query} | ${STORE_IDS.map(id => show(id, stores[id]!)).join(' | ')} | total ${listings.length} | ${(durationMs / 1000).toFixed(1)} s`
    run.log.push(line)
    console.log(line)

    if (stores.lazada!.status === 'blocked') {
      run.stopped = `Lazada blocked on ${q.id}: ${errors.find(e => e.storeId === 'lazada')!.reason}`
      run.notRun[q.id] = 'not judged (Lazada blocked during this query; its Shopify rows are saved)'
      console.log(`STOP  ${run.stopped}`)
    }
    // A blocked Shopify store is not asked again in this run.
    const newlyBlocked = errors.filter(e => e.blocked && e.storeId !== 'lazada' && !blockedShopify.has(e.storeId))
    if (newlyBlocked.length) {
      newlyBlocked.forEach(e => blockedShopify.set(e.storeId, e.reason))
      searchAll = createSearchAll([lazadaConnector, ...SHOPIFY_STORES.filter(s => !blockedShopify.has(s.storeId)).map(s => shopifyConnector(s))])
    }
  }
  writeFileSync(RESULTS_FILE, JSON.stringify({ run }, null, 2) + '\n')
}

// Scoring reads only the saved fixtures, so it gives the same answer offline.
const { run } = JSON.parse(readFileSync(RESULTS_FILE, 'utf8')) as { run: Run }
const grades = loadGrades()
const verdicts = queries.map(q => {
  const base = { id: q.id, query: q.query, expect: q.expect, sm1: SM1_IDS.includes(q.id), shopifyA9: SHOPIFY_IDS.includes(q.id) }
  const f = loadFixture(q.id)
  if (!f || run.notRun[q.id]) return { ...base, status: run.notRun[q.id] ?? 'not run (no fixture)' }
  const v = judge(q, f, grades)
  if (v.status === 'too-few-rows') return { ...base, status: 'too few rows to judge', rows: v.rows }
  if (v.got === 'grouped') {
    console.log(`\n${q.id} ${q.query}: grouped ${v.grouped.length}`)
    v.grouped.forEach(g => console.log(`  ${v.wrong.includes(g.url) ? 'WRONG' : '     '} ${g.store} ${g.price} ${g.title}`))
  }
  return { ...base, status: v.status, got: v.got, rows: f.listings.length, grouped: v.grouped, wrong: v.wrong }
})

const score = (ids: string[]) => {
  const judged = verdicts.filter(v => ids.includes(v.id) && (v.status === 'pass' || v.status === 'miss'))
  const pass = judged.filter(v => v.status === 'pass').length
  return { pass, judged: judged.length, excluded: ids.length - judged.length, percent: judged.length ? Math.round((pass / judged.length) * 1000) / 10 : null }
}
const sm1 = { formula: 'SM-1 = passes / judged, over q01-q06 and q19; too-few-rows and not-run queries are excluded', ...score(SM1_IDS) }
const all20 = { formula: 'passes / judged, over all 20 queries (reported beside SM-1, not SM-1)', ...score(queries.map(q => q.id)) }
writeFileSync(RESULTS_FILE, JSON.stringify({ run, sm1, all20, verdicts }, null, 2) + '\n')

console.log('\nid   status  expect -> got')
verdicts.forEach(v => console.log(`${v.id}  ${v.status}  ${v.expect} -> ${'got' in v ? v.got : '-'}${v.sm1 ? '  [SM-1]' : ''}`))
console.log(`\nSM-1: ${sm1.pass} / ${sm1.judged} = ${sm1.percent}% (${sm1.excluded} excluded)   all 20: ${all20.pass} / ${all20.judged} = ${all20.percent}%`)
// The Lazada browser keeps the process alive.
process.exit(0)
