# N2: price check on 11 candidate stores

Run date: 2026-12-17. Docs only: nothing shipped, no application code changed, candidates still not in `SHIPPED_STORE_IDS` and not searched live by the app.

## Method

A9 (docs/PLAN.md): "Compare: the price Cheapr shows against the price on the rendered live product page, not the JSON endpoint the connector uses."

- Search: the repo connector `shopifyConnector` (lib/connectors/shopify.ts) unchanged, run from a scratch clone, its own User-Agent, request gap 2 s (its existing `gapMs` argument), 15 s timeout, no retries.
- Terms: fixed before the run (below). Per store, the first 10 terms of its category pool that return at least one priced result; at most 12 tried.
- Row per term (owner choice 2026-12-17, A9 style): seeded random, mulberry32, seed 20261217 + storeIndex × 100 + termIndex, over priced in-stock rows (all priced rows if none in stock). One row per term, at most 10 verifications per store.
- Page price: the A9 page reader (copied from `spike/shopify-price-check.ts`), headed Chrome, domcontentloaded plus 4 s settle, page loads at least 5 s apart. A "from" price is compared on its variant page (the listing variant, else the lowest), so one verification may load 2 pages. robots.txt checked first (NFR-7).
- Pass rule for N2 (owner choice 2026-12-17): PASS only at 10 of 10 exact matches. Note: PLAN A9 passes at 9 of 10; N2 uses the stricter rule. A close price is a miss.
- A9 stop rule applied: a page that does not load, or a page whose price the reader cannot find, stops that store's checks ("not run (store stopped)"), no replacement.
- Relevance (informational only, not part of PASS): a term is relevant if any of the first 5 result titles contains a word of the term with 3 or more letters (trailing "s" removed, case-insensitive), computed by the script.
- Raw results: JSON per store in %TEMP%\cheapr-harness (prices, counts and flags only; no product names, no response bodies). Harness not committed.

## Search terms (fixed before the run)

- fashion: t-shirt, polo shirt, jeans, shorts, hoodie, dress, jacket, cap, backpack, slippers, socks, belt.
- home: pillow, mattress, sofa, bed frame, dining table, office chair, shoe rack, wardrobe, bedsheet, comforter, side table, bookshelf.
- appliances: electric fan, refrigerator, washing machine, air conditioner, microwave oven, rice cooker, television, vacuum cleaner, air fryer, water dispenser, electric kettle, blender.
- sports: running shoes, basketball shoes, sneakers, sandals, shirt, shorts, socks, cap, backpack, jersey, yoga mat, dumbbell.
- beauty: lipstick, foundation, mascara, eyeliner, blush, concealer, setting spray, eyeshadow, lip tint, primer, sunscreen, eyebrow.
- baby: diapers, baby wipes, baby bottle, stroller, car seat, baby crib, baby lotion, formula milk, pacifier, baby shampoo, breast pump, baby carrier.
- toys: puzzle, lego, barbie, action figure, board game, stuffed toy, rc car, play doh, hot wheels, nerf, doll house, building blocks.
- pharmacy: vitamin c, paracetamol, face mask, alcohol, thermometer, hand sanitizer, multivitamins, cough syrup, bandage, blood pressure monitor, vitamin d, zinc.
- pets: dog food, cat food, cat litter, dog leash, pet bed, cat treats, dog shampoo, fish food, dog toy, pet carrier, cat scratcher, aquarium.

## Summary

| Store | Category | Class | Priced checks | Matches | Relevance (info) | Searches | Page loads | robots.txt |
|---|---|---|---|---|---|---|---|---|
| Penshoppe | fashion | PASS | 10 / 10 | 10 | 9 / 10 | 10 | 10 | allows /products/ |
| BENCH | fashion | PASS | 10 / 10 | 10 | 9 / 10 | 10 | 11 | allows /products/ |
| SM Home | home | INSUFFICIENT | 0 / 10 | 0 | 10 / 10 | 10 | 1 | allows /products/ |
| Mandaue Foam | home | INSUFFICIENT | 0 / 10 | 0 | 9 / 10 | 10 | 1 | allows /products/ |
| Robinsons Appliances | appliances | INSUFFICIENT | 0 / 10 | 0 | 2 / 10 | 10 | 1 | allows /products/ |
| Toby's Sports | sports | PASS | 10 / 10 | 10 | 9 / 10 | 10 | 10 | allows /products/ |
| Happy Skin | beauty | PASS | 10 / 10 | 10 | 9 / 10 | 10 | 13 | allows /products/ |
| Baby Company | baby | INSUFFICIENT | 0 / 10 | 0 | 10 / 10 | 10 | 1 | allows /products/ |
| Toy Kingdom | toys | INSUFFICIENT | 0 / 10 | 0 | 10 / 10 | 10 | 1 | allows /products/ |
| Southstar Drug | pharmacy | INSUFFICIENT | 0 / 10 | 0 | 10 / 10 | 10 | 1 | allows /products/ |
| Pet Express | pets | INSUFFICIENT | 0 / 10 | 0 | 10 / 10 | 10 | 1 | allows /products/ |

