import assert from 'node:assert/strict'
import { afterEach, mock, test } from 'node:test'
import { createSearchAll } from './connectors/index.ts'
import { BlockedError, lazadaConnector, LocalOnlyError, parseLazada, parseSold } from './connectors/lazada.ts'
import { lowestVariant, parseSuggest, shopifyConnector } from './connectors/shopify.ts'
import type { Connector, Listing as StoreListing } from './connectors/types.ts'
import { rankListings } from './rank.ts'
import { sameProduct, toResult } from './search.ts'

const STORE = { storeId: 'pcworx', origin: 'https://pcworx.ph', notBrands: ['My Store'] } as const
const CHECKED = '2026-12-14T00:00:00.000Z'
const store = { ...STORE, notBrands: [...STORE.notBrands] }

const product = (over: Record<string, unknown> = {}) => ({
  title: 'Logitech G304', url: '/products/g304?_pos=1', available: true, vendor: 'Logitech',
  price: '1599.00', price_min: '1599.00', price_max: '1599.00', image: 'https://cdn.shopify.com/a.jpg', ...over,
})
const suggest = (...products: unknown[]) => ({ resources: { results: { products } } })
const item = (over: Partial<StoreListing> = {}): StoreListing => ({
  storeId: 'pcworx', title: 'Logitech G304', brand: null, model: null, variantTitle: null, url: `https://pcworx.ph/${over.title ?? 'g304'}`,
  price: 1000, currency: 'PHP', inStock: true, official: true, lastChecked: CHECKED, ...over,
})
const fake = (storeId: Connector['storeId'], search: Connector['search']): Connector => ({ storeId, search })
const reply = (body: unknown, init: ResponseInit = {}) =>
  new Response(JSON.stringify(body), { headers: { 'content-language': 'en-PH' }, ...init })

mock.method(console, 'warn', () => {})
afterEach(() => { mock.restoreAll(); mock.method(console, 'warn', () => {}) })

test('a product becomes a listing, and missing fields are null', () => {
  const [{ listing }] = parseSuggest(suggest(product({ vendor: 'My Store', image: null, available: false })), store, CHECKED)
  assert.deepEqual(listing, {
    storeId: 'pcworx', title: 'Logitech G304', brand: null, model: null, variantTitle: null, url: 'https://pcworx.ph/products/g304',
    imageUrl: undefined, price: 1599, currency: 'PHP', inStock: false, official: true, lastChecked: CHECKED,
  })
})

test('zero prices are dropped, repeated links are merged, no results is fine', () => {
  const rows = parseSuggest(suggest(product(), product({ url: '/products/g304?_pos=2' }), product({ url: '/products/free', price_min: '0.00' })), store, CHECKED)
  assert.equal(rows.length, 1)
  assert.deepEqual(parseSuggest(suggest(), store, CHECKED), [])
})

test('a changed response or a link to another site is an error, not a crash', () => {
  for (const body of [null, [], {}, suggest('x'), suggest(product({ title: 5 })), suggest(product({ available: undefined })), suggest(product({ url: 'https://evil.example/x' }))]) {
    assert.throws(() => parseSuggest(body, store, CHECKED), /unexpected response/)
  }
})

test('the lowest variant is one you can buy, if there is any', () => {
  const black = { title: 'Black', price: 90000, available: false }
  const white = { title: 'White', price: 120050, available: true }
  assert.deepEqual(lowestVariant({ variants: [black, white] }), { price: 1200.5, variantTitle: 'White' })
  assert.deepEqual(lowestVariant({ variants: [black] }), { price: 900, variantTitle: 'Black' })
  assert.equal(lowestVariant({}), null)
})

test('a price range asks for the variant, and survives when that fails', async () => {
  const ranged = suggest(product({ price_max: '2000.00' }))
  for (const [variant, title] of [[reply({ variants: [{ title: 'White', price: 159900, available: true }] }), 'White'], [reply({}, { status: 500 }), null]] as const) {
    const answers = [reply(ranged), variant]
    const calls = mock.method(globalThis, 'fetch', async () => answers.shift()!)
    const [row] = await shopifyConnector(store, 0).search('g304', AbortSignal.timeout(1000))
    assert.equal(calls.mock.callCount(), 2)
    assert.deepEqual([row.price, row.variantTitle], [1599, title])
  }
})

test('http errors and a non-PH storefront fail the store', async () => {
  mock.method(globalThis, 'fetch', async () => reply({}, { status: 429 }))
  await assert.rejects(shopifyConnector(store, 0).search('g304', AbortSignal.timeout(1000)), /http 429/)
  mock.method(globalThis, 'fetch', async () => reply(suggest(product()), { headers: { 'content-language': 'en-US' } }))
  await assert.rejects(shopifyConnector(store, 0).search('g304', AbortSignal.timeout(1000)), /PH storefront/)
})

const challengePage = (await import('node:fs')).readFileSync(new URL('./fixtures/shopify-challenge.html', import.meta.url), 'utf8')
const html = (body: string, url: string, status = 200) => {
  const res = new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8' } })
  Object.defineProperty(res, 'url', { value: url })
  return res
}

