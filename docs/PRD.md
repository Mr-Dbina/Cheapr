# Cheapr PRD (v1)

Status: **draft, waiting for approval** (Phase 2, step 2). Written 2026-12-15.

Sources: `docs/superpowers/specs/2026-12-14-cheapr-design.md` (the spec), `docs/TRACKER.md`, the phase tracker, and the user's decisions of 2026-12-15. There is no separate blueprint: the spec and the tracker are the blueprint.

Tags used below:
- **[Spec]**, **[Tracker]**, **[Decision]**: taken from that source.
- **Proposed**: written here, not decided. Approve or reject it.
- **Open question**: needs an answer, see section 12.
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

- **The user, their girlfriend and friends,** shopping in the Philippines. [Spec] Who counts as a friend, and how many, is an **Open question** (Q5).
- **An employer or reviewer** opening a link to see a portfolio piece work. [Spec]

## 3. Goals

- G1. Find real, correctly matched prices the users would shop with. [Spec]
- G2. Never call a knockoff the cheapest branded product. [Spec]
- G3. Say plainly when a store is blocked, missing, or limited, instead of showing wrong or empty data. [Decision]
- G4. An employer can open a link and see it work, also when the PC is off (saved results). [Spec] Depends on Q1.

## 4. Non-goals

From the spec's "Not in v1" and the tracker's "Later" list:

- Shopee, TikTok Shop, Amazon prices. [Decision] [Spec]
- Paid scrapers, CAPTCHA bypass, logging in to stores, using a personal store account. [Decision] [Spec]
- Shipping totals, vouchers. [Spec]
- Affiliate links. [Spec]
- Price alerts, price-history screen, wishlists. [Spec] (Saved searches: Q4.)
- Browser extension, landing page. [Spec]
- Loading a Lazada product page during a search. [docs/TRACKER.md]
- More stores beyond v1 (Q3). [Tracker]

## 5. v1 scope

**Superseded:** the spec says "gadgets only, from Lazada, Datablitz, PCWorx, DynaQuest, Digital Walker and Beyond the Box". This is replaced by the 2026-12-14/15 decision: **any item**. [Decision]

| Store | v1? | Notes |
|---|---|---|
| Lazada | **Yes** | Local PC only until the worker exists. Promo gap above. |
| Datablitz, PCWorx, DynaQuest, Digital Walker, Beyond the Box (Shopify) | **Open question** (Q3), default yes | Already searched live in the app. Gadget stores: most non-gadget searches will return nothing from them. Their 10-price check is not done. |
| Other Shopify stores that passed the site test (PC Express, Octagon, Power Mac Center, Kimstore, Robinsons Appliances, Toby's, Titan 22, Rustan's, Penshoppe, Bench) | Later, unless Q3 says otherwise | Would fit any-item search better than gadget stores. Not wired in. |
| AliExpress, Carousell, Nike, Wilcon | Later | Passed the site test. No connector. |
| Shopee, TikTok Shop, Amazon | No | Blocked or not built. |

Public link, Google sign-in, saved searches: see Q1, Q2, Q4.

**Proposed v1 cut, if the full scope is too much for one person:**
- **Release A, local:** FR-1 to FR-17. Runs on the PC with `npm run dev`. Most of it is built.
- **Release B, public link:** FR-18 to FR-23 (saved results, invite-only search, worker, deploy).
Both together are v1 if Q1 is answered "yes". Release A alone is usable but does not meet G4.

## 6. User stories

- US-1. As a shopper, I type any item, with or without a brand, and see prices from the v1 stores. (FR-1, FR-2, FR-6)
- US-2. As a shopper searching a brand, I see the same product grouped across stores, cheapest first, without knockoffs. (FR-7, FR-9, FR-10, FR-11)
- US-3. As a shopper searching a general item, I see a mixed grid of results. (FR-8)
- US-4. As a shopper, I am told when a price may be wrong or a store is missing, so I check before buying. (FR-2, FR-13, FR-14, FR-15)
- US-5. As a shopper, I click a result and land on that product, in the size or variant the price is for. (FR-4)
- US-6. As an employer, I open a link and see real results, even when the user's PC is off. (FR-18, FR-19, FR-23) Depends on Q1.
- US-7. As the user, I control who can start new searches, so strangers cannot use my PC's scraper. (FR-20, FR-21) Depends on Q2.

## 7. Functional requirements

### Search

- **FR-1.** The search box accepts any item text, not only gadgets. A query over 80 characters or an empty query does not start a search. [Decision] Status: Built.
- **FR-2.** Searching any item shows Lazada results with the price at search time. The page shows once, under the Lazada results, a note that Lazada promos may lower the price at checkout. [Decision] Status: Built (local).
- **FR-3.** Lazada items marked LazSelects (app-only) are not shown. [Decision] Status: Built.
- **FR-4.** A Lazada result link opens the product with the variant whose price was shown (check: rice cooker shows ₱975 and opens the 1.4L variant). [Tracker] Status: Built.
- **FR-5.** Model codes without digits are recognised as model codes (check: "HHRCFS"). [Tracker] Status: Built.
- **FR-6.** If Q3 keeps them, one search also returns results from the 5 Shopify stores. Status: Built (local), price check not done.

