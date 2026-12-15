// Lazada PH through a real browser on this PC. Imports only Playwright and ./types, so the Supabase worker can copy it as is.
import { setTimeout as sleep } from 'node:timers/promises'
// Type only: Playwright itself loads on first use, so a host without it (Vercel) never loads it (it crashed /search there).
import type { Browser } from 'playwright'
import type { Connector, Listing } from './types'

// Everything that depends on Lazada's page lives in this block: a layout change is fixed here.
const ORIGIN = 'https://www.lazada.com.ph'
const searchUrl = (query: string) => `${ORIGIN}/catalog/?q=${encodeURIComponent(query)}`
// The search page loads its products from this JSON request.
const isListResponse = (url: string) => url.includes('ajax=true') && url.includes('q=')
const listItemsOf = (body: unknown) => (body as { mods?: { listItems?: unknown } } | null)?.mods?.listItems
const BLOCK_URL = '_____tmd_____/punish'
const BLOCK_JSON = /"action"\s*:\s*"captcha"/
const BLOCK_TEXT = /captcha|slide to verify/i
const OFFICIAL_BADGE = 'lazMall'
// LazSelects items open only in Lazada's app: the website shows "switch to the app" and no price.
// Search marks them with the "Selected by Lazada" badge, or only with pClusterType "spu" (both seen app-only on 2026-12-15).
const APP_ONLY_BADGE = 'SPU'
const APP_ONLY_CLUSTER = 'spu'
// "pdp-i123.html" opens the store's default size; "pdp-i123-s456.html" opens size 456, the one the search price is for.
const skuUrl = (pathname: string, skuId: string | null) => (skuId && /-i\d+\.html$/.test(pathname) ? pathname.replace(/\.html$/, `-s${skuId}.html`) : pathname)
const NO_BRAND = 'no brand'

const SEARCH_GAP_MS = 4000
const PAGE_TIMEOUT_MS = 30_000

export type ConnectorResult = { status: 'ok'; rows: Listing[] } | { status: 'blocked'; reason: string }

type Json = Record<string, unknown>
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)
const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)

/** "10.0K sold" is 10000. Missing or unreadable is undefined, never a guess. */
export function parseSold(v: unknown): number | undefined {
  const m = typeof v === 'string' ? v.replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*([km])?\b/i) : null
  if (!m) return undefined
  return Math.round(Number(m[1]) * (m[2] ? (m[2].toLowerCase() === 'k' ? 1e3 : 1e6) : 1))
}

/** Rows without a usable price or link are dropped and logged. Throws when the list itself is not the shape we know. */
export function parseLazada(items: unknown, lastChecked: string): Listing[] {
  if (!Array.isArray(items)) throw new Error('unexpected response')
  const byUrl = new Map<string, Listing>()
  for (const i of items as unknown[]) {
    if (!isObject(i)) throw new Error('unexpected response')
    const title = text(i.name)
    const price = Number(i.price)
    const path = text(i.itemUrl)
    if (!title || !path || !(price > 0)) {
      console.warn(`[lazada] dropped, no usable title, price or link: ${title ?? JSON.stringify(i.name)}`)
      continue
    }
    if (i.pClusterType === APP_ONLY_CLUSTER || (Array.isArray(i.icons) && i.icons.some(b => isObject(b) && b.bizType === APP_ONLY_BADGE))) {
      console.warn(`[lazada] dropped, app only (LazSelects): ${title}`)
      continue
    }
    const { hostname, pathname } = new URL(path, ORIGIN)
    if (hostname !== 'www.lazada.com.ph') {
      console.warn(`[lazada] dropped, link to ${hostname}: ${title}`)
      continue
    }
    const url = ORIGIN + skuUrl(pathname, text(i.skuId))
    if (byUrl.has(url)) continue
    const brand = text(i.brandName)
    const rating = Number(i.ratingScore)
    byUrl.set(url, {
      storeId: 'lazada',
      title,
      brand: brand && brand.toLowerCase() !== NO_BRAND ? brand : null,
      model: null,
      variantTitle: null,
      url,
      imageUrl: text(i.image) ?? undefined,
      price,
      currency: 'PHP',
      inStock: i.inStock !== false,
      official: Array.isArray(i.icons) && i.icons.some(b => isObject(b) && b.bizType === OFFICIAL_BADGE),
      rating: rating > 0 ? rating : undefined,
      soldCount: parseSold(i.itemSoldCntShow),
      lastChecked,
    })
  }
  return [...byUrl.values()]
}

