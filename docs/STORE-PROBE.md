# Store probe — Shopify `/products.json` candidates

Read-only probe of candidate Philippine store domains for the Shopify connector
(`lib/connectors/shopify.ts`). One `GET /products.json?limit=5` per store,
sequential (≥2s apart), 15s timeout, max 3 redirects,
UA `CheaprProbe/1.0 (personal price comparison tool; single request per store)`.
Date: 2026-12-16.

N0b (same day) probed the remaining owner candidates with the same rules, one
request per store, and records HTTP status and whether the response carried an
`x-shopid` or `x-sorting-hat-shopid` header. No response bodies, prices or
product text are stored.

## Class legend

| Class | Meaning |
|---|---|
| A | Shopify JSON, products returned |
| A2 | Shopify JSON, empty products |
| B | Reachable but not Shopify (404 / HTML) |
| C | Blocked (403/429/etc.) |
| D | Unreachable (DNS, TLS, timeout) |
| E | Domain not verified |
| X | Not probed (marketplace/aggregator) |

## Results (N0)

| Store | Domain | Class | Notes |
|---|---|---|---|
| Happy Skin | happyskincosmetics.com | A | 5 products |
| GRWM Cosmetics | grwmcosmetics.com.ph | A | 5 products |
| The Body Shop PH | thebodyshop.com.ph | A | 5 products |
| Toby's Sports | tobys.com | A | 5 products |
| World Balance | worldbalance.com.ph | A | 5 products |
| Res Toe Run | restoerun.com | A | 5 products; added by N0, not on owner's list |
| RUNNR | runnr.com.ph | A | 5 products; sibling of Toby's (Quorum) |
| Urban Athletics | urbanathletics.com.ph | A | 5 products; sibling of Toby's (Quorum); added by N0, not on owner's list |
| Baby Company | babycompany.ph | A | 5 products |
| Baby Company (alt) | babycompany.com.ph | A | 5 products; same retailer, pick one domain; added by N0, not on owner's list |
| Pet Express | petexpress.com.ph | A | 5 products |
| Octagon Computer Superstore | octagon.com.ph | A | 5 products |
| Vice Cosmetics | vicecosmetics.com | B | 404 on products.json; site is Wix landing page |
| Human Nature | humanheartnature.com | B | 404; not Shopify |
| Sephora PH | sephora.ph | B | 404; not Shopify |
| Watsons PH | watsons.com.ph | B | 404; not Shopify |
| SM Markets | smmarkets.ph | B | 404; not Shopify |
| Robinsons Supermarket | robinsonssupermarket.com.ph | B | 404; no online catalog |
| Landers Superstore | landers.ph | B | 200 HTML; Magento-style, not Shopify |
| ShopMetro | shopmetro.ph | B | 404; WooCommerce; N0b: this is the Metro Supermarket online store (Metro Retail Stores Group), so it is the owner's "Metro Supermarket" row |
| WalterMart Delivery | waltermartdelivery.com.ph | B | 404; not Shopify |
| Mercury Drug | mercurydrug.com | B | 404; form-based ordering, no catalog |
| S&R Membership Shopping | snrshopping.com | D | DNS ENOTFOUND |
| Puregold | puregold.com.ph | D | TLS CERT_HAS_EXPIRED; corporate site anyway |

## Results (N0b)

Domains were checked by web search against the store's own pages or press
coverage before any request. Class E means no request was made. "Shopify hdr" =
`x-shopid` or `x-sorting-hat-shopid` present in any response of the request.