### Results and ranking

- **FR-7.** When the query names a brand, listings of the same product are grouped into one card across stores, sorted by item price, cheapest first. [Spec] Status: Partly built.
- **FR-8.** When the query names no brand, results show as a mixed grid. [Spec] Status: Built.
- **FR-9.** Two listings are grouped only when the brand matches and, when both have one, the style or model code matches. When unsure, they are not grouped. [Spec] Status: Partly built.
- **FR-10.** "Official stores only" is on by default. A Lazada listing is official only if Lazada marks it LazMall. [Spec] Status: Built. How Shopify store listings count is a non-blocking open question (12.2).
- **FR-11.** A listing from a non-official store whose price is far below the usual price gets a visible warning and is never labelled "Cheapest". [Spec] Status: Not built. The threshold for "far below" is **Proposed**: under 50% of the median price of the other listings in the same group.
- **FR-12.** Every price is labelled "shipping not included". No page says "shipping included". [Spec] Status: check during build.
- **FR-13.** The Groq model checks only pairs the rules mark unclear, and is added only if the rules score under 90% on the 20-query check (SM-1). [Spec] Status: Not built, may not be needed.

### Failures and limits

- **FR-14.** When a store shows a login page or a CAPTCHA, its search stops at once with no retry and no bypass, and the page names that store in a clear message. Results from other stores still show. [Decision] [Spec] Status: Built for Lazada.
- **FR-15.** When one store fails for any other reason, results from the other stores still show, and the page says which store is missing. [Spec] Status: Partly built.
- **FR-16.** When Lazada cannot run (deployed copy, no local server or worker), the page says "Lazada prices are only available when the local server is running" and does not say "blocked". [Tracker] Status: Built.
- **FR-17.** Loading, no-results and error states each show a message; none shows a blank page. [Tracker] Status: Partly built.

### Saved results, access and public link (depend on Q1 and Q2)

- **FR-18.** A saved result for the same query under 6 hours old is shown at once, without new store requests. [Spec] Status: Not built.
- **FR-19.** When the worker is off, the newest saved result for the query is shown with its age, and the page says new prices need the worker. [Spec] Status: Not built.
- **FR-20.** Only accounts on an invite list can start a new search. A signed-out visitor and a signed-in non-invited account both fail to start one, including by calling the server directly. [Spec] Status: Not built. Must be done before any deploy. [docs/TRACKER.md]
- **FR-21.** Visitors who cannot start a search can still open saved results. [Spec] Status: Not built.
- **FR-22.** A worker on the user's PC picks up pending searches and saves their results, so a new search from the public link gets Lazada prices while the PC is on. [Spec] [Decision] Status: Not built.
- **FR-23.** With the worker stopped, saved searches still load on the deployed site. [Spec] Status: Not built.

## 8. Non-functional requirements

### Speed
- **NFR-1.** A saved result appears within 2 seconds on a phone connection. **Proposed** (no number in the sources).
- **NFR-2.** A new search shows results, or a clear message per store, within 30 seconds. **Proposed** (no number in the sources).

### Reliability
- **NFR-3.** One store failing never empties the whole results page (same check as FR-15).
- **NFR-4.** The store rate limit and result cache are shared by every server process, not kept per process. [docs/TRACKER.md] Must be done before deploy.
- **NFR-5.** The Lazada scraper runs one search at a time. [Spec]

### Legal and terms-of-service risk
- **NFR-6.** No paid scraper, no CAPTCHA bypass, no store login, no personal store account. [Decision] [Spec]
- **NFR-7.** No store page disallowed by that store's robots.txt is requested. **Proposed** as a standing rule; the site test followed it. [Spec]
- **NFR-8.** No affiliate links, so Cheapr earns nothing from the stores. [Spec]
- **NFR-9.** Scraping is a terms-of-service gray area and can stop at any time. FR-14 is the response: stop and say so. [Spec]

### Security and layout
- **NFR-10.** No secret key (Supabase service key, Groq key) is sent to the browser. [Tracker, Phase 7]
- **NFR-11.** Every page works at 390 px and 1440 px wide. [Spec] Status: Built for current pages.

## 9. Store coverage and honest limits

