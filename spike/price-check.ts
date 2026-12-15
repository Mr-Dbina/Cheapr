// THROWAWAY price spot check for Lazada PH. Usage: node spike/price-check.ts
// For each query: parse the search the way the connector does, open the top row's link, and compare the price the page shows.
// Stops at the first block, never works around it.
import { setTimeout as sleep } from 'node:timers/promises'
import { chromium } from 'playwright'
import { parseLazada } from '../lib/connectors/lazada.ts'

const QUERIES: [string, string][] = [
  ['clothing', 'oversized shirt'],
  ['kitchen', 'rice cooker hanabishi'],
  ['kitchen', 'non stick frying pan'],
  ['beauty', 'lip tint'],
  ['beauty', 'sunsilk shampoo'],
  ['groceries', 'nescafe 3 in 1 coffee'],
  ['home', 'bed sheet queen size'],
  ['sports', 'yoga mat'],
  ['sports', 'molten basketball'],
  ['electronics', 'xiaomi redmi buds 6'],
]
const GAP_MS = 5000
const BLOCKED = /_____tmd_____\/punish/

const browser = await chromium.launch({ channel: 'chrome', headless: false })
const page = await browser.newPage()
const rows: string[] = []
try {
  for (const [kind, q] of QUERIES) {
    const list = page.waitForResponse(r => r.url().includes('ajax=true') && r.url().includes('q='), { timeout: 30_000 })
    await page.goto(`https://www.lazada.com.ph/catalog/?q=${encodeURIComponent(q)}`, { waitUntil: 'domcontentloaded' })
    const body = await (await list).json().catch(() => null)
    if (BLOCKED.test(page.url()) || !body?.mods?.listItems) { console.log(`STOP  blocked or no list on "${q}": ${page.url()}`); break }
    const [top] = parseLazada(body.mods.listItems, new Date().toISOString())
    await sleep(GAP_MS)

    await page.goto(top.url, { waitUntil: 'domcontentloaded' })
    if (BLOCKED.test(page.url())) { console.log(`STOP  blocked on product page for "${q}"`); break }
    const live = await page.waitForFunction(() => {
      const t = document.querySelector('.pdp-v2-product-price-content-salePrice-amount, .pdp-price_type_normal')?.textContent
      const k = (window as { __moduleData__?: { data?: { root?: { fields?: { primaryKey?: { skuId?: string; skuNames?: string[] } } } } } }).__moduleData__?.data?.root?.fields?.primaryKey
      return t ? { price: Number(t.replace(/[^\d.]/g, '')), sku: k?.skuId ?? null, size: k?.skuNames?.join(' / ') ?? null } : null
    }, null, { timeout: 20_000 }).then(h => h.jsonValue()).catch(() => null)
    const row = [kind, q, top.title.slice(0, 50), top.price, live?.price ?? 'not read', live?.size ?? '', live?.price === top.price ? 'yes' : 'NO', top.url].join(' | ')
    rows.push(row)
    console.log(row)
    await sleep(GAP_MS)
  }
} finally {
  await browser.close()
}
console.log(`\n${rows.filter(r => r.includes('| yes |')).length} of ${rows.length} match`)
