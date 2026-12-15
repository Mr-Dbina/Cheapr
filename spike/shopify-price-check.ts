// A9 Shopify 10-price check (FR-6, SM-3, P-9) and the cross-store grouping check. Rules: docs/PLAN.md step A9.
// Phases, run in this order (each saves to spike/price-check-results.json):
//   node spike/shopify-price-check.ts robots          robots.txt for each store's product page paths (NFR-7)
//   node spike/shopify-price-check.ts offline-cross   cross-store groups in the saved A7, regression and hold-out fixtures (no network)
//   node spike/shopify-price-check.ts search          the 6 [A9] queries live through createSearchAll, one at a time, saved to spike/match-fixtures/a9/
//   node spike/shopify-price-check.ts sample          seeded sample of 10 rows per store from those saved rows (no network)
//   node spike/shopify-price-check.ts check [--dom <dir>]   loads each sampled product page once, one at a time, and records the verdicts
//   node spike/shopify-price-check.ts cross-live      cross-store groups in the fresh live runs, graded from spike/cross-store-grades.json
// A block stops that store at once: no retry, no rotation, no workaround. Raw page HTML goes to --dom (outside git), never to spike/.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { chromium, type Page } from 'playwright'
import { createSearchAll } from '../lib/connectors/index.ts'
import { lazadaConnector } from '../lib/connectors/lazada.ts'
import { shopifyConnector } from '../lib/connectors/shopify.ts'
import { SHOPIFY_STORES } from '../lib/connectors/stores.ts'
import { sameProduct, toResult } from '../lib/search.ts'
import type { StoreId } from '../lib/types.ts'
import { A7_SET, type Fixture, HOLDOUT_SET, loadFixture, loadQueries, REGRESSION_SET, SHOPIFY_IDS, type StoreRun } from './match-judge.ts'

// ---- Sampling rule, written before any sampling (user decision 2026-12-15) ----
// Pool per store: every row of that store with a price > 0 in the fresh A9 fixtures, read in the order of A9_QUERY_IDS (then any
// added queries), each query's rows in the order searchAll returned them. A product (same URL) in more than one query counts once,
// under the first query it appeared in. The pool is shuffled with Fisher-Yates driven by mulberry32(SEED + store index in
// SHOPIFY_STORES). The first 10 are the sample; the rest, in that shuffled order, are the replacements for rows that are not
// checkable (sold out, no price, 404). Under 10 rows: "too few to judge" after at most 3 added queries.
export const SEED = 20261215
const A9_QUERY_IDS = SHOPIFY_IDS // q01, q03, q04, q05, q07, q19
const SAMPLE_SIZE = 10
const PASS_AT = 9

// ---- Compare rule, written before any page is loaded ----
// The page price is read from the rendered product page (visible price in the product area), never from /products/*.js or
// /search/suggest.json. A row Cheapr shows without "from" is compared with the page's shown price. A "from" row is compared with
// the rendered price of the variant Cheapr names (or, with no variant name, the cheapest variant listed in the page's own
// product data), loaded as ?variant=<id>, and also with the lowest variant price in the page's product data. match = Cheapr
// price equals the rendered price exactly; the lowest-variant comparison is recorded beside it. A close price is a mismatch.
const PAGE_GAP_MS = 5000 // at least 4 s between page loads (user rule)
const USER_AGENT_TOKEN = 'cheaprbot' // robots.txt group checked first; falls back to "*"
const FIXTURES = 'spike/match-fixtures/a9'
const RESULTS = 'spike/price-check-results.json'
const CROSS_GRADES = 'spike/cross-store-grades.json'
const BLOCK_PATH = /^\/(account\/login|password|challenge)(\/|$)/

type Results = Record<string, unknown>
const load = (): Results => (existsSync(RESULTS) ? JSON.parse(readFileSync(RESULTS, 'utf8')) : {})
const save = (patch: Results) => writeFileSync(RESULTS, JSON.stringify({ ...load(), ...patch }, null, 2) + '\n')
const arg = (name: string) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined)

