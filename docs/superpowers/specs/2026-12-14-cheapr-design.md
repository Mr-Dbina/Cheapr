# Cheapr: design and first steps

> **Change, 2026-12-14 (user decision):** use only Playwright + Crawlee (TypeScript) for now. No paid scraper.
> Shopee showed a login page to Playwright and to Crawlee, so it is not in v1.
> **v1 scope (user decision):** gadgets only, from Lazada, Datablitz, PCWorx, DynaQuest, Digital Walker and Beyond the Box. This note overrides any Shopee or Apify text below, including the Shopee pass marks.
>
> **Lazada coverage result:** 25 of 30 searches had 10+ relevant listings (pass mark 24), 0 blocks, LazMall mark present.
> Price spot check, 2026-12-15: 8 of 10 Lazada prices match the live page (pass mark 9). One page applies a live promotion, one is an app-only LazSelects item; see `docs/TRACKER.md`. Groq graded relevance and accepted some likely fakes, so 25 is probably generous.
> **Site test, 2026-12-14** (one search each, robots.txt obeyed, no login or CAPTCHA bypass; scripts in `spike/sites*.ts`):
> - Works: Lazada, AliExpress, Carousell, Nike, Wilcon, and 15 Shopify stores: Datablitz, PC Express, PCWorx, DynaQuest, Octagon,
>   Power Mac Center, Beyond the Box, Digital Walker, Kimstore, Robinsons Appliances, Toby's, Titan 22, Rustan's, Penshoppe, Bench.
>   The 12 of those checked for product overlap all answered `/search/suggest.json`, so one adapter can serve them.
> - Login, CAPTCHA or refused: Shopee, TikTok Shop, Temu, Shein, Amazon, eBay, Galleon, H&M.
> - robots.txt disallows search: Zalora, Watsons, Sephora, Uniqlo, Adidas, Decathlon, IKEA, Abenson, Anson's, SM Markets, LOOK, Miniso, Ubuy, Facebook.
> - Not settled: BeautyMNL, ShopSM, Robinsons Dept. Store, GoRobinsons, VillMan, Colourette, Savers, Sole Academy.
> Outside LazMall, a price far below the usual price gets a warning and never wins "Cheapest".

> **Shopify connector, 2026-12-14** (branch `feat/shopify-connector`): five stores are searched live through `/search/suggest.json`.
> Do not merge to `main` until these are closed (tracked in `docs/TRACKER.md`):
> 1. Search is not invite-only yet. There is no login, so anyone could trigger store requests.
> 2. The rate limit and the cache are per serverless instance, not shared.
> 3. Not checked yet: 10 prices against the live product pages, and whether the stores accept requests from Vercel's servers.
>
> **2026-12-15 (user decision):** the branch was fast-forwarded into `main` locally with items 1 and 2 still open. They must be closed before deploying.

## Context
Cheapr compares prices for an item plus brand in the Philippines. Today there is a logo, a hero page mock with fake data, a handoff document and an empty project folder. The tech, AI and data source were undecided.

**Why build it:** a tool for the user, their girlfriend and friends, and a portfolio piece.
**Success:** it finds real, correctly matched prices they would shop with, and an employer can open a link and see it work.
**Failure even if it runs:** it calls a knockoff the cheapest "Uniqlo", strangers spend the scraper credit, or the demo is blank when the PC is off.

## Facts found on 2026-12-14
- One Playwright search on Lazada PH worked without login: 40 products, with title, price, sold count and location.
- The same search on Shopee PH was redirected to "Login Required", with 0 products.
- The top Lazada results looked like knockoffs. The search cards showed no shipping fee.
- Listed price of one Shopee scraper covering PH: $2 per 1,000 results. Not yet tested.

## Decisions
**Chosen by the user:** live search with saved results, no affiliate program in v1, free Playwright + Crawlee scraper, no paid scraper for now.

**Proposed here; approving this plan accepts them:**

