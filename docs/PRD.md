# Cheapr PRD (v1)

Status: **Approved** by the user on 2026-12-15 (Phase 2, step 2). Written 2026-12-15. The user's answers of 2026-12-15 are applied; see section 12.

Sources: `docs/superpowers/specs/2026-12-14-cheapr-design.md` (the spec), `docs/TRACKER.md`, the phase tracker, and the user's decisions of 2026-12-14 and 2026-12-15. There is no separate blueprint: the spec, the tracker and `docs/PLAN.md` are the blueprint.

Tags used below:
- **[Spec]**, **[Tracker]**, **[Decision]**: taken from that source. [Decision] includes the answers of 2026-12-15.
- **Proposed**: written here, not decided. Approve or reject it.
- **Release A** / **Release B**: the release a requirement belongs to (section 5).
- Status: **Built** (works in the app today, locally), **Partly built**, or **Not built**.

---

## Known limits (read first)

1. **Lazada works only while the user's PC runs the local server.** Lazada blocks requests without a browser, so prices come from a Playwright browser on the PC. Until the Supabase queue worker exists, a deployed copy cannot show Lazada prices. It shows "Lazada prices are only available when the local server is running". The worker is what makes a public link possible. [Decision] [Tracker]
2. **Lazada after-load promotions are not seen.** Some Lazada product pages lower the price after loading (LazFlash and similar). Search data does not carry that price, so Cheapr can show a price **higher** than checkout (seen: ₱625 vs ₱550, ₱243.04 vs ₱238.04). Cheapr never invents a price. The results page says once, under Lazada results, that promos may lower the price. [Decision] [docs/TRACKER.md]
3. **The Lazada price check did not pass.** 8 of 10 raw, 8 of 8 on prices the search data can see. The 9 of 10 pass mark was waived by the user on 2026-12-15. It is recorded as waived, not passed. [Decision]
4. **Shopee is out of v1.** It shows a login page to automated browsers. TikTok Shop and Amazon are not built; both refused or demanded login in the 2026-12-14 site test. [Decision] [Spec]
5. **LazSelects (app-only) items are hidden,** because the Lazada website shows no price for them. [Decision]
6. **Prices exclude shipping.** Search results carry no shipping fee. [Spec]

---

## 1. Problem

Finding the cheapest real listing for an item in the Philippines means searching several stores by hand. Marketplace search results mix in knockoffs, so the "cheapest" result is often not the product the shopper wanted. [Spec]

## 2. Target users

- **The user, and the people the user adds by email to the invite list,** shopping in the Philippines. Strangers cannot sign up. [Decision]
- **An employer or reviewer** opening a link to see a portfolio piece work. They see saved results without an invite. [Spec] [Decision]

## 3. Goals

- G1. Find real, correctly matched prices the users would shop with. [Spec]
- G2. Never call a knockoff the cheapest branded product. [Spec]
- G3. Say plainly when a store is blocked, missing, or limited, instead of showing wrong or empty data. [Decision]
- G4. An employer can open a link and see it work, also when the PC is off (saved results). [Spec] [Decision] Release B.

## 4. Non-goals

Not in v1. The full "Later" list is in section 12.3.

- Shopee, TikTok Shop, Amazon prices. [Decision] [Spec]
- Stores other than Lazada and the 5 Shopify stores already connected. [Decision]
- Paid scrapers, CAPTCHA bypass, logging in to stores, using a personal store account. [Decision] [Spec]
- Shipping totals, vouchers. [Spec]
- Affiliate links. [Spec]
- Saved searches (a personal list of searches), price alerts, price-history screen, wishlists. [Decision] [Spec]
- The "Check on Shopee" link. [Decision]
- Browser extension, landing page. [Spec]
- Loading a Lazada product page during a search. [docs/TRACKER.md]

## 5. v1 scope

**Superseded:** the spec says "gadgets only, from Lazada, Datablitz, PCWorx, DynaQuest, Digital Walker and Beyond the Box". This is replaced by the 2026-12-14/15 decision: **any item**. [Decision]