| Store | Category | Domain | HTTP | Class | Shopify hdr | Notes |
|---|---|---|---|---|---|---|
| Penshoppe | Fashion | penshoppe.com | 200 | A | no | 5 products; first has title and variant price |
| BENCH | Fashion | shop.bench.com.ph | 200 | A | no | 5 products; first has title and variant price |
| Oxygen | Fashion | oxgnfashion.com | 200 | A | no | 5 products; first has title and variant price; brand now OXGN |
| Plains & Prints | Fashion | plainsandprints.com | 200 | A | no | 5 products; first has title and variant price |
| Uniqlo Philippines | Fashion | uniqlo.com/ph/en | 404 | B | no | not Shopify products.json |
| H&M Philippines | Fashion | www2.hm.com/en_ph | 404 | B | no | not Shopify products.json |
| Zara Philippines | Fashion | zara.com/ph/en | 404 | C | no | marker "captcha" in a 404 HTML page; may be an embedded widget rather than a block (not verified) |
| ForMe | Fashion | — | — | E | — | only 2009–2011 press names forme.com.ph; no current source |
| Memo | Fashion | — | — | E | — | only a third-party brand wiki names a domain; not confirmed |
| Regatta | Fashion | regattalifestyle.com | 200 | A | no | 5 products; first has title and variant price |
| Surplus Shop | Fashion | — | — | E | — | no official web store domain found (marketplace stores only) |
| Cotton On Philippines | Fashion | — | — | E | — | no Philippine storefront found on cottonon.com |
| Bayo | Fashion | styleshops.com.ph | 200 | A | no | 5 products; first has title and variant price; Bayo Group multi-brand store |
| Kultura | Fashion | kulturafilipino.com | 200 | A | no | 5 products; first has title and variant price |
| Zalora | Fashion | zalora.com.ph | 404 | B | no | not Shopify products.json |
| SHEIN | Fashion | m.shein.com/ph | 404 | B | no | 404 with JSON body; not Shopify products.json |
| SM Store | Department and home | shopsm.com | 404 | B | no | not Shopify products.json |
| Rustan's | Department and home | rustans.com | 200 | A | no | 5 products; first has title and variant price |
| IKEA Philippines | Department and home | ikea.com/ph/en | 404 | B | no | not Shopify products.json |
| SM Home | Department and home | smhome.ph | 200 | A | no | 5 products; first has title and variant price |
| Our Home | Department and home | ourhome.ph | 200 | A | no | 5 products; first has title and variant price |
| Wilcon Depot | Department and home | shop.wilcon.com.ph | 404 | C | no | marker "captcha" in a 404 HTML page; may be an embedded widget rather than a block (not verified) |
| AllHome | Department and home | allhome.com.ph | — | D | — | DNS ENOTFOUND for www.allhome.com.ph |
| Mandaue Foam | Department and home | mandauefoam.ph | 200 | A | no | 5 products; first has title and variant price |
| Abenson | Appliances and hardware | abenson.com | 202 | B | no | 202 HTML, no JSON; no challenge marker matched; one older source names abenson.com.ph |
| Ansons | Appliances and hardware | ansons.ph | 403 | C | no | marker "cf-chl" (Cloudflare challenge) |
| Robinsons Appliances | Appliances and hardware | robinsonsappliances.com.ph | 200 | A | no | 5 products; first has title and variant price |
| Handyman | Appliances and hardware | handyman.com.ph | 503 | C | no | 503 with JSON content type; no marker |
| Ace Hardware | Appliances and hardware | acehardware.ph | 404 | B | no | not Shopify products.json |
| CW Home Depot | Appliances and hardware | — | — | E | — | one third-party mention of a domain; no online store confirmed |
| Furniture Source | Appliances and hardware | — | — | E | — | only social media pages found |
| Sports Central | Sports | sportscentral.ph | 200 | A | no | 5 products; first has title and variant price |
| Decathlon Philippines | Sports | decathlon.ph | 404 | B | no | not Shopify products.json |
| Olympic Village | Sports | olympicvillageunited.com | 200 | A | no | 5 products; first has title and variant price |
| Chris Sports | Sports | chrissports.com | 200 | A | no | 5 products; first has title and variant price |
| Nike Philippines | Sports | nike.com/ph | 404 | B | no | not Shopify products.json |
| Adidas Philippines | Sports | adidas.com.ph | 404 | B | no | not Shopify products.json |
| Puma Philippines | Sports | ph.puma.com | 404 | B | no | not Shopify products.json |
| ASICS Philippines | Sports | asics.com/ph/en-ph | 404 | C | no | marker "captcha" in a 404 HTML page; may be an embedded widget rather than a block (not verified) |
| Mizuno Philippines | Sports | phl.mizuno.com | 200 | A | no | 5 products; first has title and variant price |
| New Balance Philippines | Sports | — | — | E | — | no Philippine domain found (marketplace stores only) |
| The North Face Philippines | Sports | — | — | E | — | no Philippine domain found |
| BeautyMNL | Beauty | beautymnl.com | 404 | B | no | not Shopify products.json; reports say operations halted in 2023 |
| LOOK At Me | Beauty | lookatme.com.ph | 404 | B | no | not Shopify products.json |
| Sunnies Face | Beauty | — | — | E | — | linked from Sunnies Studios, but own domain not confirmed |
| Shopwise | Grocery | shopwise.com.ph | — | D | — | TLS ERR_TLS_CERT_ALTNAME_INVALID |
| Marketplace | Grocery | — | — | E | — | ambiguous name; Marketplace by Rustan's had no web store found |
| DALI Everyday Grocery | Grocery | dali.ph | 404 | B | no | not Shopify products.json |
| MetroMart | Grocery | metromart.com | 404 | B | no | delivery app; not Shopify products.json |
| Pick.A.Roo | Grocery | pickaroo.com | 404 | B | no | delivery app; 2 redirects on the same domain; not Shopify products.json |
| PC Express | Tech | pcx.com.ph | 200 | A | no | 5 products; first has title and variant price |
| VillMan Computers | Tech | shop.villman.com | 200 | A | no | 5 products; first has title and variant price |
| Game One PH | Tech | — | — | E | — | gameone.ph not confirmed (marketplace store only) |
| Power Mac Center | Tech | powermaccenter.com | 200 | A | no | 5 products; first has title and variant price |
| Silicon Valley | Tech | siliconvalley.com.ph | 404 | B | no | not Shopify products.json |
| Kimstore | Tech | kimstore.com | 200 | A | no | 5 products; first has title and variant price |
| Rusty Lopez | Shoes | — | — | E | — | only 2012 press names a domain |
| CLN | Shoes | cln.com.ph | 200 | A | no | 5 products; first has title and variant price |
| Mario D' Boro | Shoes | — | — | E | — | no official site found |
| Sperry Philippines | Shoes | — | — | E | — | no Philippine site found; sperry.com is global |
| Payless Philippines | Shoes | payless.ph | 200 | A | no | 5 products; first has title and variant price |
| Crocs Philippines | Shoes | crocs.com.ph | 200 | A | no | 5 products; first has title and variant price |
| Skechers Philippines | Shoes | ph.skechers.com | 404 | B | no | not Shopify products.json |
| Toy Kingdom | Baby and toys | toykingdom.ph | 200 | A | no | 5 products; first has title and variant price; toykingdom.com.ph also exists, not requested |
| Toys R Us Philippines | Baby and toys | — | — | E | — | official site URL not found |
| Mothercare Philippines | Baby and toys | — | — | E | — | mothercare.com.ph not confirmed |
| Hello Baby | Baby and toys | — | — | E | — | no Philippine store of this name found |
| The Parenting Emporium | Baby and toys | — | — | E | — | no website found |
| Southstar Drug | Pharmacy and wellness | southstardrug.com.ph | 200 | A | no | 5 products; first has title and variant price |
| Rose Pharmacy | Pharmacy and wellness | rosepharmacy.com | 404 | C | no | 1 redirect to www; marker "cf-chl" in a 404 page; may be a standard Cloudflare script rather than a block (not verified) |
| Healthy Options | Pharmacy and wellness | shop.healthyoptions.com.ph | 200 | A | no | 5 products; first has title and variant price |
| Pet Warehouse | Pets | petwarehouse.ph | 404 | B | no | not Shopify products.json |
| Lazada | Marketplace | — | — | X | — | already in the app (local Playwright connector) |
| Shopee | Marketplace | — | — | X | — | out of v1 |
| TikTok Shop | Marketplace | — | — | X | — | marketplace, not Shopify by design |
| Amazon Philippines | Marketplace | — | — | X | — | marketplace, not Shopify by design |
| Carousell Philippines | Marketplace | — | — | X | — | marketplace, not Shopify by design |
| DataBlitz | Tech | — | — | X | — | already shipped; tested in A9 |
| DynaQuest PC | Tech | — | — | X | — | already shipped; tested in A9 |
| Beyond the Box | Tech | — | — | X | — | tested in A9; not shipped (P-23) |