| Part | Choice | Reason |
|---|---|---|
| Web app | Next.js + Tailwind, TypeScript, on Vercel | One codebase. NestJS is not needed |
| Database, login | Supabase (Postgres, Google login) | Also stores saved results and the job queue, so no Redis or BullMQ |
| Scraper | Playwright + Crawlee worker on the user's PC | Worked in the test. Cloud hosting is untested |
| Matching | Plain TypeScript rules | Only about 40 listings per search, so `pg_trgm` is not needed |
| AI in the app (chosen by the user) | Groq, `openai/gpt-oss-120b`, unclear pairs only | JSON schema output. Free plan: 30 requests/min, 1,000/day, 200K tokens/day. Paid: $0.33 in / $0.71 out per 1M tokens. Added only if rules miss the 90% target |
| AI for building | Claude Code | Already in use |

## Approaches considered
1. **Live search, saved results (picked).** Useful and demoable. Depends on scrapers that can break.
2. **Watchlist.** Predictable cost, but no on-the-spot search.
3. **Pre-collected prices.** Cheapest, but stale and weak for shopping.

## How it works
```
Browser -> Next.js (Vercel) -> Supabase: searches, listings
                                  ^
                 worker on PC polls for pending searches
                   |-- Lazada adapter (Playwright + Crawlee)
```
1. A saved result under 6 hours old is shown at once, at no cost.
2. Otherwise an invited user's search becomes a `pending` row. The worker runs both adapters, normalizes them to one `Listing` shape, and saves them.
3. Brand found: group the same product and sort by item price. No brand: show a mixed grid.
4. If one source fails, show the other and say which one is missing. If the worker is off, say so and show the older saved result with its age.

**Rules**
- Only emails on an invite list can start a new search. Visitors see saved searches only. The server and database policies enforce this, not just the button.
- "Official stores only" is on by default. A listing is official only if the platform marks it so.
- Rank by item price and label it "shipping not included". The mock's "shipping included" copy must change.
- Matching requires the same brand, and the same style code when present. When unsure, do not match.
- The Lazada scraper runs one search at a time and stops if it meets a login page or CAPTCHA. It never tries to bypass one, and never uses a personal account.

**Not in v1:** Shopee, affiliate links, TikTok Shop, shipping totals, vouchers, price alerts, price-history screen, wishlists, browser extension, landing page.

## Steps after approval
1. **Set up the project record.** In `C:\Projects\Cheapr`: run `git init`, delete `.playwright-mcp`, and add `.gitignore`. Copy the mock to `docs/hero-mock.html` and the untouched template to `BLUEPRINT_TEMPLATE.md`. Save this design to `docs/superpowers/specs/2026-12-14-cheapr-design.md` and commit.
2. **Run the coverage test before any app code.** Write one throwaway script, `spike/coverage.ts`, and a list of 30 real queries in `spike/queries.json`, reviewed by the user. Run Lazada first, spaced out. Then run Shopee through Apify.
   - The user creates the Apify account and puts `APIFY_TOKEN` in `.env`. Never paste it in chat.
   - Expected Shopee cost: 30 queries x 20 results = 600 results, about $1.20. Ask before the paid run.
3. **Stop and decide** using the pass marks below.
4. **If it passes,** fill `docs/BLUEPRINT.md` at a size that fits this project. Stop for PRD approval, then build in this order: adapters and worker, matcher, database and access rules, web pages ported from the mock, deploy.

## Pass marks for the coverage test
| Check | Pass | If it fails |
|---|---|---|
| Queries returning 10+ relevant listings, per platform | 24 of 30 | Narrow to categories that work |
| Official-store mark present in the data | Yes, both platforms | Use a hand-made list of official shops |
| Price equals the live page, 10 spot checks per platform | 9 of 10 | Try another actor or fix the parser |
| Lazada blocked during the run | 0 to 2 times | Slow down; if still blocked, use a paid Lazada actor |
| Products found on both platforms | 10 of 30 queries | Rethink the comparison before building |

## Verification of the finished v1
- Matcher unit tests run on saved real listings. A 20-query manual check reaches 90% or better correct matches.
- A signed-out visitor and a non-invited account both fail to start a new search, including by calling the server directly.
- With the cap reached, no Shopee call is made.
- With the worker stopped, saved searches still load on the deployed site.
- Playwright walkthrough at 390 px and 1440 px: branded search, broad search, official-store toggle, one source failing.

## Known risks
- Scraping is a terms-of-service gray area on both sites and can stop working at any time.
- New searches need the user's PC to be on.
- One Lazada test is weak evidence. Step 2 exists to check it.