| Store | v1? | Notes |
|---|---|---|
| Lazada | **Yes** | Local PC only until the worker exists. Promo gap above. |
| Datablitz, PCWorx, DynaQuest, Digital Walker, Beyond the Box (Shopify) | **Yes** [Decision] | Already searched live in the app. Gadget stores: most non-gadget searches return nothing from them. Each store counts as shipped only after its 10-price check (SM-3) passes. A store that fails is marked "not shipped" and does not delay Release A. |
| Other Shopify stores that passed the site test (PC Express, Octagon, Power Mac Center, Kimstore, Robinsons Appliances, Toby's, Titan 22, Rustan's, Penshoppe, Bench) | Later [Decision] | Not wired in. |
| AliExpress, Carousell, Nike, Wilcon | Later | Passed the site test. No connector. |
| Shopee, TikTok Shop, Amazon | No | Blocked or not built. |

**v1 releases** [Decision]. Release A is finished first, then Release B. Both together are v1.
- **Release A, local:** FR-1 to FR-17. Runs on the PC with `npm run dev`. Most of it is built.
- **Release B, public link:** FR-18 to FR-23: saved results (6-hour cache), Google sign-in with an invite list, the Supabase worker on the PC, deploy to Vercel. New searches from the public link work while the PC is on; saved results always load.

## 6. User stories

- US-1. As a shopper, I type any item, with or without a brand, and see prices from the v1 stores. (FR-1, FR-2, FR-6)
- US-2. As a shopper searching a brand, I see the same product grouped across stores, cheapest first, without knockoffs. (FR-7, FR-9, FR-10, FR-11)
- US-3. As a shopper searching a general item, I see a mixed grid of results. (FR-8)
- US-4. As a shopper, I am told when a price may be wrong or a store is missing, so I check before buying. (FR-2, FR-13, FR-14, FR-15)
- US-5. As a shopper, I click a result and land on that product, in the size or variant the price is for. (FR-4)
- US-6. As an employer, I open a link and see real results, even when the user's PC is off. (FR-18, FR-19, FR-21, FR-23)
- US-7. As the user, I control who can start new searches, so strangers cannot use my PC's scraper. (FR-20, FR-22)

## 7. Functional requirements

### Search (Release A)

- **FR-1.** The search box accepts any item text, not only gadgets. The search box accepts at most 80 characters; an empty query does not start a search. A longer query typed directly into the web address is cut to its first 80 characters and searched; the page shows the query that was searched. [Decision] Status: Built.
- **FR-2.** Searching any item shows Lazada results with the price at search time. The page shows once, under the Lazada results, a note that Lazada promos may lower the price at checkout. [Decision] Status: Built (local).
- **FR-3.** Lazada items marked LazSelects (app-only) are not shown. [Decision] Status: Built.
- **FR-4.** A Lazada result link opens the product with the variant whose price was shown (check: rice cooker shows ₱975 and opens the 1.4L variant). [Tracker] Status: Built.
- **FR-5.** Model codes without digits are recognised as model codes (check: "HHRCFS"). [Tracker] Status: Built.
- **FR-6.** One search also returns results from the 5 Shopify stores: Datablitz, PCWorx, DynaQuest, Digital Walker, Beyond the Box. No other store is added. Each store counts as shipped only after its 10-price check (SM-3) passes; a store that fails is marked "not shipped" and does not delay Release A. [Decision] Status: Built (local). Price check done 2026-12-15 (A9): 4 of 5 stores shipped (Datablitz, PCWorx, DynaQuest, Digital Walker); Beyond the Box not shipped (P-23).

### Results and ranking (Release A)

