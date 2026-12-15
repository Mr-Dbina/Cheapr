// A7 match check: judges one query's saved store rows against its `expect`. Shared by spike/match-check.ts and lib/match.test.ts.
import { existsSync, readFileSync } from 'node:fs'
import type { Listing, StoreError } from '../lib/connectors/types.ts'
import { sameProduct, toResult } from '../lib/search.ts'
import type { StoreId } from '../lib/types.ts'

export type Expect = 'grouped-one-product' | 'mixed-grid' | 'no-brand-grid'
export interface MatchQuery { id: string; query: string; kind: string; why: string; expect: Expect; notes?: string }

/** What one store did for one query. */
export type StoreRun = { status: 'ok'; rows: number } | { status: 'empty' } | { status: 'failed' | 'blocked'; reason: string } | { status: 'skipped'; reason: string }

/** Exactly what searchAll returned for one query: rows are never edited. */
export interface Fixture {
  id: string
  query: string
  ranAt: string
  durationMs: number
  stores: Partial<Record<StoreId, StoreRun>>
  listings: Listing[]
  errors: StoreError[]
}

/** The grader's reading of grouped cards: listings the rule grouped that are not the searched product. */
export type Grades = Record<string, { notTheProduct: { url: string; title: string; reason: string }[]; note?: string }>

export type Verdict =
  | { status: 'pass' | 'miss'; got: 'grouped' | 'mixed-grid'; grouped: { store: StoreId; title: string; price: number; url: string }[]; wrong: string[] }
  | { status: 'too-few-rows'; rows: number }

export const QUERIES_FILE = 'spike/match-queries.json'
export const FIXTURES_DIR = 'spike/match-fixtures'
export const RESULTS_FILE = 'spike/match-results.json'
export const GRADES_FILE = 'spike/match-grades.json'
/** SM-1 is measured over these (docs/PLAN.md A6): q01 to q06 expect one grouped product, q19 a safe non-grouping. */
export const SM1_IDS = ['q01', 'q02', 'q03', 'q04', 'q05', 'q06', 'q19']
/** Fixtures A9 can reuse: these queries aim at the Shopify stores. */
export const SHOPIFY_IDS = ['q01', 'q03', 'q04', 'q05', 'q07', 'q19']
export const MIN_ROWS = 3

/** Stops with the exact problem when the query file is not 20 entries with id, query, kind, why and expect. */
export function loadQueries(): MatchQuery[] {
  const queries: unknown = JSON.parse(readFileSync(QUERIES_FILE, 'utf8'))
  if (!Array.isArray(queries) || queries.length !== 20) throw new Error(`${QUERIES_FILE}: expected 20 entries, found ${Array.isArray(queries) ? queries.length : 'no list'}`)
  queries.forEach((q, i) => {
    const missing = ['id', 'query', 'kind', 'why', 'expect'].filter(k => typeof q?.[k] !== 'string' || !q[k].trim())
    if (missing.length) throw new Error(`${QUERIES_FILE}: entry ${i + 1} is missing ${missing.join(', ')}`)
    if (!['grouped-one-product', 'mixed-grid', 'no-brand-grid'].includes(q.expect)) throw new Error(`${QUERIES_FILE}: ${q.id} has unknown expect "${q.expect}"`)
  })
  return queries
}

export const fixturePath = (id: string) => `${FIXTURES_DIR}/${id}.json`
export const loadFixture = (id: string): Fixture | null => (existsSync(fixturePath(id)) ? JSON.parse(readFileSync(fixturePath(id), 'utf8')) : null)
export const loadGrades = (): Grades => (existsSync(GRADES_FILE) ? JSON.parse(readFileSync(GRADES_FILE, 'utf8')) : {})

/**
 * Pass when the page would show what `expect` asks for: one grouped card with no listing the grader marked as another product,
 * or a mixed grid. mixed-grid and no-brand-grid look the same on the page, so both pass on a mixed grid.
 */
export function judge(q: MatchQuery, f: Pick<Fixture, 'listings' | 'errors'>, grades: Grades = {}): Verdict {
  if (f.listings.length < MIN_ROWS) return { status: 'too-few-rows', rows: f.listings.length }
  const mode = toResult(q.query, f).mode
  const grouped = mode === 'matched' ? sameProduct(q.query, f.listings).map(l => ({ store: l.storeId, title: l.title, price: l.price, url: l.url })) : []
  const badUrls = new Set(grades[q.id]?.notTheProduct.map(n => n.url))
  const wrong = grouped.filter(g => badUrls.has(g.url)).map(g => g.url)
  const got = mode === 'matched' ? 'grouped' : 'mixed-grid'
  const ok = q.expect === 'grouped-one-product' ? got === 'grouped' && !wrong.length : got === 'mixed-grid'
  return { status: ok ? 'pass' : 'miss', got, grouped, wrong }
}
