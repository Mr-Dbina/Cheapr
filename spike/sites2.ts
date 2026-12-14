// THROWAWAY: second pass. Part 1 types into the site's own search box. Part 2 checks product overlap between Shopify stores.
import { chromium } from 'playwright'

const homes: [string, string, string][] = [
  ['tiktokshop', 'https://shop.tiktok.com/ph', 'power bank'],
  ['beautymnl', 'https://beautymnl.com/', 'sunscreen'],
  ['shopsm', 'https://shopsm.com/', 'shirt'],
  ['robinsonsdept', 'https://robinsonsdepartmentstore.com.ph/', 'shirt'],
  ['villman', 'https://villman.com/', 'logitech'],
  ['robinsonsappliances', 'https://robinsonsappliances.com.ph/search?q=rice+cooker', ''],
]
const browser = await chromium.launch({ channel: 'chrome', headless: false })
for (const [name, url, q] of homes) {
  const page = await browser.newPage()
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30_000 })
    await page.waitForTimeout(6_000)
    if (q) {
      const box = page.locator('input[type="search"]:visible, input[placeholder*="earch" i]:visible, input[name="q"]:visible, input[name*="search" i]:visible').first()
      if (await box.count()) { await box.fill(q); await box.press('Enter'); await page.waitForTimeout(8_000) } else console.log(name, 'no visible search box')
    }
    const t = await page.innerText('body')
    console.log(name, '| prices', (t.match(/(₱|PHP|Php)\s?\d[\d,]*/g) ?? []).length, '|', page.url().slice(0, 120), '|', (await page.title()).slice(0, 60), '|', t.slice(0, 120).replace(/\s+/g, ' '))
    await page.screenshot({ path: `spike/out/shots/${name}.png` })
  } catch (e) { console.log(name, 'FAILED', String(e).split('\n')[0]) }
  await page.close()
}
await browser.close()

const pc = ['ecommerce.datablitz.com.ph', 'pcx.com.ph', 'pcworx.ph', 'dynaquestpc.com', 'www.octagon.com.ph']
const gadgets = ['powermaccenter.com', 'beyondthebox.ph', 'digitalwalker.ph', 'www.kimstore.com', 'ecommerce.datablitz.com.ph']
const shoes = ['www.tobys.com', 'titan22.com', 'rustans.com']
const checks: [string, string[]][] = [
  ['logitech g304', pc], ['logitech mx master 3s', [...pc, 'powermaccenter.com', 'digitalwalker.ph']],
  ['anker power bank 20000mah', gadgets], ['jbl go 4', gadgets], ['nike air force 1', shoes], ['adidas samba', shoes],
]
for (const [q, stores] of checks) {
  console.log(`\n# ${q}`)
  for (const host of stores) {
    try {
      const r = await fetch(`https://${host}/search/suggest.json?q=${encodeURIComponent(q)}&resources[type]=product&resources[limit]=4`, { signal: AbortSignal.timeout(20_000) })
      const p = r.ok ? (await r.json()).resources.results.products : null
      console.log(host, r.status, p ? p.map((x: any) => `₱${x.price_min ?? x.price} ${x.title.slice(0, 55)}${x.available ? '' : ' (sold out)'}`).join(' ; ') || 'none' : '')
    } catch (e) { console.log(host, String(e).slice(0, 80)) }
    await new Promise(r => setTimeout(r, 1500))
  }
}