test('A1 (FR-14): a Shopify challenge page, login redirect or 403 is blocked after one request, no retry', async () => {
  for (const answer of [
    () => html(challengePage, 'https://pcworx.ph/challenge'),
    () => html('<html>Log in</html>', 'https://pcworx.ph/account/login?checkout_url=%2Fsearch'),
    () => html('<html>Forbidden</html>', 'https://pcworx.ph/search/suggest.json', 403),
  ]) {
    const calls = mock.method(globalThis, 'fetch', async () => answer())
    await assert.rejects(shopifyConnector(store, 0).search('g304', AbortSignal.timeout(1000)), (e: Error) => e.name === 'BlockedError')
    assert.equal(calls.mock.callCount(), 1)
    mock.restoreAll()
  }
})

test('A1 (FR-14): a blocked Shopify store is named as blocked and the other stores still show', async () => {
  mock.method(globalThis, 'fetch', async () => html(challengePage, 'https://pcworx.ph/challenge'))
  const searchAll = createSearchAll([shopifyConnector(store, 0), fake('datablitz', async () => [item({ storeId: 'datablitz', brand: 'Logitech' })])])
  const result = await searchAll('logitech g304')
  assert.deepEqual(result.errors.map(e => [e.storeId, e.blocked]), [['pcworx', true]])
  const r = toResult('logitech g304', result)
  assert.deepEqual([r.blocked, r.failed], [['pcworx'], []])
  assert.deepEqual(r.mode === 'matched' && r.cluster.listings.map(l => l.store), ['datablitz'])
})

test('A1 (FR-14): a block on a variant lookup blocks the store and stops its other lookups', async () => {
  const ranged = suggest(product({ price_max: '2000.00' }), product({ url: '/products/g305', price_max: '2000.00' }))
  const answers = [reply(ranged), html(challengePage, 'https://pcworx.ph/challenge'), reply({ variants: [] })]
  const calls = mock.method(globalThis, 'fetch', async () => answers.shift()!)
  await assert.rejects(shopifyConnector(store, 50).search('g304', AbortSignal.timeout(1000)), (e: Error) => e.name === 'BlockedError')
  assert.equal(calls.mock.callCount(), 2)
})

test('A1 (FR-14): a valid empty Shopify answer is no results, not blocked', async () => {
  mock.method(globalThis, 'fetch', async () => reply(suggest(), { headers: { 'content-language': 'en-PH', 'content-type': 'application/json' } }))
  assert.deepEqual(await shopifyConnector(store, 0).search('nothing', AbortSignal.timeout(1000)), [])
})

test('requests to one store are spaced out', async () => {
  const times: number[] = []
  mock.method(globalThis, 'fetch', async () => { times.push(performance.now()); return reply(suggest()) })
  const c = shopifyConnector(store, 100)
  await Promise.all(['a', 'b', 'c'].map(q => c.search(q, AbortSignal.timeout(1000))))
  assert.ok(times[1] - times[0] > 80 && times[2] - times[1] > 80, times.join())
})

test('a hanging store times out, a broken one is reported, the others still answer', async () => {
  const searchAll = createSearchAll([
    fake('datablitz', async () => [item({ storeId: 'datablitz' })]),
    fake('pcworx', () => new Promise(() => {})),
    fake('dynaquest', async () => { throw new Error('http 503') }),
  ], 50)
  // AbortSignal.timeout does not keep the process alive by itself.
  const alive = setTimeout(() => {}, 1000)
  const { listings, errors } = await searchAll('g304')
  clearTimeout(alive)
  assert.deepEqual(listings.map(l => l.storeId), ['datablitz'])
  assert.deepEqual(errors, [{ storeId: 'pcworx', reason: 'timeout' }, { storeId: 'dynaquest', reason: 'http 503' }])
})

test('answers are cached, failures are not, and bad queries send nothing', async () => {
  let good = 0, bad = 0
  const searchAll = createSearchAll([
    fake('datablitz', async () => { good++; return [] }),
    fake('pcworx', async () => { bad++; throw new Error('down') }),
  ])
  await assert.rejects(searchAll('   '), RangeError)
  await assert.rejects(searchAll('x'.repeat(81)), RangeError)
  assert.deepEqual([good, bad], [0, 0])
  await searchAll('G304')
  await searchAll(' g304 ')
  assert.deepEqual([good, bad], [1, 2])
})

// Trimmed from a real search, spike/out/lazada/rice-cooker-hanabishi.json.
const lazadaItem = (over: Record<string, unknown> = {}) => ({
  name: 'Hanabishi Rice Cooker HHRCFS Rice Cooker with Food Steamer in 7 Sizes', price: '975', priceShow: '₱975.00',
  brandName: 'Hanabishi', itemUrl: '//www.lazada.com.ph/products/pdp-i1310856161.html?search=1',
  image: 'https://ph-live-01.slatic.net/p/ba8f8f81e3bb2d21dee36a77840e2d33.jpg', ratingScore: '4.844971339239187',
  itemSoldCntShow: '10.0K sold', inStock: true, sellerName: 'Hanabishi', skuId: '4779308694',
  icons: [{ type: 'img', bizType: 'FreeshippingAndSuperSaver' }, { type: 'img', bizType: 'lazMall' }], ...over,
})

test('a Lazada item becomes a listing', () => {
  assert.deepEqual(parseLazada([lazadaItem()], CHECKED), [{
    storeId: 'lazada', title: 'Hanabishi Rice Cooker HHRCFS Rice Cooker with Food Steamer in 7 Sizes', brand: 'Hanabishi', model: null,
    variantTitle: null, url: 'https://www.lazada.com.ph/products/pdp-i1310856161-s4779308694.html',
    imageUrl: 'https://ph-live-01.slatic.net/p/ba8f8f81e3bb2d21dee36a77840e2d33.jpg', price: 975, currency: 'PHP', inStock: true,
    official: true, rating: 4.844971339239187, soldCount: 10000, lastChecked: CHECKED,
  }])
})

