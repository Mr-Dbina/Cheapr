// A7 match check (SM-1, FR-7, FR-9). Live: node spike/match-check.ts   Score saved fixtures only, no network: node spike/match-check.ts --score
// Rerun some queries live and keep the rest of the run: --only q19   The hold-out set (own files, never tuned on): --holdout
// The A8b regression set (h01, h02, tuned on, own files): --regression
// Live runs the queries one at a time through searchAll (Lazada's own queue keeps 4 s between searches) and saves each
// query's rows to the set's fixture folder exactly as the stores returned them. A Lazada block stops the run, never retried.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createSearchAll } from '../lib/connectors/index.ts'
import { lazadaConnector } from '../lib/connectors/lazada.ts'
import { shopifyConnector } from '../lib/connectors/shopify.ts'
import { SHOPIFY_STORES } from '../lib/connectors/stores.ts'
import type { StoreId } from '../lib/types.ts'
import {
  A7_SET, type Fixture, fixturePath, HOLDOUT_SET, judge, REGRESSION_SET, loadFixture, loadGrades, loadQueries, SHOPIFY_IDS, SM1_IDS, type StoreRun,
} from './match-judge.ts'

const set = process.argv.includes('--holdout') ? HOLDOUT_SET : process.argv.includes('--regression') ? REGRESSION_SET : A7_SET
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1]?.split(',') : null
const queries = loadQueries(set)
const STORE_IDS: StoreId[] = ['lazada', ...SHOPIFY_STORES.map(s => s.storeId)]

/** notes: why a saved fixture is not a full live run, such as a rerun that kept the older fixture. */
interface Run { log: string[]; ranAt: string; stopped: string | null; notRun: Record<string, string>; reruns?: string[]; notes?: Record<string, string> }

if (only && only.some(id => !queries.some(q => q.id === id))) throw new Error(`--only: unknown id in ${only.join(',')}`)

if (!process.argv.includes('--score')) {
  mkdirSync(set.fixtures, { recursive: true })
  // A rerun keeps the earlier run of every other query.
  const earlier: Run | null = only && existsSync(set.results) ? JSON.parse(readFileSync(set.results, 'utf8')).run : null
  const run: Run = earlier ?? { log: [], ranAt: new Date().toISOString(), stopped: null, notRun: {} }
  const blockedShopify = new Map<StoreId, string>()
  let searchAll = createSearchAll([lazadaConnector, ...SHOPIFY_STORES.map(s => shopifyConnector(s))])
  let stopped: string | null = null

  for (const q of queries.filter(q => !only || only.includes(q.id))) {
    const setLine = (line: string) => {
      const i = run.log.findIndex(l => l.startsWith(`${q.id} `))
      if (i >= 0) run.log[i] = line
      else run.log.push(line)
    }
    if (only) {
      run.reruns = [...(run.reruns ?? []), `${q.id} rerun ${new Date().toISOString()}`]
      delete run.notRun[q.id]
    }
    if (stopped) {
      run.notRun[q.id] = 'not run (blocked)'
      setLine(`${q.id} ${q.query} | not run (blocked)`)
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
    const show = (id: StoreId, s: StoreRun) => `${id} ${s.status === 'ok' ? `ok ${s.rows}` : s.status === 'empty' ? 'empty' : `${s.status} (${s.reason})`}`
    const line = `${q.id} ${q.query} | ${STORE_IDS.map(id => show(id, stores[id]!)).join(' | ')} | total ${listings.length} | ${(durationMs / 1000).toFixed(1)} s`
    console.log(line)

    // A rerun that fails at Lazada again (not a block) keeps the fixture it was meant to improve.
    if (only && stores.lazada!.status === 'failed' && loadFixture(q.id, set)) {
      const reason = (stores.lazada as { reason: string }).reason
      run.notes = { ...run.notes, [q.id]: /net::ERR_/.test(reason) ? 'Lazada not run (local Chrome error)' : `Lazada not run (${reason.split('\n')[0]})` }
      run.reruns!.push(`${q.id} rerun failed at Lazada, earlier fixture kept: ${line}`)
      console.log(`KEPT  ${q.id}: earlier fixture kept, ${run.notes[q.id]}`)
    } else {
      const fixture: Fixture = { id: q.id, query: q.query, ranAt: new Date(started).toISOString(), durationMs, stores, listings, errors }
      writeFileSync(fixturePath(q.id, set), JSON.stringify(fixture, null, 2) + '\n')
      setLine(line)
      if (run.notes) delete run.notes[q.id]
    }

    if (stores.lazada!.status === 'blocked') {
      stopped = `Lazada blocked on ${q.id}: ${errors.find(e => e.storeId === 'lazada')!.reason}`
      run.stopped = stopped
      run.notRun[q.id] = 'not judged (Lazada blocked during this query; its Shopify rows are saved)'
      console.log(`STOP  ${stopped}`)
    }
    // A blocked Shopify store is not asked again in this run.
    const newlyBlocked = errors.filter(e => e.blocked && e.storeId !== 'lazada' && !blockedShopify.has(e.storeId))
    if (newlyBlocked.length) {
      newlyBlocked.forEach(e => blockedShopify.set(e.storeId, e.reason))
      searchAll = createSearchAll([lazadaConnector, ...SHOPIFY_STORES.filter(s => !blockedShopify.has(s.storeId)).map(s => shopifyConnector(s))])
    }
  }
  writeFileSync(set.results, JSON.stringify({ run }, null, 2) + '\n')
}

// Scoring reads only the saved fixtures, so it gives the same answer offline.
const { run } = JSON.parse(readFileSync(set.results, 'utf8')) as { run: Run }
const grades = loadGrades(set)
const verdicts = queries.map(q => {
  const base = {
    id: q.id, query: q.query, expect: q.expect, tag: set.tag, sm1: set === A7_SET && SM1_IDS.includes(q.id), shopifyA9: set === A7_SET && SHOPIFY_IDS.includes(q.id),
    ...(run.notes?.[q.id] && { note: run.notes[q.id] }),
  }
  if (q.invalid) return { ...base, status: q.invalid }
  const f = loadFixture(q.id, set)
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
const allIds = queries.map(q => q.id)
const scores = set === A7_SET
  ? {
    sm1: { formula: 'SM-1 = passes / judged, over q01-q06 and q19; too-few-rows and not-run queries are excluded', ...score(SM1_IDS) },
    all20: { formula: 'passes / judged, over all 20 queries (reported beside SM-1, not SM-1)', ...score(allIds) },
  }
  : set === HOLDOUT_SET
    ? { holdout: { formula: 'hold-out = passes / judged, over the hold-out queries only; invalid queries are excluded; not part of SM-1', ...score(allIds) } }
    : { regression: { formula: 'regression = passes / judged, over h01 and h02 (tuned on in A8b); not SM-1, not hold-out', ...score(allIds) } }
writeFileSync(set.results, JSON.stringify({ run, ...scores, verdicts }, null, 2) + '\n')

console.log(`\n[${set.tag}] id   status  expect -> got`)
verdicts.forEach(v => console.log(`${v.id}  ${v.status}  ${v.expect} -> ${'got' in v ? v.got : '-'}${v.sm1 ? '  [SM-1]' : ''}${'note' in v ? `  (${v.note})` : ''}`))
for (const [name, s] of Object.entries(scores)) console.log(`${name}: ${s.pass} / ${s.judged} = ${s.percent}% (${s.excluded} excluded)`)
// The Lazada browser keeps the process alive.
process.exit(0)
