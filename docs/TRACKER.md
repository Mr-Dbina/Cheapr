# Tracker

Open items from the Shopify and Lazada connectors. `feat/shopify-connector` was fast-forwarded into `main` on 2026-12-15 (user decision, local only, not pushed) with the first two still open: close them before the site is deployed.

- [ ] **Invite-only search.** There is no login yet, so anyone who can open the site can trigger requests to the stores.
- [ ] **Shared rate limit and cache.** Both live in memory (`lib/connectors/index.ts`, `lib/connectors/shopify.ts`, `lib/connectors/lazada.ts`), so each server process has its own.
- [x] **Lazada price check: closed, pass mark waived (not passed).** The user waived the 9 of 10 mark on 2026-12-15 because of the limit below. Re-run 2026-12-15 with `node spike/price-check.ts`, now through `searchLazada`, same 10 queries: 8 of 10 raw, 8 of 8 on prices the search data can see. In both misses Cheapr showed a higher price than the page (₱625 vs ₱550, ₱243.04 vs ₱238.04), from after-load LazFlash promos.
  - Lip tint: fixed. LazSelects (app-only) rows are dropped; the new top row matches.
  - Frying pan: ₱625 vs ₱550, the after-load promotion in the known limit below.
  - Molten basketball (matched on the first run): ₱243.04 vs ₱238.04 on the page. Search data has no 238.04 (`priceCompare.displayPrice` 24304), same after-load promotion limit.
- **Known limit: Lazada promotions applied after the page loads.** Some product pages lower the price once a live promotion loads (frying pan: search ₱625, page ₱550 in LazFlash). The search data carries no flash-sale, voucher or promotion price for these rows (checked 2026-12-15: `promotionId` empty, `priceCompare.displayPrice` equals `price`, no 550 anywhere in the response), so Cheapr keeps the search price and can show more than the page. No price is invented. Product pages are not loaded during searches. The results page says so once under Lazada results.
- [ ] **Shopify price check.** Compare 10 Shopify prices with the live product pages.
- [ ] **Requests from Vercel.** Check that the Shopify stores accept requests from Vercel's servers. Lazada cannot run there: it shows "Lazada prices are only available when the local server is running" until the Supabase worker exists.

## Phase 2: plan

- [x] **Write the PRD.** `docs/PRD.md`, 2026-12-15.
- [ ] **User approves the PRD** and answers its 5 blocking questions. Waiting.
- [ ] **Fill in tech, screens, database, build steps.** Not started; only after approval.

## Later

- [ ] **Live Lazada price for one product.** When someone opens a single product, check its live page price once, on demand only. Not built.