Requests per store: 1 robots.txt, the searches shown (each search may add up to 2 variant lookups by the connector), and the page loads shown. All within 12 searches and 10 verifications per store. No store was blocked (no 401, 403, 429, 503 or challenge seen). No store was rerun.

Cause of the 7 INSUFFICIENT results, as seen, not fixed: SM Home, Mandaue Foam, Robinsons Appliances: the A9 page reader found no price on the first product page. Baby Company: the first product page load ended in `net::ERR_ABORTED`. Toy Kingdom, Southstar Drug, Pet Express: the first page load failed with "Target page, context or browser has been closed": the headed Chrome window was gone, so these 3 stores had no page checked at all (a harness failure, not a store result). Their connector prices are recorded but unverified.

## Per store

### Penshoppe (penshoppe, fashion): PASS

| Term | Results | Connector price | Page price | Match | Relevant | Note |
|---|---|---|---|---|---|---|
| t-shirt | 10 | 999.00 | 999.00 | yes | yes |  |
| polo shirt | 10 | 699.00 | 699.00 | yes | yes |  |
| jeans | 10 | 449.00 | 449.00 | yes | yes |  |
| shorts | 10 | 399.00 | 399.00 | yes | yes |  |
| hoodie | 10 | 1424.00 | 1424.00 | yes | yes |  |
| dress | 10 | 999.00 | 999.00 | yes | yes |  |
| jacket | 10 | 1599.00 | 1599.00 | yes | yes |  |
| cap | 10 | 399.00 | 399.00 | yes | yes |  |
| backpack | 10 | 399.00 | 399.00 | yes | yes |  |
| slippers | 10 | 309.00 | 309.00 | yes | no |  |

Priced checks done: 10 of 10. Matches: 10. Relevance (informational): 9 / 10. Class: PASS.

### BENCH (bench, fashion): PASS

| Term | Results | Connector price | Page price | Match | Relevant | Note |
|---|---|---|---|---|---|---|
| t-shirt | 10 | 499.00 | 499.00 | yes | yes |  |
| polo shirt | 10 | 999.00 | 999.00 | yes | yes |  |
| jeans | 10 | 1299.00 | 1299.00 | yes | no |  |
| shorts | 10 | 974.81 | 974.81 | yes | yes | from price, variant page |
| hoodie | 10 | 999.00 | 999.00 | yes | yes |  |
| dress | 10 | 1099.00 | 1099.00 | yes | yes |  |
| jacket | 10 | 1299.00 | 1299.00 | yes | yes |  |
| cap | 10 | 439.00 | 439.00 | yes | yes |  |
| backpack | 7 | 439.00 | 439.00 | yes | yes |  |
| slippers | 10 | 1699.00 | 1699.00 | yes | yes |  |

Priced checks done: 10 of 10. Matches: 10. Relevance (informational): 9 / 10. Class: PASS.

### SM Home (smhome, home): INSUFFICIENT

| Term | Results | Connector price | Page price | Match | Relevant | Note |
|---|---|---|---|---|---|---|
| pillow | 10 | 249.00 |  |  | yes | not read (reader found no price) |
| mattress | 10 | 8398.00 |  |  | yes | not run (store stopped) |
| sofa | 10 | 27995.00 |  |  | yes | not run (store stopped) |
| bed frame | 10 | 23995.00 |  |  | yes | not run (store stopped) |
| dining table | 10 | 15995.00 |  |  | yes | not run (store stopped) |
| office chair | 10 | 1500.00 |  |  | yes | not run (store stopped) |
| shoe rack | 10 | 3299.00 |  |  | yes | not run (store stopped) |
| wardrobe | 10 | 11995.00 |  |  | yes | not run (store stopped) |
| bedsheet | 10 | 1899.50 |  |  | yes | not run (store stopped) |
| comforter | 10 | 1919.20 |  |  | yes | not run (store stopped) |

Priced checks done: 0 of 10. Matches: 0. Relevance (informational): 10 / 10. Class: INSUFFICIENT. Store stopped (A9 stop rule): reader found no price.

### Mandaue Foam (mandauefoam, home): INSUFFICIENT

