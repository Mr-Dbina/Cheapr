// THROWAWAY coverage test for Lazada PH. Usage: node spike/coverage.ts [max queries] [queries file]
// Saves the raw product JSON the search page loads for itself. Resumable: saved queries are skipped.
import { chromium } from 'playwright'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const queries: string[] = JSON.parse(readFileSync(process.argv[3] ?? 'spike/queries.json', 'utf8'))
const max = Number(process.argv[2] ?? queries.length)
const dir = 'spike/out/lazada'
mkdirSync(dir, { recursive: true })
const fileFor = (q: string) => `${dir}/${q.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`

const browser = await chromium.launch({ channel: 'chrome', headless: false })
const page = await browser.newPage()
let failures = 0

for (const q of queries.slice(0, max)) {
  if (existsSync(fileFor(q))) continue
  try {
    const [res] = await Promise.all([
      page.waitForResponse(r => r.url().includes('ajax=true') && r.url().includes('q='), { timeout: 30_000 }),
      page.goto(`https://www.lazada.com.ph/catalog/?q=${encodeURIComponent(q)}`, { waitUntil: 'domcontentloaded' }),
    ])
    const items = (await res.json())?.mods?.listItems
    if (!Array.isArray(items)) throw new Error(`no product list, page is ${page.url()}`)
    writeFileSync(fileFor(q), JSON.stringify(items, null, 1))
    console.log(`ok    ${q}: ${items.length}`)
  } catch (e) {
    console.log(`FAIL  ${q}: ${String(e).split('\n')[0]}`)
    // Login page or CAPTCHA: stop at once, never work around it.
    const body = await page.innerText('body').catch(() => '')
    if (page.url().includes('_____tmd_____/punish') || /captcha|slide to verify/i.test(body)) {
      console.log(`BLOCKED at ${page.url()}, stopping`); break
    }
    if (++failures === 3) { console.log('3 failures, stopping'); break }
  }
  await page.waitForTimeout(10_000 + Math.random() * 10_000)
}
await browser.close()