No final host was on a different registrable domain. No response in N0b carried
`x-shopid` or `x-sorting-hat-shopid`, including the 26 class A stores, so a
missing header says nothing about Shopify here.

## Counts

Counted from table rows (N0: 24 rows, N0b: 80 rows, total 104):

| Class | N0 | N0b | Total |
|---|---|---|---|
| A | 12 | 26 | 38 |
| A2 | 0 | 0 | 0 |
| B | 10 | 20 | 30 |
| C | 0 | 6 | 6 |
| D | 2 | 2 | 4 |
| E | 0 | 18 | 18 |
| X | 0 | 8 | 8 |
| **Rows** | **24** | **80** | **104** |

Stores actually requested: **78** (24 in N0, 54 in N0b). The earlier line said
"26 probed", but N0's own request list and results log hold 24 stores, and its
counts (12 + 10 + 2) also add to 24; "26" was a miscount, not two missing rows.

Class C stores (no retry made): Zara Philippines, Wilcon Depot, Ansons,
Handyman, ASICS Philippines, Rose Pharmacy. Only Ansons (403) and Handyman (503)
returned a blocking status; the other four returned 404 with a marker string in
the page.

## Connector note

Class A on `/products.json` does **not** prove the shipped connector works: the
existing connector queries `/search/suggest.json`. Verify that endpoint per
store before adding to `lib/connectors/stores.ts`.