test('Lazada: no LazMall mark is unverified, "No Brand" is no brand, bad prices and links are dropped, never guessed', () => {
  const rows = parseLazada([
    lazadaItem({ brandName: 'No Brand', icons: [], ratingScore: '0', itemSoldCntShow: undefined, itemUrl: '//www.lazada.com.ph/products/a.html' }),
    lazadaItem({ price: '', itemUrl: '//www.lazada.com.ph/products/b.html' }),
    lazadaItem({ price: 'abc', itemUrl: '//www.lazada.com.ph/products/c.html' }),
    lazadaItem({ itemUrl: 'https://evil.example/products/d.html' }),
    lazadaItem({ itemUrl: '//www.lazada.com.ph/products/a.html?again=1' }),
  ], CHECKED)
  assert.equal(rows.length, 1)
  assert.deepEqual([rows[0].brand, rows[0].official, rows[0].rating, rows[0].soldCount], [null, false, undefined, undefined])
  assert.deepEqual(parseLazada([], CHECKED), [])
  for (const body of [null, {}, 'x', ['x']]) assert.throws(() => parseLazada(body, CHECKED), /unexpected response/)
})

test('Lazada: LazSelects items are dropped, the website cannot show their price', () => {
  // Marks trimmed from a real search, spike/out/lazada/raw-lip-tint.json and stainless-steel-tumbler.json.
  const rows = parseLazada([
    lazadaItem({ itemUrl: '//www.lazada.com.ph/products/a.html', pClusterType: 'spu', icons: [{ type: 'text', text: 'Selected by Lazada', bizType: 'SPU' }, { type: 'img', bizType: 'lazMall' }] }),
    lazadaItem({ itemUrl: '//www.lazada.com.ph/products/b.html', pClusterType: 'spu', icons: [{ type: 'img', bizType: 'lazMall' }] }),
    lazadaItem({ itemUrl: '//www.lazada.com.ph/products/c.html' }),
  ], CHECKED)
  assert.deepEqual(rows.map(r => r.url), ['https://www.lazada.com.ph/products/c.html'])
})

test('Lazada links open the size the search price is for, and fall back to the plain link', () => {
  const url = (over: Record<string, unknown>) => parseLazada([lazadaItem(over)], CHECKED)[0].url
  assert.equal(url({ skuId: undefined }), 'https://www.lazada.com.ph/products/pdp-i1310856161.html')
  assert.equal(url({ itemUrl: '//www.lazada.com.ph/products/some-name.html' }), 'https://www.lazada.com.ph/products/some-name.html')
})

test('a Shopify price range is a "from" price', () => {
  const [ranged, single] = parseSuggest(suggest(product({ price_max: '2000.00' }), product({ url: '/products/other' })), store, CHECKED)
  assert.deepEqual([ranged.listing.priceFrom, single.listing.priceFrom], [true, undefined])
  const r = toResult('logitech', { listings: [ranged.listing], errors: [] })
  assert.equal(r.mode === 'mixed' && r.listings[0].priceFrom, true)
})

test('CHEAPR_SIMULATE_BLOCK=1 returns blocked without opening Lazada, and production ignores it', async () => {
  const lazadaState = () => (globalThis as { __cheaprLazada?: { browser?: unknown; blocked?: string } }).__cheaprLazada
  mock.method(console, 'log', () => {})
  process.env.CHEAPR_SIMULATE_BLOCK = '1'
  try {
    const searchAll = createSearchAll([lazadaConnector])
    const result = await searchAll('rice cooker')
    assert.deepEqual(result.errors, [{ storeId: 'lazada', reason: 'Lazada blocked this search: simulated block (CHEAPR_SIMULATE_BLOCK=1)', blocked: true }])
    assert.equal(lazadaState()?.browser, undefined, 'no browser was started, so nothing reached Lazada')
    assert.equal(lazadaState()?.blocked, undefined, 'turning the switch off works without a restart')
    assert.deepEqual(toResult('rice cooker', result).blocked, ['lazada'])
  } finally {
    delete process.env.CHEAPR_SIMULATE_BLOCK
  }
  const source = (await import('node:fs')).readFileSync(new URL('./connectors/lazada.ts', import.meta.url), 'utf8')
  assert.match(source, /CHEAPR_SIMULATE_BLOCK === '1' && process\.env\.NODE_ENV !== 'production'/)
})

test('on Vercel Lazada is local-only, a separate state from blocked and failed', async () => {
  process.env.VERCEL = '1'
  try {
    const result = await createSearchAll([lazadaConnector])('rice cooker')
    assert.deepEqual(result.errors, [{ storeId: 'lazada', reason: 'Lazada needs the local server', localOnly: true }])
    const r = toResult('rice cooker', result)
    assert.deepEqual([r.failed, r.blocked, r.localOnly], [[], [], ['lazada']])
  } finally {
    delete process.env.VERCEL
  }
  assert.equal(new LocalOnlyError('x').name, 'LocalOnlyError')
})

