# Store probe — Shopify `/products.json` candidates

Read-only probe of candidate Philippine store domains for the Shopify connector
(`lib/connectors/shopify.ts`). One `GET /products.json?limit=5` per store,
sequential (≥2s apart), 15s timeout, max 3 redirects,
UA `CheaprProbe/1.0 (personal price comparison tool; single request per store)`.
Date: 2026-12-16.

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

## Results

| Store | Domain | Class | Notes |
|---|---|---|---|
| Happy Skin | happyskincosmetics.com | A | 5 products |
| GRWM Cosmetics | grwmcosmetics.com.ph | A | 5 products |
| The Body Shop PH | thebodyshop.com.ph | A | 5 products |
| Toby's Sports | tobys.com | A | 5 products |
| World Balance | worldbalance.com.ph | A | 5 products |
| Res Toe Run | restoerun.com | A | 5 products |
| RUNNR | runnr.com.ph | A | 5 products; sibling of Toby's (Quorum) |
| Urban Athletics | urbanathletics.com.ph | A | 5 products; sibling of Toby's (Quorum) |
| Baby Company | babycompany.ph | A | 5 products |
| Baby Company (alt) | babycompany.com.ph | A | 5 products; same retailer, pick one domain |
| Pet Express | petexpress.com.ph | A | 5 products |
| Octagon Computer Superstore | octagon.com.ph | A | 5 products |
| Vice Cosmetics | vicecosmetics.com | B | 404 on products.json; site is Wix landing page |
| Human Nature | humanheartnature.com | B | 404; not Shopify |
| Sephora PH | sephora.ph | B | 404; not Shopify |
| Watsons PH | watsons.com.ph | B | 404; not Shopify |
| SM Markets | smmarkets.ph | B | 404; not Shopify |
| Robinsons Supermarket | robinsonssupermarket.com.ph | B | 404; no online catalog |
| Landers Superstore | landers.ph | B | 200 HTML; Magento-style, not Shopify |
| ShopMetro | shopmetro.ph | B | 404; WooCommerce |
| WalterMart Delivery | waltermartdelivery.com.ph | B | 404; not Shopify |
| Mercury Drug | mercurydrug.com | B | 404; form-based ordering, no catalog |
| S&R Membership Shopping | snrshopping.com | D | DNS ENOTFOUND |
| Puregold | puregold.com.ph | D | TLS CERT_HAS_EXPIRED; corporate site anyway |

Counts: **A 12 · A2 0 · B 10 · C 0 · D 2 · E 0** (26 probed).

Class C stores: none.

## Connector note

Class A on `/products.json` does **not** prove the shipped connector works: the
existing connector queries `/search/suggest.json`. Verify that endpoint per
store before adding to `lib/connectors/stores.ts`.

## Proposed connector additions (pending `/search/suggest.json` check)

Candidates with the clearest product catalogs for price comparison:

- Tech: Octagon Computer Superstore
- Sports/shoes: Toby's Sports, World Balance, Res Toe Run, RUNNR, Urban Athletics
- Baby/pets: Baby Company, Pet Express
- Beauty: Happy Skin, GRWM Cosmetics, The Body Shop PH

## Not probed (class X)

Lazada, Shopee, TikTok Shop, Amazon PH, Carousell PH — marketplaces/aggregators,
no public Shopify JSON.