## Proposed connector additions (proposal only, not a decision; pending `/search/suggest.json` check and A9 10-price check)

All 38 class A stores from N0 and N0b, by category:

- Fashion: Penshoppe, BENCH, Oxygen, Plains & Prints, Regatta, Bayo (styleshops.com.ph), Kultura
- Department and home: Rustan's, SM Home, Our Home, Mandaue Foam
- Appliances and hardware: Robinsons Appliances
- Sports: Toby's Sports, RUNNR, Urban Athletics, Res Toe Run, Sports Central, Olympic Village, Chris Sports, Mizuno Philippines
- Shoes: World Balance, CLN, Payless Philippines, Crocs Philippines
- Beauty: Happy Skin, GRWM Cosmetics, The Body Shop PH
- Tech: Octagon Computer Superstore, PC Express, VillMan Computers, Power Mac Center, Kimstore
- Baby and toys: Baby Company (babycompany.ph and babycompany.com.ph, pick one), Toy Kingdom
- Pharmacy and wellness: Southstar Drug, Healthy Options
- Pets: Pet Express

Categories with no class A store: **Grocery** (SM Markets, Robinsons
Supermarket, Landers, ShopMetro / Metro Supermarket, WalterMart, S&R, Puregold,
Shopwise, DALI, MetroMart, Pick.A.Roo and Marketplace are all B, D or E).

## Not probed (class X)

Lazada, Shopee, TikTok Shop, Amazon PH, Carousell PH — marketplaces/aggregators,
no public Shopify JSON.

N0b added these as class X rows in the N0b table, plus DataBlitz, DynaQuest PC
and Beyond the Box (already tested in A9).

## N0c: /search/suggest.json check

Run date: 2026-12-16. One GET per class A domain, sequential, 2 s apart, 15 s timeout, at most 3 redirects, no retries. User-Agent: `CheaprProbe/1.0 (personal price comparison tool; single request per store)`.

Endpoint (copied from `lib/connectors/shopify.ts`, term is the only variable): `GET https://<domain>/search/suggest.json?q=<term>&resources[type]=product&resources[limit]=10`