test('sold counts are read, not guessed', () => {
  assert.deepEqual(['10.0K sold', '1.2M sold', '523 sold', '1,234 sold', 'sold', undefined].map(parseSold), [10000, 1200000, 523, 1234, undefined, undefined])
})

test('a blocked store is reported as blocked, not as failed', async () => {
  const searchAll = createSearchAll([fake('lazada', async () => { throw new BlockedError('Lazada blocked this search: CAPTCHA requested') })])
  const result = await searchAll('rice cooker')
  assert.deepEqual(result.errors, [{ storeId: 'lazada', reason: 'Lazada blocked this search: CAPTCHA requested', blocked: true }])
  const r = toResult('rice cooker', result)
  assert.deepEqual([r.failed, r.blocked], [[], ['lazada']])
})

test('only the searched product is matched', () => {
  const names = (q: string, ...titles: string[]) => sameProduct(q, titles.map(title => item({ title, brand: title.split(' ')[0] }))).map(l => l.title)
  assert.deepEqual(names('logitech g304',
    'Logitech G304 Lightspeed Wireless Mouse', 'Logitech G304 X Lightspeed', 'PULSAR Glass Skates For Logitech G304 / G305', 'Logitech G335 Headset',
  ), ['Logitech G304 Lightspeed Wireless Mouse'])
  assert.deepEqual(names('JBL Go 4', 'JBL Go 4 Ultra-Portable Speaker', 'JBL Go 4 DUO Ultra-Portable Speaker'), ['JBL Go 4 Ultra-Portable Speaker'])
  assert.deepEqual(names('Keychron K2', 'Keychron K2 HE Keyboard'), [])
  assert.deepEqual(names('Samsung 990 Pro', 'Samsung 990 Pro 1TB', 'Samsung 990 Pro 2TB'), [], 'sizes are different products')
  assert.deepEqual(names('Anker 20000mAh', 'Anker Zolo 20000mAh'), [], 'a size is not a model')
  assert.deepEqual(names('RTX 4060', 'MSI RTX 4060 Ventus'), [], 'no brand')
  assert.deepEqual(names('logitech g304', 'Logitech G304 Lightspeed'), ['Logitech G304 Lightspeed'], 'brand comes from the listings')
  assert.deepEqual(sameProduct('logitech g304', [item({ title: 'Logitech G304 Lightspeed' })]), [], 'no store named a brand')
})

test('any item: a brand and model match, a broad search stays mixed', () => {
  const lazada = (title: string, brand: string | null, price: number) =>
    item({ storeId: 'lazada', title, brand, price, url: `https://www.lazada.com.ph/products/${price}.html` })
  const listings = [
    lazada('Hanabishi Rice Cooker HRC-18 with Food Steamer', 'Hanabishi', 975),
    lazada('Hanabishi Pearl White Rice Cooker', 'Hanabishi', 996),
    lazada('Rice Cooker 1.8L Non-stick', null, 499),
  ]
  const matched = toResult('Hanabishi HRC-18', { listings, errors: [] })
  assert.deepEqual(matched.mode === 'matched' && matched.cluster.listings.map(l => l.price), [975])
  // A model code without a digit is not trusted as one: it stays a list, still filtered to the searched words.
  const noDigit = toResult('Hanabishi HRC', { listings, errors: [] })
  assert.deepEqual(noDigit.mode === 'mixed' && noDigit.listings.map(l => l.price), [975])
  const broad = toResult('rice cooker', { listings, errors: [] })
  assert.deepEqual(broad.mode === 'mixed' && broad.listings.map(l => l.price), [975, 996, 499])
})

test('a model code without digits counts when titles write it in capitals', () => {
  const lazada = (title: string, price: number, official = true) =>
    item({ storeId: 'lazada', title, brand: 'Hanabishi', price, official, url: `https://www.lazada.com.ph/products/${price}.html` })
  const listings = [
    lazada('Hanabishi Rice Cooker HHRCFS with Food Steamer in 7 Sizes', 975),
    // A8e (P-25): no size here; a "1.8L" title beside the 7-size listing is now split as another size.
    lazada('HANABISHI HHRCFS Rice Cooker Original', 1050, false),
    lazada('Hanabishi Classic Rice Cooker HRC-18', 996),
    lazada('Hanabishi Classic Jar Rice Cooker', 1290),
  ]
  for (const q of ['hanabishi HHRCFS', 'Hanabishi hhrcfs', 'HHRCFS hanabishi']) {
    const r = toResult(q, { listings, errors: [] })
    assert.equal(r.mode, 'matched', q)
    // Lazada keeps its cheapest official row and its cheapest unverified row.
    assert.deepEqual(r.mode === 'matched' && r.cluster.listings.map(l => [l.price, l.official]), [[975, true], [1050, false]], q)
  }
  // One title in capitals is not enough: one seller's spelling is not a model.
  assert.equal(toResult('hanabishi HHRCFS', { listings: listings.slice(0, 1), errors: [] }).mode, 'mixed')
  // An ordinary word next to the brand and in 2+ titles is still not a model, even typed in capitals.
  assert.equal(toResult('Hanabishi classic', { listings, errors: [] }).mode, 'mixed')
  assert.equal(toResult('Hanabishi CLASSIC', { listings, errors: [] }).mode, 'mixed')
  const shirts = ['Uniqlo Oversized Shirt Cotton', 'Uniqlo Oversized Shirt Linen', 'UNIQLO OVERSIZED SHIRT BLACK']
    .map((title, n) => item({ storeId: 'lazada', title, brand: 'Uniqlo', price: 500 + n, url: `https://www.lazada.com.ph/products/s${n}.html` }))
  assert.equal(toResult('oversized shirt', { listings: shirts, errors: [] }).mode, 'mixed')
  assert.equal(toResult('Uniqlo shirt', { listings: shirts, errors: [] }).mode, 'mixed')
})