- **FR-7.** When the query names a brand, listings of the same product are grouped into one card across stores, sorted by item price, cheapest first. [Spec] Status: Partly built.
- **FR-8.** When the query names no brand, results show as a mixed grid. [Spec] Status: Built.
- **FR-9.** Two listings are grouped only when the brand matches and, when both have one, the style or model code matches. When unsure, they are not grouped. [Spec] Status: Partly built.
- **FR-10.** "Official stores only" is on by default. A Lazada listing is official only if Lazada marks it LazMall. A Shopify store listing is official because it is sold on the store's own website. [Decision] This differs from the spec's wording ("official only if the platform marks it so"): the Shopify stores are not a marketplace, so there is no platform mark; the store's own website is treated as the mark. Status: Built.
- **FR-11.** A listing from a non-official store whose price is under 50% of the median price of the other listings in the same group gets a visible warning and is never labelled "Cheapest". [Spec] [Decision] Status: Built (A4, 2026-12-15; grouped card only, P-10). Before A4: partly built, the app flagged prices under 60% of the median **official** price.
- **FR-12.** Every price is labelled "shipping not included". No page says "shipping included". [Spec] Status: Built on the results header and home page; check every price view during build.
- **FR-13.** The Groq model checks only pairs the rules mark unclear, and is added only if the rules score under 90% on the 20-query check (SM-1). [Spec] Status: Not built, may not be needed.

### Failures and limits (Release A)

- **FR-14.** When a store shows a login page or a CAPTCHA, its search stops at once with no retry and no bypass, and the page names that store in a clear message. Results from other stores still show. [Decision] [Spec] Status: Built for Lazada and the Shopify stores (A1, 2026-12-15).
- **FR-15.** When one store fails for any other reason, results from the other stores still show, and the page says which store is missing. [Spec] Status: Partly built.
- **FR-16.** When Lazada cannot run (deployed copy, no local server or worker), the page says "Lazada prices are only available when the local server is running" and does not say "blocked". [Tracker] Status: Built. In Release B the deployed site sends new searches to the worker, so this message is replaced there by the worker-off message of FR-19.
- **FR-17.** Loading, no-results and error states each show a message; none shows a blank page. [Tracker] Status: Partly built.

### Saved results, access and public link (Release B)

"Saved result" means the stored result of one search (the 6-hour cache). It is not a personal list of saved searches, which is Later.

- **FR-18.** A saved result for the same query under 6 hours old is shown at once, without new store requests. [Spec] [Decision] Status: Built (B7, B9, 2026-12-16, Neon); not yet checked on the deployed site (B13).
- **FR-19.** When the worker is off, the newest saved result for the query is shown with its age, and the page says new prices need the worker. When there is no saved result, the page says so. [Spec] Status: Built (B5, B10, 2026-12-16, Neon); not yet checked on the deployed site (B13).
- **FR-20.** Visitors sign in with Google. Only accounts whose email is on the invite list can start a new search. The user adds people to the list by email; strangers cannot sign up. A signed-out visitor and a signed-in non-invited account both fail to start one, including by calling the server or the database directly: the server and the database policies enforce it, not the page. [Spec] [Decision] Status: Built (B2, B3, B6, B8, 2026-12-16, Neon: server route plus Postgres role grants); Google sign-in itself not yet tried. Must be done before any deploy. [docs/TRACKER.md]
- **FR-21.** Visitors who cannot start a search, including signed-out visitors, can still open saved results. [Spec] Status: Built (B7, B10, 2026-12-16, Neon); not yet checked on the deployed site (B13).
- **FR-22.** A worker on the user's PC picks up pending searches and saves their results, so a new search from the public link gets Lazada and Shopify prices while the PC is on. [Spec] [Decision] Status: Built (B4, B5, B9, 2026-12-16, Neon); not yet checked on the deployed site (B13).
- **FR-23.** With the worker stopped, saved results still load on the deployed site. [Spec] Status: Built (B7, B10, 2026-12-16, Neon); not yet checked on the deployed site (B13).

## 8. Non-functional requirements

### Speed
- **NFR-1.** A saved result appears within 2 seconds on a phone connection. [Decision]
- **NFR-2.** A new search shows results, or a clear message per store, within 30 seconds. [Decision]