| Store | Search data | Limit |
|---|---|---|
| Lazada | 25 of 30 gadget searches had 10+ relevant listings (pass mark 24); 15 of 15 non-gadget searches passed; 0 blocks; LazMall mark present. | PC only until the worker exists. After-load promos missed. Price check 8 of 10, mark waived. Coverage was graded by Groq, which accepted some likely fakes, so 25 is probably generous. |
| 5 Shopify stores | Live through one adapter. | Gadget stores only. 10-price check not done. Not checked from Vercel's servers. |
| Shopee | None | Login page. Out of v1. |
| TikTok Shop, Amazon | None | Refused or login in site test. Not built. |

## 10. Success metrics

- **SM-1.** 90% or more correct matches in a 20-query manual check. [Spec]
- **SM-2.** Lazada: every shown price equals the price in Lazada's search data at search time (the 8 of 8 standard). Pages with after-load promos are excluded and covered by the FR-2 note. [Decision]
- **SM-3.** Shopify: 9 of 10 prices equal the live product page, if Q3 keeps the stores. [Spec] Not run.
- **SM-4.** The user and their girlfriend try it and no serious problems are left. [Tracker, Phase 7]
- **SM-5.** A friend can open the link and use it. [Tracker, Phase 8] Depends on Q1.

## 11. Risks

- **R-1.** Lazada changes its page or starts blocking the browser. Response: FR-14 message; no bypass.
- **R-2.** The public link depends on the PC for new searches. If the PC is off, only saved results work.
- **R-3.** The promo gap makes Cheapr look more expensive than Lazada checkout for some items.
- **R-4.** With any-item search, the 5 gadget stores add little for most queries, so most searches are Lazada-only and "comparison" is thin.
- **R-5.** Shopify stores may refuse requests from Vercel's servers (not checked).
- **R-6.** Scope: login, invite list, queue worker, saved results and deploy are about 2 to 3 days of the tracker's estimates on top of the current app. See the proposed cut in section 5.

## 12. Open questions

### 12.1 Blocking (answer "defaults" to accept all defaults)

1. **Public link in v1?** Default: **yes**, through the Supabase worker on the PC: new searches work while the PC is on, saved results always. (Spec success criteria; Phase 8.)
2. **Google sign-in with an invite list in v1?** Default: **yes**, because a public link without it lets anyone trigger store requests from the PC. If Q1 is "no", this moves to later.
3. **Which stores beyond Lazada count for v1?** Default: **keep the 5 Shopify gadget stores already wired in, add none.** Their 10-price check (SM-3) must pass before they count as done.
4. **Saved searches (a personal list) or price alerts in v1?** Default: **no** for both. The 6-hour result cache (FR-18) stays in v1, because the public link needs it.
5. **Who are the friends?** Default: **you, your girlfriend, and friends you add by email to the invite list.** No sign-ups by strangers.

### 12.2 Not blocking

- Shopify store listings are marked official today because each is the store's own site. The spec says a listing is official only if the platform marks it so. Keep the current rule? Default: keep.
- The tracker's Phase 6 lists a "Check on Shopee" link (a plain link to Shopee search, no scraping). In v1? Default: no, left to later.
- Should a single product open show a live Lazada page price (tracker "Later")? Default: later.
- The speed numbers NFR-1 and NFR-2 are guesses. Change them?

## 13. Contradictions between sources

| # | Where | Conflict | Kept |
|---|---|---|---|
| C-1 | Spec header | "v1 scope: gadgets only" with 6 stores | Any-item decision. Spec superseded. |
| C-2 | Spec "How it works" | The worker on the PC runs all scraping; today Lazada runs inside the web server on the PC | Decision: local connector now, worker for the public link. |
| C-3 | Spec decisions table | Google login listed as accepted with the plan | Your statement: an idea, not decided. Q2. |
| C-4 | Spec steps 2 to 4, pass marks, verification | Shopee via Apify, a Shopee cost cap, "products on both platforms" mark, `docs/BLUEPRINT.md` | Shopee is out; no blueprint file; these are obsolete. |
| C-5 | Spec success / failure lines | "Demo is blank when the PC is off" is failure | Lazada is local-only until the worker. Without Q1 = yes, the failure case stays true. |
| C-6 | Phase tracker Phase 1 | Price check box ticked while the text says "NOT a pass" | Fixed: closed, pass mark waived. |
| C-7 | Phase tracker | Phase 3 and 6 marked "doing now" while Phase 2 is "you are here" | Both were started early; noted, no change. |
| C-8 | Phase tracker Phase 3 | "One Shopify scraper for the 5 stores" unticked, but it exists in `lib/connectors/shopify.ts` and runs | Left unticked: its price check and Vercel check are not done. |
| C-9 | Spec rules vs code | "Official only if the platform marks it"; Shopify listings are all marked official | 12.2 question. |
| C-10 | Spec "Not in v1" vs your list | Spec chose "live search with saved results"; your list names "saved searches" as later | Read as: result cache is v1, a personal saved-search list is later. Q4. |
| C-11 | Tracker Phase 6 vs decision | "Check on Shopee" link while Shopee is out of v1 | 12.2 question. |