// A8 rule tests use made-up titles and brands, so they do not depend on the A7 fixtures.
const acme = (...titles: string[]) =>
  titles.map((title, n) => item({ storeId: 'lazada', title, brand: 'Acme', price: 100 + n, url: `https://www.lazada.com.ph/products/acme-${n}.html` }))

test('A8 (q08): a category noun is never a model code, even when a few sellers write it in capitals', () => {
  for (const noun of ['Shampoo', 'Mouse', 'Keyboard']) {
    const up = noun.toUpperCase()
    const listings = acme(`Acme ${noun} Smooth 350ml`, `Acme ${noun} Fresh 180ml`, `Acme Black ${noun} 485ml`, `Acme ${up} Repair 90ml`,
      `Acme Silky ${up} 700ml`, `ACME ${up} SACHET`)
    for (const q of [`acme ${noun.toLowerCase()}`, `Acme ${up}`]) assert.equal(toResult(q, { listings, errors: [] }).mode, 'mixed', q)
  }
})

test('A8 (q08): a letter code written in capitals by most titles that name it is still a model', () => {
  // A8e (P-25): one size only, so the size rule does not split this capitals test (it had a 1.4L and a 10L title).
  const listings = acme('Acme Rice Cooker ZRCFS 1.4L', 'Acme ZRCFS Rice Cooker White', 'Acme Zrcfs cooker', 'Acme Classic Rice Cooker')
  // 2 of 3 titles naming it write it in capitals.
  assert.deepEqual(sameProduct('acme ZRCFS', listings).map(l => l.title), ['Acme Rice Cooker ZRCFS 1.4L', 'Acme ZRCFS Rice Cooker White', 'Acme Zrcfs cooker'])
  // 2 of 4 is not most.
  assert.deepEqual(sameProduct('acme ZRCFS', [...listings, ...acme('Acme Zrcfs steamer')]), [])
})

test('A8 (q03, q04): a title naming a second model of the same family is not grouped', () => {
  const titles = (q: string, ...ts: string[]) => sameProduct(q, acme(...ts)).map(l => l.title)
  // Code with letters: the family is its letters.
  assert.deepEqual(titles('acme ak61 keyboard',
    'Acme AK61 Keyboard Tri-Mode', 'Acme AK61 AK-71 Wireless Keyboard', 'Acme AK61 AK71 Keyboard', 'Acme AK61 / AK84 / AK100 Keyboard', 'Acme AK61 61 Keys 2.4G Keyboard',
  ), ['Acme AK61 Keyboard Tri-Mode', 'Acme AK61 61 Keys 2.4G Keyboard'])
  // Code of digits only: the family is the word before it, written apart or joined.
  assert.deepEqual(titles('acme zoom 4 speaker',
    'Acme Zoom 4 Speaker Blue', 'Acme ZOOM 4 / ZOOM 5 Speaker', 'Acme Zoom 3 / Zoom 4 Speaker', 'Acme Zoom 4 Speaker Zoom5', 'Acme Zoom 4 Speaker 5W 4 Colors',
  ), ['Acme Zoom 4 Speaker Blue', 'Acme Zoom 4 Speaker 5W 4 Colors'])
})

test('A8 (q02): a title naming an edition the search does not name is not grouped', () => {
  const titles = (q: string, ...ts: string[]) => sameProduct(q, acme(...ts)).map(l => l.title)
  assert.deepEqual(titles('acme pods 6',
    'Acme Pods 6 Wireless Earbuds', 'Acme Pods 6 Vitality Edition Earbuds', 'Acme Pods 6 Earbuds Youth Edition', 'Acme Pods 6 Limited Edition Blue',
  ), ['Acme Pods 6 Wireless Earbuds'])
  // An edition the search names is the product searched.
  assert.deepEqual(titles('acme pods 6 youth edition', 'Acme Pods 6 Youth Edition Earbuds', 'Acme Pods 6 Earbuds'), ['Acme Pods 6 Youth Edition Earbuds'])
})

test('A8 (q02): "play" or "active" right after the model code names a sub-model; elsewhere it is a feature', () => {
  const titles = (q: string, ...ts: string[]) => sameProduct(q, acme(...ts)).map(l => l.title)
  assert.deepEqual(titles('acme pods 6',
    'Acme Pods 6 Earbuds', 'Acme Pods 6 Play Earbuds', 'Acme Pods 6 Active Earbuds', 'Acme Pods 6 Earbuds Active Noise Cancellation',
    'Acme Pods 6 Earbuds 36H All-day Play',
  ), ['Acme Pods 6 Earbuds', 'Acme Pods 6 Earbuds Active Noise Cancellation', 'Acme Pods 6 Earbuds 36H All-day Play'])
  // A code with letters, and a search that names the sub-model.
  assert.deepEqual(titles('acme w5 watch', 'Acme W5 Watch', 'Acme W5 Active Watch', 'Acme W-5 Play Watch'), ['Acme W5 Watch'])
  assert.deepEqual(titles('acme pods 6 play', 'Acme Pods 6 Play Earbuds', 'Acme Pods 6 Earbuds'), ['Acme Pods 6 Play Earbuds'])
})