| Term | Results | Connector price | Page price | Match | Relevant | Note |
|---|---|---|---|---|---|---|
| pillow | 10 | 384.00 |  |  | yes | not read (reader found no price) |
| mattress | 10 | 5430.00 |  |  | yes | from price, variant page; not run (store stopped) |
| sofa | 10 | 15680.00 |  |  | yes | not run (store stopped) |
| bed frame | 10 | 3955.00 |  |  | yes | from price, variant page; not run (store stopped) |
| dining table | 10 | 12390.00 |  |  | yes | not run (store stopped) |
| office chair | 10 | 4305.00 |  |  | yes | from price, variant page; not run (store stopped) |
| shoe rack | 10 | 4270.00 |  |  | yes | not run (store stopped) |
| wardrobe | 10 | 4655.00 |  |  | yes | not run (store stopped) |
| bedsheet | 10 | 441.00 |  |  | no | from price, variant page; not run (store stopped) |
| comforter | 10 | 913.50 |  |  | yes | from price, variant page; not run (store stopped) |

Priced checks done: 0 of 10. Matches: 0. Relevance (informational): 9 / 10. Class: INSUFFICIENT. Store stopped (A9 stop rule): reader found no price.

### Robinsons Appliances (robinsonsappliances, appliances): INSUFFICIENT

| Term | Results | Connector price | Page price | Match | Relevant | Note |
|---|---|---|---|---|---|---|
| electric fan | 10 | 1900.00 |  |  | yes | not read (reader found no price) |
| refrigerator | 10 | 16395.00 |  |  | no | not run (store stopped) |
| washing machine | 10 | 12095.00 |  |  | no | not run (store stopped) |
| air conditioner | 10 | 40999.00 |  |  | no | not run (store stopped) |
| microwave oven | 10 | 6048.00 |  |  | no | not run (store stopped) |
| rice cooker | 10 | 1748.00 |  |  | yes | not run (store stopped) |
| television | 10 | 42990.00 |  |  | no | not run (store stopped) |
| vacuum cleaner | 10 | 10998.00 |  |  | no | not run (store stopped) |
| air fryer | 10 | 7590.00 |  |  | no | not run (store stopped) |
| water dispenser | 10 | 5948.00 |  |  | no | not run (store stopped) |

Priced checks done: 0 of 10. Matches: 0. Relevance (informational): 2 / 10. Class: INSUFFICIENT. Store stopped (A9 stop rule): reader found no price.

### Toby's Sports (tobys, sports): PASS

| Term | Results | Connector price | Page price | Match | Relevant | Note |
|---|---|---|---|---|---|---|
| running shoes | 10 | 5397.00 | 5397.00 | yes | yes |  |
| basketball shoes | 10 | 2750.00 | 2750.00 | yes | yes |  |
| sneakers | 10 | 6223.00 | 6223.00 | yes | no |  |
| sandals | 10 | 1890.00 | 1890.00 | yes | yes |  |
| shirt | 10 | 1200.00 | 1200.00 | yes | yes |  |
| shorts | 10 | 849.00 | 849.00 | yes | yes |  |
| socks | 10 | 245.00 | 245.00 | yes | yes |  |
| cap | 10 | 800.00 | 800.00 | yes | yes |  |
| backpack | 10 | 1377.00 | 1377.00 | yes | yes |  |
| jersey | 10 | 3095.00 | 3095.00 | yes | yes |  |

Priced checks done: 10 of 10. Matches: 10. Relevance (informational): 9 / 10. Class: PASS.

### Happy Skin (happyskin, beauty): PASS

| Term | Results | Connector price | Page price | Match | Relevant | Note |
|---|---|---|---|---|---|---|
| lipstick | 10 | 399.00 | 399.00 | yes | no | from price, variant page |
| foundation | 10 | 499.00 | 499.00 | yes | yes |  |
| mascara | 5 | 299.00 | 299.00 | yes | yes |  |
| eyeliner | 10 | 599.00 | 599.00 | yes | yes |  |
| blush | 10 | 299.00 | 299.00 | yes | yes |  |
| concealer | 10 | 549.00 | 549.00 | yes | yes |  |
| setting spray | 10 | 549.00 | 549.00 | yes | yes |  |
| eyeshadow | 10 | 149.00 | 149.00 | yes | yes | from price, variant page |
| lip tint | 10 | 499.00 | 499.00 | yes | yes | from price, variant page |
| primer | 10 | 549.00 | 549.00 | yes | yes |  |

Priced checks done: 10 of 10. Matches: 10. Relevance (informational): 9 / 10. Class: PASS.

### Baby Company (babycompany, baby): INSUFFICIENT