// Kept on globalThis so a dev-server hot reload reuses the browser, the queue and the block.
interface State { browser?: Promise<Browser>; queue: Promise<unknown>; nextStart: number; blocked?: string }
const g = globalThis as { __cheaprLazada?: State }
const state = (g.__cheaprLazada ??= { queue: Promise.resolve(), nextStart: 0 })

function browser(): Promise<Browser> {
  // Playwright closes it when the server process exits (handleSIGINT, SIGTERM and SIGHUP are on by default).
  state.browser ??= import('playwright').then(({ chromium }) => chromium.launch({ channel: 'chrome', headless: false })).then(
    b => { b.on('disconnected', () => { state.browser = undefined }); return b },
    e => { state.browser = undefined; throw e },
  )
  return state.browser
}

async function searchOnce(query: string): Promise<ConnectorResult> {
  const context = await (await browser()).newContext()
  try {
    const page = await context.newPage()
    const first = page
      .waitForResponse(r => isListResponse(r.url()) || r.url().includes(BLOCK_URL), { timeout: PAGE_TIMEOUT_MS })
      .catch(() => null)
    await page.goto(searchUrl(query), { waitUntil: 'domcontentloaded' })
    const res = await first
    const body = res && !res.url().includes(BLOCK_URL) ? await res.text().catch(() => '') : ''
    if (res?.url().includes(BLOCK_URL) || page.url().includes(BLOCK_URL)) return { status: 'blocked', reason: 'redirected to the CAPTCHA page' }
    if (BLOCK_JSON.test(body)) return { status: 'blocked', reason: 'CAPTCHA requested' }

    let items: unknown
    try { items = listItemsOf(JSON.parse(body)) } catch { items = undefined }
    if (items === undefined) {
      if (BLOCK_TEXT.test(await page.innerText('body').catch(() => ''))) return { status: 'blocked', reason: 'CAPTCHA page shown' }
      throw new Error(res ? 'no product list in the response' : 'the product list never loaded')
    }
    return { status: 'ok', rows: parseLazada(items, new Date().toISOString()) }
  } finally {
    await context.close().catch(() => {})
  }
}

/**
 * One search at a time, SEARCH_GAP_MS apart. A block is never retried or worked around:
 * after one, every search returns blocked without opening Lazada until the server restarts.
 */
export function searchLazada(query: string, signal?: AbortSignal): Promise<ConnectorResult> {
  // Dev-only switch to see the blocked message without a real block. Production builds ignore it.
  if (process.env.CHEAPR_SIMULATE_BLOCK === '1' && process.env.NODE_ENV !== 'production') {
    console.log(`[lazada] q=${JSON.stringify(query)} status=blocked (simulated, CHEAPR_SIMULATE_BLOCK=1) rows=0 0ms`)
    return Promise.resolve({ status: 'blocked', reason: 'simulated block (CHEAPR_SIMULATE_BLOCK=1)' })
  }
  const run = state.queue.then(async (): Promise<ConnectorResult> => {
    let started = Date.now()
    const log = (status: string, rows = 0) =>
      console.log(`[lazada] q=${JSON.stringify(query)} status=${status} rows=${rows} ${Date.now() - started}ms`)
    if (state.blocked) {
      log('blocked (earlier block, restart the server to try again)')
      return { status: 'blocked', reason: state.blocked }
    }
    await sleep(Math.max(0, state.nextStart - Date.now()), undefined, { signal })
    // A search that timed out while waiting must not reach Lazada.
    signal?.throwIfAborted()
    started = Date.now()
    try {
      const result = await searchOnce(query)
      if (result.status === 'blocked') state.blocked = result.reason
      log(result.status, result.status === 'ok' ? result.rows.length : 0)
      return result
    } catch (e) {
      log(`error (${e instanceof Error ? e.message.split('\n')[0] : e})`)
      throw e
    } finally {
      state.nextStart = Date.now() + SEARCH_GAP_MS
    }
  })
  state.queue = run.catch(() => {})
  return run
}

export class BlockedError extends Error {
  name = 'BlockedError'
}

/** Lazada needs a browser on the PC running the server. Hosted servers such as Vercel have none. */
export class LocalOnlyError extends Error {
  name = 'LocalOnlyError'
}

/** Adapter for searchAll: a block becomes a BlockedError so the page can say so. */
export const lazadaConnector: Connector = {
  storeId: 'lazada',
  // The wait in the queue counts too.
  timeoutMs: 60_000,
  cacheTtlMs: 10 * 60 * 1000,
  async search(query, signal) {
    if (process.env.VERCEL) throw new LocalOnlyError('Lazada needs the local server')
    const result = await searchLazada(query, signal)
    if (result.status === 'blocked') throw new BlockedError(`Lazada blocked this search: ${result.reason}`)
    return result.rows
  },
}
