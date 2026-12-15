// THROWAWAY: save Lazada's whole search response for a few queries. Usage: node spike/capture-raw.ts "q1" "q2"
// Also saves the top row's product page HTML and visible text. Stops at the first block, never works around it.
import { mkdirSync, writeFileSync } from 'node:fs'
import { setTimeout as sleep } from 'node:timers/promises'
import { chromium } from 'playwright'

const dir = 'spike/out/lazada'
mkdirSync(dir, { recursive: true })
const slug = (q: string) => q.replace(/\W+/g, '-')
const BLOCKED = /_____tmd_____\/punish/

const browser = await chromium.launch({ channel: 'chrome', headless: false })
const page = await browser.newPage()
try {
  for (const q of process.argv.slice(2)) {
    const list = page.waitForResponse(r => r.url().includes('ajax=true') && r.url().includes('q='), { timeout: 30_000 })
    await page.goto(`https://www.lazada.com.ph/catalog/?q=${encodeURIComponent(q)}`, { waitUntil: 'domcontentloaded' })
    const body = await (await list).text()
    if (BLOCKED.test(page.url()) || /"action"\s*:\s*"captcha"/.test(body)) { console.log(`STOP blocked on "${q}"`); break }
    writeFileSync(`${dir}/raw-${slug(q)}.json`, body)
    const items = JSON.parse(body).mods?.listItems ?? []
    console.log(`${q}: ${items.length} rows, top: ${items[0]?.name} ${items[0]?.price} ${items[0]?.itemUrl}`)
    await sleep(5000)
    if (!items[0]) continue
    await page.goto(new URL(items[0].itemUrl, 'https://www.lazada.com.ph').href, { waitUntil: 'domcontentloaded' })
    if (BLOCKED.test(page.url())) { console.log(`STOP blocked on product page "${q}"`); break }
    await sleep(8000)
    writeFileSync(`${dir}/raw-${slug(q)}-pdp.html`, await page.content())
    writeFileSync(`${dir}/raw-${slug(q)}-pdp.txt`, await page.innerText('body').catch(() => ''))
    await sleep(5000)
  }
} finally {
  await browser.close()
}