export function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function shuffle<T>(items: T[], seed: number): T[] {
  const out = [...items]
  const rnd = mulberry32(seed)
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// ---- robots.txt (NFR-7) ----
interface Rule { allow: boolean; path: string }
/** The rules of the group for `agent`, or of "*" when no group names it. */
export function robotsRules(txt: string, agent: string): { group: string; rules: Rule[] } {
  const groups: { agents: string[]; rules: Rule[] }[] = []
  let current: { agents: string[]; rules: Rule[] } | null = null
  for (const raw of txt.split(/\r?\n/)) {
    const m = raw.replace(/#.*/, '').match(/^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i)
    if (!m) continue
    const key = m[1].toLowerCase()
    if (key === 'user-agent') {
      if (!current || current.rules.length) groups.push(current = { agents: [], rules: [] })
      current.agents.push(m[2].toLowerCase())
    } else if ((key === 'allow' || key === 'disallow') && current) {
      if (m[2]) current.rules.push({ allow: key === 'allow', path: m[2] })
    }
  }
  const named = groups.filter(g => g.agents.some(a => a !== '*' && agent.includes(a)))
  const chosen = named.length ? named : groups.filter(g => g.agents.includes('*'))
  return { group: named.length ? named.flatMap(g => g.agents).join(',') : '*', rules: chosen.flatMap(g => g.rules) }
}

/** Longest matching rule wins, Allow wins a tie (RFC 9309). `*` matches any run, a trailing `$` ends the path. */
export function robotsAllows(rules: Rule[], pathAndQuery: string): { allowed: boolean; rule: string | null } {
  let best: Rule | null = null
  for (const r of rules) {
    const re = new RegExp('^' + r.path.split('*').map(p => p.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*').replace(/\\\$$/, '$'))
    if (!re.test(pathAndQuery)) continue
    if (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow && !best.allow)) best = r
  }
  return { allowed: !best || best.allow, rule: best ? `${best.allow ? 'Allow' : 'Disallow'}: ${best.path}` : null }
}

const robotsCache = new Map<string, Rule[]>()
async function rulesFor(origin: string) {
  if (!robotsCache.has(origin)) {
    const res = await fetch(origin + '/robots.txt', { signal: AbortSignal.timeout(20_000) })
    if (!res.ok) throw new Error(`robots.txt http ${res.status}`)
    robotsCache.set(origin, robotsRules(await res.text(), USER_AGENT_TOKEN).rules)
  }
  return robotsCache.get(origin)!
}

async function robotsPhase() {
  const out: Record<string, unknown> = {}
  for (const s of SHOPIFY_STORES) {
    const res = await fetch(s.origin + '/robots.txt', { signal: AbortSignal.timeout(20_000) })
    const txt = await res.text()
    const { group, rules } = robotsRules(txt, USER_AGENT_TOKEN)
    robotsCache.set(s.origin, rules)
    const paths = ['/products/example-handle', '/products/example-handle?variant=123', '/search/suggest.json?q=x', '/products/example-handle.js']
    const checks = Object.fromEntries(paths.map(p => [p, robotsAllows(rules, p)]))
    out[s.storeId] = { status: res.status, group, checks }
    console.log(`${s.storeId.padEnd(14)} http ${res.status} group "${group}" | ${paths.map(p => `${p} ${checks[p].allowed ? 'allowed' : `DISALLOWED (${checks[p].rule})`}`).join(' | ')}`)
    await sleep(1000)
  }
  save({ robots: { checkedAt: new Date().toISOString(), userAgentGroup: `${USER_AGENT_TOKEN}, else *`, stores: out } })
}

// ---- cross-store groups ----
function crossStore(query: string, f: Pick<Fixture, 'listings' | 'errors'>) {
  const mode = toResult(query, f).mode
  const group = mode === 'matched' ? sameProduct(query, f.listings) : []
  const stores = [...new Set(group.map(l => l.storeId))]
  return { mode, groupSize: group.length, stores, crossStore: stores.length >= 2, group: group.map(l => ({ store: l.storeId, price: l.price, title: l.title, url: l.url })) }
}

function offlineCrossPhase() {
  const sets = [A7_SET, REGRESSION_SET, HOLDOUT_SET]
  const rows = sets.flatMap(set => loadQueries(set).map(q => {
    const f = loadFixture(q.id, set)
    if (!f) return { set: set.tag, id: q.id, query: q.query, note: 'no fixture' }
    const c = crossStore(q.query, f)
    console.log(`${set.tag.padEnd(10)} ${q.id} ${q.query.padEnd(32)} ${c.mode.padEnd(8)} group ${String(c.groupSize).padStart(2)} stores ${c.stores.join(',') || '-'}${c.crossStore ? '  CROSS-STORE' : ''}`)
    return { set: set.tag, id: q.id, query: q.query, mode: c.mode, groupSize: c.groupSize, stores: c.stores, crossStore: c.crossStore, ...(c.crossStore && { group: c.group }) }
  }))
  const cross = rows.filter(r => 'crossStore' in r && r.crossStore)
  console.log(`\noffline cross-store queries: ${cross.length} (${cross.map(r => r.id).join(', ') || 'none'})`)
  save({ crossStoreOffline: { formula: 'queries whose grouped card holds listings from 2 or more stores, over all saved fixtures (A7 20, regression 3, hold-out 3)', count: cross.length, ids: cross.map(r => r.id), rows } })
}

// ---- live search ----
async function searchPhase() {
  const extra = arg('--extra')?.split('|') ?? [] // added queries for a short store, as "id=query", listed in the report before running
  const queries = [
    ...loadQueries(A7_SET).filter(q => A9_QUERY_IDS.includes(q.id)).map(q => ({ id: q.id, query: q.query })),
    ...extra.map(e => ({ id: e.split('=')[0], query: e.split('=').slice(1).join('=') })),
  ].filter(q => !arg('--only') || arg('--only')!.split(',').includes(q.id))
  mkdirSync(FIXTURES, { recursive: true })
  const ids: StoreId[] = ['lazada', ...SHOPIFY_STORES.map(s => s.storeId)]
  const blocked = new Map<StoreId, string>()
  let searchAll = createSearchAll([lazadaConnector, ...SHOPIFY_STORES.map(s => shopifyConnector(s))])
  const log: string[] = []
  for (const q of queries) {
    const started = Date.now()
    const { listings, errors } = await searchAll(q.query)
    const durationMs = Date.now() - started
    const stores: Fixture['stores'] = {}
    for (const id of ids) {
      const e = errors.find(x => x.storeId === id)
      const n = listings.filter(l => l.storeId === id).length
      stores[id] = blocked.has(id) ? { status: 'skipped', reason: `blocked earlier: ${blocked.get(id)}` }
        : e ? { status: e.blocked ? 'blocked' : 'failed', reason: e.reason } : n ? { status: 'ok', rows: n } : { status: 'empty' }
    }
    const show = (id: StoreId, s: StoreRun) => `${id} ${s.status === 'ok' ? `ok ${s.rows}` : s.status === 'empty' ? 'empty' : `${s.status} (${s.reason.split('\n')[0]})`}`
    const line = `${q.id} ${q.query} | ${ids.map(id => show(id, stores[id]!)).join(' | ')} | ${(durationMs / 1000).toFixed(1)} s`
    console.log(line)
    log.push(line)
    writeFileSync(`${FIXTURES}/${q.id}.json`, JSON.stringify({ id: q.id, query: q.query, ranAt: new Date(started).toISOString(), durationMs, stores, listings, errors } satisfies Fixture, null, 2) + '\n')
    const fresh = errors.filter(e => e.blocked && e.storeId !== 'lazada' && !blocked.has(e.storeId))
    if (fresh.length) {
      fresh.forEach(e => blocked.set(e.storeId, e.reason))
      searchAll = createSearchAll([lazadaConnector, ...SHOPIFY_STORES.filter(s => !blocked.has(s.storeId)).map(s => shopifyConnector(s))])
    }
  }
  const prev = (load().search as { log?: string[]; queries?: { id: string; query: string }[] } | undefined)
  save({ search: { ranAt: new Date().toISOString(), queries: [...(prev?.queries ?? []).filter(p => !queries.some(q => q.id === p.id)), ...queries], log: [...(prev?.log ?? []), ...log], blocked: Object.fromEntries(blocked) } })
}

// ---- sample ----
interface PoolRow { query: string; queryId: string; title: string; url: string; price: number; priceFrom: boolean; variantTitle: string | null; inStock: boolean }

function pools(queryIds: string[]): Record<string, PoolRow[]> {
  const out: Record<string, PoolRow[]> = {}
  for (const s of SHOPIFY_STORES) {
    const seen = new Set<string>()
    out[s.storeId] = []
    for (const id of queryIds) {
      const f: Fixture | null = existsSync(`${FIXTURES}/${id}.json`) ? JSON.parse(readFileSync(`${FIXTURES}/${id}.json`, 'utf8')) : null
      for (const l of f?.listings.filter(l => l.storeId === s.storeId && l.price > 0) ?? []) {
        if (seen.has(l.url)) continue
        seen.add(l.url)
        out[s.storeId].push({ query: f!.query, queryId: id, title: l.title, url: l.url, price: l.price, priceFrom: !!l.priceFrom, variantTitle: l.variantTitle, inStock: l.inStock })
      }
    }
  }
  return out
}

function samplePhase() {
  const queryIds = (load().search as { queries: { id: string }[] }).queries.map(q => q.id)
  const byStore = pools(queryIds)
  const sample: Record<string, unknown> = {}
  SHOPIFY_STORES.forEach((s, i) => {
    const order = shuffle(byStore[s.storeId], SEED + i)
    const enough = order.length >= SAMPLE_SIZE
    sample[s.storeId] = { seed: SEED + i, poolSize: order.length, enough, sample: order.slice(0, SAMPLE_SIZE), replacements: order.slice(SAMPLE_SIZE) }
    console.log(`${s.storeId.padEnd(14)} pool ${order.length} distinct priced rows${enough ? '' : '  SHORT (fewer than 10)'}`)
  })
  save({ sample: { seed: SEED, rule: 'see the sampling rule at the top of spike/shopify-price-check.ts', queryIds, stores: sample } })
}

// ---- page check ----
interface PageRead {
  status: number | null; finalUrl: string; blocked: string | null; soldOut: boolean
  shownPrice: number | null; shownFrom: string | null; candidates: { sel: string; text: string }[]
  variants: { id: number; title: string | null; price: number }[] | null; selectedVariantId: number | null; mainForm: boolean
}

/** Runs in the page. Reads the visible price in the product area, skipping compare-at (old) prices. */
async function readPage(page: Page): Promise<Omit<PageRead, 'status' | 'finalUrl' | 'blocked'>> {
  return page.evaluate(() => {
    const visible = (el: Element) => {
      const r = (el as HTMLElement).getBoundingClientRect()
      const st = getComputedStyle(el)
      return r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && st.display !== 'none'
    }
    const peso = (t: string) => {
      const m = t.replace(/\s+/g, ' ').match(/(?:₱|PHP|Php|P)\s?([\d,]+(?:\.\d{1,2})?)/)
      return m ? Number(m[1].replace(/,/g, '')) : null
    }
    // A compare-at (old) price: struck-through, or inside a price element named as a compare or old price. Only the element and its
    // ancestors up to the product area count: PCWorx puts "js-snap-compare-empty" on <html>, which says nothing about a price.
    const OLD_CLASS = /(^|[\s_-])(price[-_]*compare|compare[-_]?at|compare[-_]price|was[-_]price|old[-_]price)/i
    const isOld = (el: Element) => {
      const stop = el.closest('main, form[action*="/cart/add"]')?.parentElement ?? document.body
      for (let e: Element | null = el; e && e !== stop && e !== document.body; e = e.parentElement) {
        if (/^(s|del|strike)$/i.test(e.tagName) || OLD_CLASS.test(typeof e.className === 'string' ? e.className : '')) return true
      }
      return false
    }
    type V = { id: number; price: number; public_title?: string | null; name?: string }
    const meta = (window as unknown as { ShopifyAnalytics?: { meta?: { product?: { variants?: V[] }; selectedVariantId?: string } } }).ShopifyAnalytics?.meta
    const variants = meta?.product?.variants?.map(v => ({ id: v.id, title: v.public_title ?? null, price: v.price / 100 })) ?? null
    const selectedVariantId = meta?.selectedVariantId ? Number(meta.selectedVariantId) : null
    // The main product form is the first visible cart form whose variant id belongs to this page's product (related-product forms carry\n    // other ids; quick-view and sticky copies are hidden).
    const ids = new Set((variants ?? []).map(v => String(v.id)))
    const forms = [...document.querySelectorAll('form[action*="/cart/add"]')]
    const mainForm = forms.find(f => visible(f) && ids.has((f.querySelector('[name="id"]') as HTMLInputElement | HTMLSelectElement | null)?.value ?? '')) ?? null
    // Scopes from the form outwards, at most 6 levels, so the product's own price is found before widgets further out.
    const scopes: Element[] = []
    for (let el: Element | null = mainForm, i = 0; el && el !== document.body && i < 7; el = el.parentElement, i++) scopes.push(el)
    if (!scopes.length) scopes.push(...['.product__info-container', '.product-single__meta', '.product__info', 'main'].map(s => document.querySelector(s)).filter(e => !!e) as Element[])
    const sels = ['.main-price', '.price-item--sale', '.price-item--last', '.price-item--regular', '[data-product-price]', '[data-price]', '.product__price', '.product-single__price',
      '.product-price', '.price__current', '.price--highlight', '.price .money', 'span.money', '.price', '[itemprop="price"]']
    const candidates: { sel: string; text: string }[] = []
    let shown: number | null = null
    let shownFrom: string | null = null
    for (const [level, scope] of scopes.entries()) {
      for (const sel of sels) {
        for (const el of scope.querySelectorAll(sel)) {
          const t = (el.textContent ?? '').trim().replace(/\s+/g, ' ')
          if (!visible(el) || peso(t) === null) continue
          if (candidates.length < 12) candidates.push({ sel: `${level}:${sel}${isOld(el) ? ' [old]' : ''}`, text: t.slice(0, 80) })
          if (shown === null && !isOld(el)) { shown = peso(t); shownFrom = `${level}:${sel}` }
        }
      }
      if (shown !== null) break
    }
    const btn = mainForm?.querySelector('[type="submit"], button[name="add"]') ?? document.querySelector('form[action*="/cart/add"] [type="submit"], button[name="add"]')
    const soldOut = !!btn && ((btn as HTMLButtonElement).disabled || /sold out|unavailable|out of stock/i.test(btn.textContent ?? ''))
    return { soldOut, shownPrice: shown, shownFrom, candidates, variants, selectedVariantId, mainForm: !!mainForm }
  })
}

async function checkPhase() {
  const dom = arg('--dom') ?? join(tmpdir(), 'cheapr-a9-dom')
  mkdirSync(dom, { recursive: true })
  const r = load() as { sample: { stores: Record<string, { sample: PoolRow[]; replacements: PoolRow[]; enough: boolean; poolSize: number }> } }
  const onlyStore = arg('--store')
  const browser = await chromium.launch({ channel: 'chrome', headless: false })
  const page = await browser.newPage()
  let lastLoad = 0
  let n = 0
  async function visit(url: string) {
    const wait = lastLoad + PAGE_GAP_MS - Date.now()
    if (wait > 0) await sleep(wait)
    lastLoad = Date.now()
    const started = Date.now()
    // domcontentloaded, then a fixed settle: some stores' third-party scripts keep the load event from firing (Beyond the Box, 2026-12-15).
    const res = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45_000 }).catch((e: Error) => e)
    if (res instanceof Error) { lastLoad = Date.now(); return { read: null, error: res.message.split('\n')[0], ms: Date.now() - started, dom: null } }
    await page.waitForTimeout(4000) // let the theme's price script settle
    lastLoad = Date.now() // the gap runs from the end of one load to the start of the next
    const finalUrl = page.url()
    const title = await page.title()
    const blocked = res?.status() === 403 || res?.status() === 429 || res?.headers()['cf-mitigated'] === 'challenge' || BLOCK_PATH.test(new URL(finalUrl).pathname)
      || /just a moment|attention required|access denied/i.test(title)
      ? `${res?.status()} ${new URL(finalUrl).pathname} "${title}"` : null
    writeFileSync(join(dom, `${String(++n).padStart(3, '0')}.html`), `<!-- ${url} -->\n` + await page.content())
    const read: PageRead = { status: res?.status() ?? null, finalUrl, blocked, ...(blocked || res?.status() === 404 ? { soldOut: false, shownPrice: null, shownFrom: null, candidates: [], variants: null, selectedVariantId: null, mainForm: false } : await readPage(page)) }
    return { read, error: null, ms: Date.now() - started, dom: `${String(n).padStart(3, '0')}.html` }
  }

  const checks = (load().checks as Record<string, unknown> | undefined) ?? {}
  for (const [i, s] of SHOPIFY_STORES.entries()) {
    if (onlyStore && s.storeId !== onlyStore) continue
    const st = r.sample.stores[s.storeId]
    if (!st.enough) { checks[s.storeId] = { status: 'too few to judge', poolSize: st.poolSize }; console.log(`${s.storeId} | too few to judge (${st.poolSize} rows)`); continue }
    const rules = await rulesFor(s.origin)
    const queue = [...st.sample]
    const spare = [...st.replacements]
    const rows: Record<string, unknown>[] = []
    let blockedAt: string | null = null
    let disallowed: string | null = null
    let readerMiss: string | null = null
    while (queue.length) {
      const row = queue.shift()!
      if (readerMiss) { rows.push({ ...row, verdict: 'not run (store stopped: page not read or price not found)' }); continue }
      if (blockedAt || disallowed) { rows.push({ ...row, verdict: blockedAt ? 'not run (blocked)' : 'not run (robots.txt)' }); continue }
      const u = new URL(row.url)
      const rb = robotsAllows(rules, u.pathname + u.search)
      if (!rb.allowed) { disallowed = `${u.pathname} ${rb.rule}`; rows.push({ ...row, verdict: 'not checkable under NFR-7', robots: rb.rule }); continue }
      const firstTry = await visit(row.url)
      // A page that does not load stops the store for a look: not a block (no challenge seen), not counted, no replacement used.
      if (!firstTry.read) { readerMiss = row.url; rows.push({ ...row, verdict: `not read (${firstTry.error})`, durationMs: firstTry.ms }); console.log(`${s.storeId} | ${row.queryId} | not read: ${firstTry.error}`); continue }
      const first = { ...firstTry, read: firstTry.read }
      let measured = first
      let target: { id: number; title: string | null; price: number } | null = null
      let lowest: number | null = null
      if (!first.read.blocked && first.read.status !== 404 && row.priceFrom && first.read.variants?.length) {
        lowest = Math.min(...first.read.variants.map(v => v.price))
        target = (row.variantTitle ? first.read.variants.find(v => v.title === row.variantTitle) : null)
          ?? [...first.read.variants].sort((a, b) => a.price - b.price)[0]
        const vu = `${row.url}?variant=${target.id}`
        const vrb = robotsAllows(rules, `${u.pathname}?variant=${target.id}`)
        if (!vrb.allowed) { disallowed = `${u.pathname}?variant= ${vrb.rule}`; rows.push({ ...row, verdict: 'not checkable under NFR-7', robots: vrb.rule }); continue }
        const v = await visit(vu)
        if (!v.read) { readerMiss = vu; rows.push({ ...row, verdict: `not read (${v.error})`, durationMs: first.ms + v.ms }); console.log(`${s.storeId} | ${row.queryId} | not read: ${v.error}`); continue }
        measured = { ...v, read: v.read }
      } else if (first.read.variants?.length) lowest = Math.min(...first.read.variants.map(v => v.price))
      const pr = measured.read
      const ms = first === measured ? first.ms : first.ms + measured.ms
      let verdict: string
      if (pr.blocked) { blockedAt = pr.blocked; verdict = 'blocked' }
      else if (pr.status === 404) verdict = 'not checkable (404)'
      else if (pr.soldOut) verdict = 'not checkable (sold out)'
      // A page whose price the reader cannot find stops the store for a look at the saved page: it may be the reader, not the page.
      else if (pr.shownPrice === null) { verdict = 'not read (reader found no price)'; readerMiss = row.url }
      else verdict = pr.shownPrice === row.price ? 'match' : 'mismatch'
      const notCheckable = verdict.startsWith('not checkable')
      if (notCheckable && spare.length) queue.push(spare.shift()!)
      const entry = {
        ...row, pageUrl: measured === first ? row.url : `${row.url}?variant=${target!.id}`, httpStatus: pr.status, pagePrice: pr.shownPrice, pagePriceFrom: pr.shownFrom,
        variantOnPage: target ? { id: target.id, title: target.title, dataPrice: target.price } : null, lowestVariantPrice: lowest,
        lowestMatch: lowest === null ? null : lowest === row.price, candidates: pr.candidates, soldOut: pr.soldOut, verdict, durationMs: ms, dom: [first.dom, ...(measured === first ? [] : [measured.dom])],
        ...(notCheckable && { replacedBy: queue.at(-1)?.url ?? 'no replacement left' }),
      }
      rows.push(entry)
      const fmt = (p: number | null) => (p === null ? '-' : p.toLocaleString('en-PH', { maximumFractionDigits: 2 }))
      console.log(`${s.storeId} | ${row.queryId} | cheapr ${row.priceFrom ? 'from ' : ''}${fmt(row.price)} | page ${fmt(pr.shownPrice)}${target ? ` (variant: ${target.title ?? '-'})` : ''}${lowest !== null && row.priceFrom ? ` lowest ${fmt(lowest)}` : ''} | match ${verdict === 'match' ? 'yes' : verdict === 'mismatch' ? 'no' : verdict} | ${(ms / 1000).toFixed(1)} s`)
      if (blockedAt) console.log(`STOP  ${s.storeId} blocked: ${blockedAt}`)
    }
    const judged = rows.filter(x => x.verdict === 'match' || x.verdict === 'mismatch')
    const matches = judged.filter(x => x.verdict === 'match').length
    const status = readerMiss ? `stopped: page not read or price not found on ${readerMiss}` : blockedAt ? 'blocked' : disallowed ? 'not checkable under NFR-7' : judged.length < SAMPLE_SIZE ? 'too few to judge' : matches >= PASS_AT ? 'shipped' : 'not shipped'
    checks[s.storeId] = { seed: SEED + i, status, readerMiss, score: `${matches} of ${judged.length}`, formula: `exact matches / checked rows = ${matches} / ${judged.length}; pass at ${PASS_AT} of ${SAMPLE_SIZE}`, blockedAt, disallowed, rows }
    console.log(`${s.storeId}: ${matches} of ${judged.length} -> ${status}\n`)
    save({ checks })
  }
  await browser.close()
}

// ---- cross-store on the live runs ----
function crossLivePhase() {
  const queries = (load().search as { queries: { id: string; query: string }[] }).queries
  const grades: Record<string, { correct: boolean; reason: string }> = existsSync(CROSS_GRADES) ? JSON.parse(readFileSync(CROSS_GRADES, 'utf8')) : {}
  const rows = queries.map(q => {
    const f: Fixture = JSON.parse(readFileSync(`${FIXTURES}/${q.id}.json`, 'utf8'))
    const c = crossStore(q.query, f)
    const g = grades[q.id]
    console.log(`${q.id} ${q.query.padEnd(30)} ${c.mode.padEnd(8)} group ${c.groupSize} stores ${c.stores.join(',') || '-'}${c.crossStore ? `  CROSS-STORE grade: ${g ? (g.correct ? 'correct' : 'wrong') : 'NOT GRADED'}` : ''}`)
    if (c.crossStore) c.group.forEach(l => console.log(`    ${l.store} ${l.price} ${l.title}`))
    return { id: q.id, query: q.query, mode: c.mode, groupSize: c.groupSize, stores: c.stores, crossStore: c.crossStore, group: c.group, ...(c.crossStore && { grade: g ?? null }) }
  })
  const cross = rows.filter(r => r.crossStore)
  const allGraded = cross.every(r => r.grade)
  const met = cross.length >= 2 && allGraded && cross.every(r => r.grade!.correct)
  console.log(`\nlive cross-store queries: ${cross.length}; ${allGraded ? `all correct: ${cross.every(r => r.grade!.correct)}` : 'grades missing'} -> ${met ? 'met' : 'not met'}`)
  save({ crossStoreLive: { formula: 'met when 2 or more live A9 queries have a cross-store grouped card and every such card is graded correct by title reading', count: cross.length, ids: cross.map(r => r.id), met, rows } })
}

function selfTest() {
  const { rules } = robotsRules('User-agent: *\nDisallow: /checkout\nDisallow: /*?*variant=*&\nAllow: /products/*.js$\nDisallow: /products/*.js\n\nUser-agent: other\nDisallow: /', 'cheaprbot')
  assert.equal(robotsAllows(rules, '/products/a').allowed, true)
  assert.equal(robotsAllows(rules, '/products/a?variant=1').allowed, true)
  assert.equal(robotsAllows(rules, '/products/a?variant=1&x').allowed, false)
  assert.equal(robotsAllows(rules, '/checkout/x').allowed, false)
  assert.equal(robotsAllows(rules, '/products/a.js').allowed, true)
  assert.deepEqual(shuffle([1, 2, 3, 4, 5], SEED), shuffle([1, 2, 3, 4, 5], SEED))
  assert.notDeepEqual(shuffle([1, 2, 3, 4, 5, 6, 7, 8], SEED), shuffle([1, 2, 3, 4, 5, 6, 7, 8], SEED + 1))
  console.log('self-test ok')
}

const phase = process.argv[2]
const phases: Record<string, () => unknown> = { 'self-test': selfTest, robots: robotsPhase, 'offline-cross': offlineCrossPhase, search: searchPhase, sample: samplePhase, check: checkPhase, 'cross-live': crossLivePhase }
if (import.meta.main) {
  if (!phases[phase]) throw new Error(`phase must be one of: ${Object.keys(phases).join(', ')}`)
  await phases[phase]()
  // The Lazada browser keeps the process alive after a search.
  process.exit(0)
}