test('A8e (P-25, decided 2026-12-15): sizes of one model are different products; one each, no majority, is not grouped', () => {
  // Was "A8: size variants of one model still group" (expected all 3 grouped); changed by the user's P-25 decision.
  assert.deepEqual(sameProduct('acme ac18 rice cooker', acme('Acme AC18 Rice Cooker 1.4L', 'Acme AC18 Rice Cooker 10L', 'Acme AC18 Rice Cooker 1.8 Liters')), [])
})

test('A8e (q06): a size with a strict majority stays with the titles naming no size; one spelling of a size is one size', () => {
  assert.deepEqual(pad('acme ac18 rice cooker',
    'Acme AC18 Rice Cooker 1.8L', 'Acme AC18 Rice Cooker 1.8 Liters White', 'Acme AC18 Rice Cooker 10L', 'Acme AC18 Rice Cooker',
  ), ['Acme AC18 Rice Cooker 1.8L', 'Acme AC18 Rice Cooker 1.8 Liters White', 'Acme AC18 Rice Cooker'])
  assert.deepEqual(pad('acme ac18 rice cooker', 'Acme AC18 Rice Cooker 1.8L', 'Acme AC18 Rice Cooker 1.8 L', 'Acme AC18 1.8 Litres Rice Cooker'),
    ['Acme AC18 Rice Cooker 1.8L', 'Acme AC18 Rice Cooker 1.8 L', 'Acme AC18 1.8 Litres Rice Cooker'])
})

test('A8e (q06): a listing selling several sizes ("in 7 Sizes", "1.4L / 1.8L") is priced for one unknown size', () => {
  assert.deepEqual(pad('acme ac18 rice cooker', 'Acme AC18 Rice Cooker in 7 Sizes', 'Acme AC18 Rice Cooker 10L'), [])
  assert.deepEqual(pad('acme ac18 rice cooker', 'Acme AC18 Rice Cooker 1.4L / 1.8L', 'Acme AC18 Rice Cooker 10L'), [])
  // With no single size in the group there is nothing to compare: it groups as before.
  assert.equal(pad('acme ac18 rice cooker', 'Acme AC18 Rice Cooker in 7 Sizes', 'Acme AC18 Rice Cooker Steamer').length, 2)
})

test('A8e: a searched size is respected, and a number that is not a size is no size', () => {
  assert.deepEqual(pad('acme ac18 10l rice cooker', 'Acme AC18 10L Rice Cooker', 'Acme AC18 10L Rice Cooker Red', 'Acme AC18 1.8L Rice Cooker'),
    ['Acme AC18 10L Rice Cooker', 'Acme AC18 10L Rice Cooker Red'])
  assert.equal(pad('acme ac18 rice cooker', 'Acme AC18 Rice Cooker 50 Cups', 'Acme AC18 Rice Cooker 1 Year Warranty').length, 2)
})

test('A8e (h02): titles naming different part numbers are different versions; one each is not grouped', () => {
  assert.deepEqual(pad('acme 622 power bank', 'Acme 622 Powerbank (A1614)', 'Acme 622 Powerbank A1611H11'), [])
  // A1611 and A1611H11 are one part number (the letters after the number are a SKU suffix); a majority stays with titles naming none.
  assert.deepEqual(pad('acme 622 power bank', 'Acme 622 Powerbank A1611', 'Acme 622 Powerbank A1611H11', 'Acme 622 Powerbank A1614', 'Acme 622 Powerbank Blue'),
    ['Acme 622 Powerbank A1611', 'Acme 622 Powerbank A1611H11', 'Acme 622 Powerbank Blue'])
})

test('A8e: the searched code written another way is not a part number, and one part number in every title still groups', () => {
  assert.equal(pad('acme xq-zb520 headphones', 'Acme XQ-ZB520 / ZB520 Headphones', 'Acme XQ-ZB520 Headphones', 'Acme XQ-ZB520 Headphones A1234').length, 3)
  assert.equal(pad('acme 622 power bank', 'Acme 622 Powerbank A1614', 'Acme 622 Powerbank (A1614) Black').length, 2)
})

test('A8b (h01): a hyphenated code is one token; a title naming a second model of its family is not grouped', () => {
  const titles = (q: string, ...ts: string[]) => sameProduct(q, acme(...ts)).map(l => l.title)
  assert.deepEqual(titles('acme xq-zb520 headphones',
    'Acme XQ-ZB520 Wireless Headphones', 'Acme XQ-ZB520 / XQ-ZB530 Headphones', 'Acme XQ-ZB510/XQ-ZB520 Headphones', 'Acme Xq-Zb520 Headphones Black',
    'Acme XQ-ZB520 / XQ ZB520 Headphones',
  ), ['Acme XQ-ZB520 Wireless Headphones', 'Acme Xq-Zb520 Headphones Black', 'Acme XQ-ZB520 / XQ ZB520 Headphones'])
})

test('A8b (h01): a hyphenated code with one model in every title still groups', () => {
  assert.deepEqual(sameProduct('acme xq-zb520 headphones', acme('Acme XQ-ZB520 Headphones Black', 'Acme XQ-ZB520 Wireless Headphones', 'Acme Xq-Zb520 Headphones'))
    .map(l => l.price), [100, 101, 102])
  // A code of another family in the same title does not split it.
  assert.equal(sameProduct('acme xq-zb520 headphones', acme('Acme XQ-ZB520 Headphones, like the XR-100', 'Acme XQ-ZB520 Headphones')).length, 2)
})