| Term | Results | Connector price | Page price | Match | Relevant | Note |
|---|---|---|---|---|---|---|
| diapers | 10 | 845.00 |  |  | yes | not read (load failed); page.goto: net::ERR_ABORTED at https://babycompany.ph/products/hoppi-pure-diaper |
| baby wipes | 10 | 235.00 |  |  | yes | not run (store stopped) |
| baby bottle | 10 | 244.00 |  |  | yes | not run (store stopped) |
| stroller | 10 | 17999.00 |  |  | yes | not run (store stopped) |
| car seat | 10 | 17999.00 |  |  | yes | not run (store stopped) |
| baby crib | 10 | 8999.00 |  |  | yes | not run (store stopped) |
| baby lotion | 10 | 269.10 |  |  | yes | not run (store stopped) |
| formula milk | 10 | 223.20 |  |  | yes | not run (store stopped) |
| pacifier | 10 | 699.00 |  |  | yes | not run (store stopped) |
| baby shampoo | 10 | 485.00 |  |  | yes | not run (store stopped) |

Priced checks done: 0 of 10. Matches: 0. Relevance (informational): 10 / 10. Class: INSUFFICIENT. Store stopped (A9 stop rule): page not read.

### Toy Kingdom (toykingdom, toys): INSUFFICIENT

| Term | Results | Connector price | Page price | Match | Relevant | Note |
|---|---|---|---|---|---|---|
| puzzle | 10 | 134.10 |  |  | yes | not read (load failed); page.goto: Target page, context or browser has been closed |
| lego | 10 | 4999.00 |  |  | yes | not run (store stopped) |
| barbie | 10 | 999.75 |  |  | yes | from price, variant page; not run (store stopped) |
| action figure | 10 | 300.00 |  |  | yes | not run (store stopped) |
| board game | 10 | 299.00 |  |  | yes | not run (store stopped) |
| stuffed toy | 10 | 180.00 |  |  | yes | from price, variant page; not run (store stopped) |
| rc car | 10 | 2399.00 |  |  | yes | not run (store stopped) |
| play doh | 10 | 2249.10 |  |  | yes | not run (store stopped) |
| hot wheels | 10 | 2999.00 |  |  | yes | not run (store stopped) |
| nerf | 10 | 656.10 |  |  | yes | not run (store stopped) |

Priced checks done: 0 of 10. Matches: 0. Relevance (informational): 10 / 10. Class: INSUFFICIENT. Store stopped (A9 stop rule): page not read.

### Southstar Drug (southstar, pharmacy): INSUFFICIENT

| Term | Results | Connector price | Page price | Match | Relevant | Note |
|---|---|---|---|---|---|---|
| vitamin c | 10 | 150.00 |  |  | yes | not read (load failed); page.goto: Target page, context or browser has been closed |
| paracetamol | 10 | 16.50 |  |  | yes | not run (store stopped) |
| face mask | 10 | 130.25 |  |  | yes | not run (store stopped) |
| alcohol | 10 | 42.50 |  |  | yes | not run (store stopped) |
| thermometer | 10 | 2982.00 |  |  | yes | not run (store stopped) |
| hand sanitizer | 10 | 62.10 |  |  | yes | not run (store stopped) |
| multivitamins | 10 | 90.00 |  |  | yes | not run (store stopped) |
| cough syrup | 10 | 211.75 |  |  | yes | not run (store stopped) |
| bandage | 10 | 90.00 |  |  | yes | not run (store stopped) |
| blood pressure monitor | 10 | 1700.00 |  |  | yes | not run (store stopped) |

Priced checks done: 0 of 10. Matches: 0. Relevance (informational): 10 / 10. Class: INSUFFICIENT. Store stopped (A9 stop rule): page not read.

### Pet Express (petexpress, pets): INSUFFICIENT

| Term | Results | Connector price | Page price | Match | Relevant | Note |
|---|---|---|---|---|---|---|
| dog food | 10 | 1715.00 |  |  | yes | not read (load failed); page.goto: Target page, context or browser has been closed |
| cat food | 10 | 345.00 |  |  | yes | not run (store stopped) |
| cat litter | 10 | 349.00 |  |  | yes | not run (store stopped) |
| dog leash | 10 | 1399.00 |  |  | yes | not run (store stopped) |
| pet bed | 10 | 799.00 |  |  | yes | not run (store stopped) |
| cat treats | 10 | 107.00 |  |  | yes | not run (store stopped) |
| dog shampoo | 10 | 261.00 |  |  | yes | not run (store stopped) |
| fish food | 10 | 5700.00 |  |  | yes | not run (store stopped) |
| dog toy | 10 | 1349.00 |  |  | yes | not run (store stopped) |
| pet carrier | 10 | 799.00 |  |  | yes | not run (store stopped) |

Priced checks done: 0 of 10. Matches: 0. Relevance (informational): 10 / 10. Class: INSUFFICIENT. Store stopped (A9 stop rule): page not read.