### Reliability
- **NFR-3.** One store failing never empties the whole results page (same check as FR-15).
- **NFR-4.** The store rate limit and result cache are shared by every server process, not kept per process. [docs/TRACKER.md] Must be done before the Release B deploy.
- **NFR-5.** The Lazada scraper runs one search at a time. [Spec]

### Legal and terms-of-service risk
- **NFR-6.** No paid scraper, no CAPTCHA bypass, no store login, no personal store account. [Decision] [Spec]
- **NFR-7.** No store page disallowed by that store's robots.txt is requested. Adopted as a standing rule on 2026-12-15 (`docs/PLAN.md` section 5); the site test followed it. [Spec] [Decision]
- **NFR-8.** No affiliate links, so Cheapr earns nothing from the stores. [Spec]
- **NFR-9.** Scraping is a terms-of-service gray area and can stop at any time. FR-14 is the response: stop and say so. [Spec]

### Security and layout
- **NFR-10.** No secret key (Supabase service key, Groq key) is sent to the browser. [Tracker, Phase 7]
- **NFR-11.** Every page works at 390 px and 1440 px wide. [Spec] Status: Built for current pages.

## 9. Store coverage and honest limits

| Store | Search data | Limit |
|---|---|---|
| Lazada | 25 of 30 gadget searches had 10+ relevant listings (pass mark 24); 15 of 15 non-gadget searches passed; 0 blocks; LazMall mark present. | PC only (local server in Release A, worker in Release B). After-load promos missed. Price check 8 of 10, mark waived. Coverage was graded by Groq, which accepted some likely fakes, so 25 is probably generous. |
| 5 Shopify stores | Live through one adapter. | Gadget stores only. 10-price check done 2026-12-15 (A9): 4 of 5 shipped, Beyond the Box not shipped (P-23); a store counts as shipped only after it passes. Not checked from Vercel's servers. |
| Shopee | None | Login page. Out of v1. |
| TikTok Shop, Amazon | None | Refused or login in site test. Not built. |

## 10. Success metrics

- **SM-1.** 90% or more correct matches in a 20-query manual check. [Spec]
- **SM-2.** Lazada: every shown price equals the price in Lazada's search data at search time (the 8 of 8 standard). Pages with after-load promos are excluded and covered by the FR-2 note. [Decision]
- **SM-3.** Shopify: 9 of 10 prices equal the live product page. A store whose prices fail is marked "not shipped". [Spec] [Decision] Not run.
- **SM-4.** The user and the people on the invite list try it and no serious problems are left. [Tracker, Phase 7]
- **SM-5.** A friend on the invite list can open the link and use it. [Tracker, Phase 8]

## 11. Risks

- **R-1.** Lazada changes its page or starts blocking the browser. Response: FR-14 message; no bypass.
- **R-2.** The public link depends on the PC for new searches. If the PC is off, only saved results work.
- **R-3.** The promo gap makes Cheapr look more expensive than Lazada checkout for some items.
- **R-4.** With any-item search, the 5 gadget stores add little for most queries, so most searches are Lazada-only and "comparison" is thin. Accepted: no new stores in v1.
- **R-5.** Shopify stores may refuse requests from Vercel's servers (not checked).
- **R-6.** Scope: login, invite list, queue worker, saved results and deploy are about 2 to 3 days of the tracker's estimates on top of the current app. Handled by finishing Release A first.

## 12. Decisions and Later

### 12.1 Answers to the blocking questions (2026-12-15)

1. **Public link in v1: yes,** through the Supabase worker on the PC. New searches work while the PC is on; saved results always. Built as Release B, after Release A. (FR-18 to FR-23, G4, US-6)
2. **Google sign-in with an invite list in v1: yes.** Server-side enforcement is required. (FR-20)
3. **Stores in v1:** Lazada and the 5 Shopify stores already connected. No new stores. Their 10-price check must pass before they count as shipped. (FR-6, SM-3)
4. **Saved searches and price alerts in v1: neither.** The 6-hour result cache stays (FR-18). Both move to Later.
5. **Friends:** people the user adds by email to the invite list. Strangers cannot sign up. (Section 2, FR-20)