test('A8b (h02): two adjacent searched words written as one word in a title count as both', () => {
  const titles = (q: string, ...ts: string[]) => sameProduct(q, acme(...ts)).map(l => l.title)
  assert.deepEqual(titles('acme 733 sun hat',
    'Acme 733 Sunhat Wide Brim', 'Acme 733 SunHat Beige', 'Acme 733 Sun Hat Black',
  ), ['Acme 733 Sunhat Wide Brim', 'Acme 733 SunHat Beige', 'Acme 733 Sun Hat Black'])
})

test('A8b (h02): a joined word must equal the searched pair, so other products stay out', () => {
  const titles = (q: string, ...ts: string[]) => sameProduct(q, acme(...ts)).map(l => l.title)
  assert.deepEqual(titles('acme 733 power bank',
    'Acme 733 Powerbank 5000mAh', 'Acme 733 Powerstrip Bank Holder', 'Acme 733 PowerCore Charger', 'Acme 733 Power Adapter', 'Acme 733 Powerbanks Case',
    'Acme 733 Bankpower',
  ), ['Acme 733 Powerbank 5000mAh'])
  // Only adjacent searched words join: "power" and "bank" apart in the search are not "Powerbank".
  assert.deepEqual(titles('acme power 733 bank', 'Acme 733 Powerbank'), [])
  // Words only: a code written joined ("ZOOM4" for "zoom 4") is not covered by this rule.
  assert.deepEqual(titles('acme zoom 4 speaker', 'Acme ZOOM4 Speaker', 'Acme Zoom 4 Speaker'), ['Acme Zoom 4 Speaker'])
})

test('A8b (h03): when no title carries the searched model, nothing is grouped (a safe grid)', () => {
  const listings = acme('Acme Air Fryer AF231 6.2L', 'Acme Air Fryer AF221 4.2L', 'Acme Analog Air Fryer 3.2L', 'Acme Air Fryer AF100 Black')
  assert.deepEqual(sameProduct('acme af252 air fryer', listings), [])
  assert.equal(toResult('acme af252 air fryer', { listings, errors: [] }).mode, 'mixed')
})

const pad = (q: string, ...ts: string[]) => sameProduct(q, acme(...ts)).map(l => l.title)

test('A8c (h05): one cable title and one wireless title, no majority, are not grouped (a safe grid)', () => {
  const listings = acme('Acme X5 Bluetooth Controller', 'Acme X5 Wired Controller', 'Acme X9 Controller')
  assert.deepEqual(sameProduct('acme x5 controller', listings), [])
  assert.equal(toResult('acme x5 controller', { listings, errors: [] }).mode, 'mixed')
  assert.deepEqual(pad('acme x5 controller', 'Acme X5 2.4G Controller', 'Acme X5 USB Controller'), [])
})

test('A8c: a clear majority side stays, the other side leaves, titles with no connection word stay', () => {
  assert.deepEqual(pad('acme x5 controller',
    'Acme X5 Wireless Controller', 'Acme X5 Bluetooth Controller', 'Acme X5 Wired Controller', 'Acme X5 Controller Black',
  ), ['Acme X5 Wireless Controller', 'Acme X5 Bluetooth Controller', 'Acme X5 Controller Black'])
})

test('A8c: a group where every title says "wireless" still groups, and a title with no connection word is not forced out', () => {
  assert.deepEqual(pad('acme x5 mouse', 'Acme X5 Wireless Mouse', 'Acme X5 Wireless Mouse Black', 'Acme X5 Mouse'),
    ['Acme X5 Wireless Mouse', 'Acme X5 Wireless Mouse Black', 'Acme X5 Mouse'])
  // "Bluetooth" and "Wireless" are the same side: a Bluetooth product is wireless.
  assert.deepEqual(pad('acme x5 speaker', 'Acme X5 Bluetooth Speaker', 'Acme X5 Wireless Speaker'), ['Acme X5 Bluetooth Speaker', 'Acme X5 Wireless Speaker'])
})

test('A8c: a title naming both sides (tri-mode) has no side, and a connection word named in the search is respected', () => {
  assert.deepEqual(pad('acme k61 keyboard', 'Acme K61 Wired Bluetooth 2.4G Keyboard', 'Acme K61 Wireless Keyboard'),
    ['Acme K61 Wired Bluetooth 2.4G Keyboard', 'Acme K61 Wireless Keyboard'])
  assert.deepEqual(pad('acme x5 wired controller', 'Acme X5 Wired Controller', 'Acme X5 Wired Controller USB Bluetooth', 'Acme X5 Bluetooth Controller'),
    ['Acme X5 Wired Controller', 'Acme X5 Wired Controller USB Bluetooth'])
})

test('A8d (q04): titles with different version-count words are split by majority; titles with none stay', () => {
  assert.deepEqual(pad('acme k61 keyboard',
    'Acme K61 Tri-Mode Keyboard', 'Acme K61 Keyboard Three Modes Hotswap', 'Acme K61 3-Mode Keyboard Black', 'Acme K61 Dual Mode Keyboard',
    'Acme K61 Keyboard 2.4G Wired Bluetooth',
  ), ['Acme K61 Tri-Mode Keyboard', 'Acme K61 Keyboard Three Modes Hotswap', 'Acme K61 3-Mode Keyboard Black', 'Acme K61 Keyboard 2.4G Wired Bluetooth'])
})

