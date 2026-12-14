// THROWAWAY: does Playwright + Crawlee work on each site? One request each, no retries, no disguise.
import { Configuration, PlaywrightCrawler, playwrightBrowserPool } from 'crawlee'

const crawler = new PlaywrightCrawler({
  browserPool: playwrightBrowserPool({ launchContext: { useChrome: true }, headless: false, useFingerprints: false }),
  configuration: new Configuration({ persistStorage: false }),
  maxConcurrency: 1,
  maxRequestRetries: 0,
  respectRobotsTxtFile: true,
  preNavigationHooks: [async ({ page, request }) => {
    page.on('response', async r => {
      if (!r.url().includes('ajax=true')) return
      const mods = (await r.json().catch(() => null))?.mods
      if (mods?.listItems) request.userData.items = mods.listItems
    })
  }],
  async requestHandler({ page, request }) {
    await page.waitForTimeout(10_000)
    const items = request.userData.items as any[] | undefined
    console.log(JSON.stringify({
      asked: request.url, landed: page.url().slice(0, 90), products: items?.length ?? 0,
      sample: items?.slice(0, 3).map(i => `${i.priceShow} ${i.name.slice(0, 60)} [${i.sellerName}]`),
      text: items ? undefined : (await page.innerText('body')).slice(0, 250),
    }, null, 1))
  },
  failedRequestHandler({ request }, e) { console.log('FAILED', request.url, e.message.split('\n')[0]) },
})

await crawler.run([
  'https://www.lazada.com.ph/catalog/?q=maybelline%20fit%20me%20foundation',
  'https://shopee.ph/search?keyword=maybelline%20fit%20me%20foundation',
])
