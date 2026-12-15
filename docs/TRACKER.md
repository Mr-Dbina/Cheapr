# Tracker

Open items from the Shopify and Lazada connectors. `feat/shopify-connector` was fast-forwarded into `main` on 2026-12-15 (user decision, local only, not pushed) with the first two still open: close them before the site is deployed.

- [ ] **Invite-only search.** There is no login yet, so anyone who can open the site can trigger requests to the stores.
- [ ] **Shared rate limit and cache.** Both live in memory (`lib/connectors/index.ts`, `lib/connectors/shopify.ts`, `lib/connectors/lazada.ts`), so each server process has its own.
- [x] **Lazada price check: closed, pass mark waived (not passed).** The user waived the 9 of 10 mark on 2026-12-15 because of the limit below. Re-run 2026-12-15 with `node spike/price-check.ts`, now through `searchLazada`, same 10 queries: 8 of 10 raw, 8 of 8 on prices the search data can see. In both misses Cheapr showed a higher price than the page (₱625 vs ₱550, ₱243.04 vs ₱238.04), from after-load LazFlash promos.
  - Lip tint: fixed. LazSelects (app-only) rows are dropped; the new top row matches.
  - Frying pan: ₱625 vs ₱550, the after-load promotion in the known limit below.
  - Molten basketball (matched on the first run): ₱243.04 vs ₱238.04 on the page. Search data has no 238.04 (`priceCompare.displayPrice` 24304), same after-load promotion limit.
- **Known limit: Lazada promotions applied after the page loads.** Some product pages lower the price once a live promotion loads (frying pan: search ₱625, page ₱550 in LazFlash). The search data carries no flash-sale, voucher or promotion price for these rows (checked 2026-12-15: `promotionId` empty, `priceCompare.displayPrice` equals `price`, no 550 anywhere in the response), so Cheapr keeps the search price and can show more than the page. No price is invented. Product pages are not loaded during searches. The results page says so once under Lazada results.
- [ ] **Shopify price check.** Compare 10 prices per store with the live product pages; a store passes at 9 of 10 (plan step A9, P-9). A store that fails is "not shipped" and does not delay Release A. The phase tracker's "One Shopify scraper for the 5 stores" box (C-8) is ticked when A9 is done, and depends on nothing else.
- **Requests from Vercel: dropped 2026-12-15 (plan P-11, step B12 removed).** The deployed site never scrapes; the worker on the PC does, so a check from Vercel's servers has no purpose. Lazada still cannot run on Vercel: it shows "Lazada prices are only available when the local server is running" until the Supabase worker exists.

## Phase 2: plan

- [x] **Write the PRD.** `docs/PRD.md`, 2026-12-15.
- [x] **User approves the PRD** and answers its 5 blocking questions. Approved 2026-12-15; answers applied in `docs/PRD.md` section 12.
- [x] **Fill in tech, screens, database, build steps.** Written 2026-12-15 in `docs/PLAN.md`. Approved by the user on 2026-12-15 with changes: P-9 (10 prices per store, pass at 9 of 10), P-11 (B12 dropped), P-12 (open until B1, a risk), NFR-7 adopted, B15 added. Decisions in `docs/PLAN.md` section 5.

## v1 releases

