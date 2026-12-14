// THROWAWAY: one search per site, no retries, no disguise. Records whether products and peso prices show up.
// Usage: node spike/sites.ts [comma-separated site names]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { Configuration, PlaywrightCrawler, playwrightBrowserPool } from 'crawlee'

const sites: Record<string, string> = JSON.parse(readFileSync('spike/sites.json', 'utf8'))
const only = process.argv[2]?.split(',')
const out = 'spike/out/sites.json'
mkdirSync('spike/out/shots', { recursive: true })
const results: Record<string, any> = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : {}
const save = (name: string, r: any) => {
  results[name] = r
  writeFileSync(out, JSON.stringify(results, null, 1))
  console.log([name, r.status ?? '-', `prices ${r.prices ?? 0}`, r.shopify ? 'shopify' : '', r.note ?? '', r.landed ?? '', r.sample ?? ''].join(' | '))
}

const crawler = new PlaywrightCrawler({
  browserPool: playwrightBrowserPool({ launchContext: { useChrome: true }, headless: false, useFingerprints: false }),
  configuration: new Configuration({ persistStorage: false }),
  maxConcurrency: 3,
  maxRequestRetries: 0,
  respectRobotsTxtFile: true,
  requestHandlerTimeoutSecs: 60,
  onSkippedRequest: ({ url, reason }: any) => save(Object.keys(sites).find(k => sites[k] === url) ?? url, { note: `SKIPPED ${reason}` }),
  async requestHandler({ page, request, response }) {
    await page.waitForTimeout(9_000)
    const name = request.userData.name as string
    await page.screenshot({ path: `spike/out/shots/${name}.png` }).catch(() => {})
    const r = await page.evaluate(() => {
      const t = document.body.innerText
      const prices = t.match(/(₱|PHP|Php|P)\s?\d[\d,]*(\.\d\d)?/g) ?? []
      const at = t.search(/(₱|PHP|Php)\s?\d/)
      return {
        prices: prices.length,
        title: document.title.slice(0, 80),
        shopify: 'Shopify' in window,
        note: (t.match(/captcha|verify you are human|access denied|log ?in required|are you a robot|unusual traffic|just a moment|security check|blocked|slide to|not found/i) ?? [])[0],
        sample: t.slice(Math.max(0, at - 90), at + 25).replace(/\s+/g, ' '),
        chars: t.length,
      }
    })
    save(name, { status: response?.status(), landed: page.url().slice(0, 110), ...r })
  },
  failedRequestHandler: ({ request }, e) => save(request.userData.name, { note: `FAILED ${e.message.split('\n')[0].slice(0, 140)}` }),
})
await crawler.run(Object.entries(sites).filter(([n]) => !only || only.includes(n)).map(([name, url]) => ({ url, userData: { name } })))
process.exit(0)