Classes: S1 = 200, JSON, at least one product, first result has title and price. S2 = 200, JSON, zero results. S3 = any other response. C = 401/403/429/503 or challenge page. D = DNS, TLS or timeout. No response bodies, product names or prices are stored.

| Store | Domain | Term | HTTP | Results | First has title and price | Class |
|---|---|---|---|---|---|---|
| Happy Skin | happyskincosmetics.com | lipstick | 200 | 10 | yes | S1 |
| GRWM Cosmetics | grwmcosmetics.com.ph | lipstick | 200 | 10 | yes | S1 |
| The Body Shop PH | thebodyshop.com.ph | lipstick | 200 | 4 | yes | S1 |
| Toby's Sports | tobys.com | shoes | 200 | 10 | yes | S1 |
| World Balance | worldbalance.com.ph | sandals | 200 | 10 | yes | S1 |
| Res Toe Run | restoerun.com | shoes | 200 | 10 | yes | S1 |
| RUNNR | runnr.com.ph | shoes | 200 | 10 | yes | S1 |
| Urban Athletics | urbanathletics.com.ph | shoes | 200 | 10 | yes | S1 |
| Baby Company | babycompany.ph | diaper | 200 | 10 | yes | S1 |
| Baby Company (alt) | babycompany.com.ph | diaper | 200 | 10 | yes | S1 |
| Pet Express | petexpress.com.ph | dog food | 200 | 10 | yes | S1 |
| Octagon Computer Superstore | octagon.com.ph | keyboard | 200 | 10 | yes | S1 |
| Penshoppe | penshoppe.com | shirt | 200 | 10 | yes | S1 |
| BENCH | shop.bench.com.ph | shirt | 200 | 10 | yes | S1 |
| Oxygen | oxgnfashion.com | shirt | 200 | 10 | yes | S1 |
| Plains & Prints | plainsandprints.com | shirt | 200 | 10 | yes | S1 |
| Regatta | regattalifestyle.com | shirt | 200 | 10 | yes | S1 |
| Bayo | styleshops.com.ph | shirt | 200 | 10 | yes | S1 |
| Kultura | kulturafilipino.com | shirt | 200 | 10 | yes | S1 |
| Rustan's | rustans.com | pillow | 200 | 10 | yes | S1 |
| SM Home | smhome.ph | pillow | 200 | 10 | yes | S1 |
| Our Home | ourhome.ph | pillow | 200 | 10 | yes | S1 |
| Mandaue Foam | mandauefoam.ph | pillow | 200 | 10 | yes | S1 |
| Robinsons Appliances | robinsonsappliances.com.ph | fan | 200 | 10 | yes | S1 |
| Sports Central | sportscentral.ph | shoes | 200 | 10 | yes | S1 |
| Olympic Village | olympicvillageunited.com | shoes | 200 | 10 | yes | S1 |
| Chris Sports | chrissports.com | shoes | 200 | 10 | yes | S1 |
| Mizuno Philippines | phl.mizuno.com | shoes | 200 | 10 | yes | S1 |
| PC Express | pcx.com.ph | keyboard | 200 | 10 | yes | S1 |
| VillMan Computers | shop.villman.com | keyboard | 200 | 10 | yes | S1 |
| Power Mac Center | powermaccenter.com | keyboard | 200 | 10 | yes | S1 |
| Kimstore | kimstore.com | keyboard | 200 | 10 | yes | S1 |
| CLN | cln.com.ph | sandals | 200 | 10 | yes | S1 |
| Payless Philippines | payless.ph | sandals | 200 | 10 | yes | S1 |
| Crocs Philippines | crocs.com.ph | sandals | 200 | 10 | yes | S1 |
| Toy Kingdom | toykingdom.ph | puzzle | 200 | 10 | yes | S1 |
| Southstar Drug | southstardrug.com.ph | vitamin | 200 | 10 | yes | S1 |
| Healthy Options | shop.healthyoptions.com.ph | vitamin | 200 | 10 | yes | S1 |

Counts: S1 38, S2 0, S3 0, C 0, D 0; total 38. No request redirected.