- **Release A, local (FR-1 to FR-17):** steps A1 to A11 in `docs/PLAN.md`. Finished first. Started 2026-12-15. Next: Step A9, the Shopify 10-price check (about half a day). Stopped here before A9: (YOU) review the A8b result and decide P-21 in `docs/PLAN.md`.
  - [x] A1, 2026-12-15: a Shopify login, password or challenge page, or HTTP 403, counts as "blocked" after one request, no retry; the page names the store and still shows the others (FR-14). Commit 0ac0806.
  - [x] A2, 2026-12-15: when every store failed or was blocked, the page says "Could not check any store" and lists each store with its cause, not "No products found" (FR-15, FR-17). Checked live with Lazada simulated-blocked and the 5 Shopify stores unreachable. Commit 9632875.
  - [x] A3, 2026-12-15: app/search/loading.tsx shows "Checking stores…"; app/search/error.tsx shows a message and a "Try again" button (Next.js 16 retry()), so no blank page (FR-17). Checked live with a slowed search and a thrown error in a scratch copy. Commit 7a9b51b.
  - [x] A4, 2026-12-15: "too low" is now an unofficial price under 50% of the median of the other listings in its group (was 60% of the median official price); flagged, last, never "Cheapest"; grouped card only (FR-11, P-10). Wording conflict logged as P-17 in docs/PLAN.md. Commit 3e4987f.
  - [x] A5, 2026-12-15: every price view says "shipping not included": results header (grouped card and mixed grid), footer on every page, home page. No fix needed; a guard test added (FR-12). Checked live at 390 px. tsc, 40 of 40 tests and next build pass. Commit f416633.
  - 2026-12-15, A1 to A5 report decisions: P-17 accepted as built (a no-official-listing test added, passes, no rule change; commit 2c4b90d); the four PRD line changes approved; source-reading checks for A2 and A3 accepted, render-level tests moved to Later in docs/PLAN.md.
  - [x] A6, 2026-12-15: list approved as on disk (commit 1f4b0d4). Option (a): 7 brand-and-model queries, not 12 (the 12 came from the gadget-only plan). SM-1 is measured over q01 to q06 and q19, a smaller sample than planned. q07 stays a mixed-grid trap; brand-only queries expect a mixed grid (FR-9). Commit 47c8696.
  - [x] A7, 2026-12-15: 20 queries run live one at a time, no blocks, fixtures in spike/match-fixtures/ (q01, q03, q04, q05, q07, q19 reusable for A9). SM-1 = 4 / 7 = 57.1%, under the 90% target; all 20: 16 / 20. Misses: q02, q03, q04 (other models in the group), q08 (brand-only search grouped). q19 ran without Lazada (local Chrome error, not a block). Offline check lib/match.test.ts, misses as TODO tests. Commits 6cc9c09, 5f097a3, ce029d9.
  - [x] A8, 2026-12-15: grades unchanged from A7. q19 rerun live with Lazada (40 rows), still a mixed grid, pass. Four general rules, one commit each: letter-only codes must be in capitals in most titles naming them (q08); no title naming a second model of the family (q04, q03); no edition the search does not name (q02); "play"/"active" right after the code is a sub-model (q02). SM-1 = 7 / 7 = 100% (passes / judged, q01 to q06 and q19); all 20: 20 / 20; the other 16 keep their A7 verdicts. Hold-out, 3 new queries run once (not SM-1): 0 / 3, causes in P-20, not fixed. tsc, 75 of 75 tests and next build (scratch clone) pass. Commits 615b24f, 8d1ecb5, 5ccdf7d, f07d537, ba402ca, b6700f2, f530251, bd6e24f. Proposed: P-18, P-19, P-20.
  - 2026-12-15, A8 report decisions: P-18 and P-19 accepted as proposed; P-20 accepted as step A8b; h03 marked an invalid hold-out (no store listed the product). Commit fe8ee18.
  - [x] A8b, 2026-12-15: two general rules, one commit each: a hyphenated model code is one token, so "WH-CH520 / WH-CH530" leaves the h01 group (b00fb82); two adjacent searched letter words joined equal a title word, so "Powerbank" holds "power bank" and h02 groups (33b07e3). h01 and h02 are regression tests now (2 / 2); h03 invalid, not scored, with a safe-grid test (7f1c8d4). SM-1 = 7 / 7 = 100%; all 20: 20 / 20, no verdict or group size changed. Fresh hold-out, chosen before running and run once (819d8a8, 4651cc4): 2 / 3 judged. h04 Samsung EP-TA800 pass (group of 1), h05 8BitDo Ultimate 2C miss (Bluetooth and Wired mixed, P-21), h06 Huawei Band 9 pass. Phase 4 box "Group the same product across stores" ticked under the 2 of 3 rule; the fresh hold-out groups are Lazada-only. tsc, 83 of 83 tests and next build (scratch clone) pass. Proposed: P-21.
- **Release B, public link (FR-18 to FR-23):** steps B1 to B11 and B13 to B15 in `docs/PLAN.md` (B12 dropped; B15 is the README and screenshots, for the portfolio). Starts after Release A. Not started.
- Shopify stores count as shipped only after their 10-price check (step A9). A store that fails is marked "not shipped" here and does not delay Release A.

## Later

- [ ] **Live Lazada price for one product.** When someone opens a single product, check its live page price once, on demand only. Not built.
- [ ] **Saved searches** (a personal list) and **price alerts.** Moved out of v1 on 2026-12-15. The 6-hour result cache stays in v1.
- [ ] **"Check on Shopee" link.** Moved out of v1 on 2026-12-15.