### 12.2 Answers to the non-blocking items (2026-12-15)

- C-9: for Shopify stores, "official" means the store's own website. (FR-10)
- C-11: the "Check on Shopee" link is not in v1. Later.
- FR-11: "suspiciously low" means under 50% of the group's median.
- NFR-1 and NFR-2: 2 seconds for a saved result, 30 seconds for a new search.
- C-7: Phases 3 and 6 were started early. Kept as is.
- C-8: the Shopify scraper stays unticked until its 10-price check and its check from Vercel's servers are done. Changed 2026-12-15 with the plan's approval (P-11): the Vercel check is dropped, so the tick depends on the 10-price check (plan step A9) only.
- Live Lazada page price for one product: Later (default, unchanged).

No open questions remain. NFR-7 was adopted on 2026-12-15.

### 12.3 Later (not in v1)

- Saved searches (a personal list) and price alerts. [Decision]
- The "Check on Shopee" link (a plain link to Shopee search, no scraping). [Decision]
- Live Lazada page price when one product is opened, on demand only, never during a search. [docs/TRACKER.md]
- More stores: the other Shopify stores, AliExpress, Carousell, Nike, Wilcon. [Decision]
- Shopee, TikTok Shop and Amazon prices. [Decision] [Spec]
- Shipping fees, vouchers, wishlists, price-history screen, affiliate links, browser extension, landing page. [Spec]

## 13. Contradictions between sources

| # | Where | Conflict | Kept |
|---|---|---|---|
| C-1 | Spec header | "v1 scope: gadgets only" with 6 stores | Any-item decision. Spec superseded. |
| C-2 | Spec "How it works" | The worker on the PC runs all scraping; today Lazada runs inside the web server on the PC | Decision: local connector in Release A, worker in Release B. |
| C-3 | Spec decisions table | Google login listed as accepted with the plan | Decided 2026-12-15: yes, with an invite list (FR-20). |
| C-4 | Spec steps 2 to 4, pass marks, verification | Shopee via Apify, a Shopee cost cap, "products on both platforms" mark, `docs/BLUEPRINT.md` | Shopee is out; no blueprint file; these are obsolete. |
| C-5 | Spec success / failure lines | "Demo is blank when the PC is off" is failure | Release B (FR-19, FR-23) shows saved results when the PC is off. Until Release B ships, the failure case is true. |
| C-6 | Phase tracker Phase 1 | Price check box ticked while the text says "NOT a pass" | Fixed: closed, pass mark waived. |
| C-7 | Phase tracker | Phase 3 and 6 marked "doing now" while Phase 2 is "you are here" | Both were started early; kept as is (decided 2026-12-15). |
| C-8 | Phase tracker Phase 3 | "One Shopify scraper for the 5 stores" unticked, but it exists in `lib/connectors/shopify.ts` and runs | Left unticked until its 10-price check is done (plan step A9). The check from Vercel's servers was dropped on 2026-12-15 (plan P-11). |
| C-9 | Spec rules vs code | Spec: "official only if the platform marks it". Code: Shopify listings are all marked official | Decided 2026-12-15: for Shopify stores, official means the store's own website (FR-10). The spec's wording is kept for marketplaces (Lazada: LazMall). |
| C-10 | Spec "Not in v1" vs your list | Spec chose "live search with saved results"; your list names "saved searches" as later | Decided 2026-12-15: the 6-hour result cache is v1 (FR-18); a personal saved-search list is Later. |
| C-11 | Tracker Phase 6 vs decision | "Check on Shopee" link while Shopee is out of v1 | Decided 2026-12-15: not in v1, moved to Later. |
| C-12 | PRD FR-11 vs code | Code flags unofficial prices under 60% of the median official price; the approved rule is under 50% of the group's median | Approved rule kept; the code changes in Release A (`docs/PLAN.md`, step A4). |