test('A8d: one tri-mode and one dual-mode title, no majority, are not grouped (a safe grid)', () => {
  const listings = acme('Acme K61 Tri-Mode Keyboard', 'Acme K61 2-Mode Keyboard', 'Acme K71 Keyboard')
  assert.deepEqual(sameProduct('acme k61 keyboard', listings), [])
  assert.equal(toResult('acme k61 keyboard', { listings, errors: [] }).mode, 'mixed')
})

test('A8d: a group where every title says "tri-mode", or every title says "dual mode", still groups', () => {
  assert.deepEqual(pad('acme k61 keyboard', 'Acme K61 Tri-Mode Keyboard', 'Acme K61 Trimode Keyboard Red', 'Acme K61 Triple Mode Keyboard', 'Acme K61 Keyboard'),
    ['Acme K61 Tri-Mode Keyboard', 'Acme K61 Trimode Keyboard Red', 'Acme K61 Triple Mode Keyboard', 'Acme K61 Keyboard'])
  assert.deepEqual(pad('acme k61 keyboard', 'Acme K61 Dual Mode Keyboard', 'Acme K61 Dual-Mode Keyboard', 'Acme K61 Two Modes Keyboard'),
    ['Acme K61 Dual Mode Keyboard', 'Acme K61 Dual-Mode Keyboard', 'Acme K61 Two Modes Keyboard'])
})

test('A8d: a count word counts only next to "mode", so "Dual Microphones" or "3 Colors" is no version', () => {
  assert.deepEqual(pad('acme pods 6', 'Acme Pods 6 Dual Microphones', 'Acme Pods 6 Tri-Mode Earbuds', 'Acme Pods 6 Earbuds 3 Colors'),
    ['Acme Pods 6 Dual Microphones', 'Acme Pods 6 Tri-Mode Earbuds', 'Acme Pods 6 Earbuds 3 Colors'])
  // A title naming two counts ("Dual Mode / Tri-Mode") has no version and stays, like a tri-mode title in A8c.
  assert.deepEqual(pad('acme k61 keyboard', 'Acme K61 Dual Mode / Tri-Mode Keyboard', 'Acme K61 Tri-Mode Keyboard'),
    ['Acme K61 Dual Mode / Tri-Mode Keyboard', 'Acme K61 Tri-Mode Keyboard'])
})

test('A8d: a version-count word named in the search is respected', () => {
  assert.deepEqual(pad('acme k61 dual mode keyboard', 'Acme K61 Dual Mode Keyboard', 'Acme K61 Dual Mode Keyboard Black', 'Acme K61 Tri-Mode Keyboard'),
    ['Acme K61 Dual Mode Keyboard', 'Acme K61 Dual Mode Keyboard Black'])
  assert.deepEqual(pad('acme k61 tri-mode keyboard', 'Acme K61 Tri-Mode Keyboard', 'Acme K61 Tri-Mode Dual Mode Keyboard', 'Acme K61 Dual Mode Keyboard'),
    ['Acme K61 Tri-Mode Keyboard', 'Acme K61 Tri-Mode Dual Mode Keyboard'])
})

test('Lazada keeps its cheapest official and cheapest unverified row, other stores keep one', () => {
  const rows = (...xs: [Connector['storeId'], number, boolean][]) =>
    xs.map(([storeId, price, official]) => item({ storeId, price, official, brand: 'Logitech', title: 'Logitech G304', url: `https://x.ph/${storeId}-${price}` }))
  const r = toResult('logitech g304', {
    listings: rows(['lazada', 1490, false], ['lazada', 1390, false], ['lazada', 1590, true], ['lazada', 1650, true], ['datablitz', 1600, true], ['datablitz', 1700, true]),
    errors: [],
  })
  assert.deepEqual(r.mode === 'matched' && r.cluster.listings.map(l => [l.store, l.price, l.official]),
    [['lazada', 1390, false], ['lazada', 1590, true], ['datablitz', 1600, true]])
})

test('sold-out prices are shown but never the cheapest', () => {
  const r = toResult('logitech g304', {
    listings: [item({ price: 500, inStock: false, brand: 'Logitech' }), item({ storeId: 'datablitz', price: 1600 }), item({ storeId: 'datablitz', price: 1700 })],
    errors: [{ storeId: 'dynaquest', reason: 'timeout' }],
  })
  assert.equal(r.mode, 'matched')
  if (r.mode !== 'matched') return
  assert.deepEqual(r.failed, ['dynaquest'])
  const rows = rankListings(r.cluster.listings, true)
  assert.deepEqual(rows.map(l => [l.store, l.cheapest]), [['datablitz', true], ['pcworx', false]])
  assert.ok(rankListings(r.cluster.listings.slice(1), true).every(l => !l.cheapest))
})

test('unrelated products that stores add are removed', () => {
  const r = toResult('wireless mouse', { listings: [item({ title: 'Aula Wireless Mouse' }), item({ title: 'Logitech Headset' })], errors: [] })
  assert.deepEqual(r.mode === 'mixed' && r.listings.map(l => l.title), ['Aula Wireless Mouse'])
})
