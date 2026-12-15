# Tracker

Open items from the Shopify and Lazada connectors. `feat/shopify-connector` was fast-forwarded into `main` on 2026-12-15 (user decision, local only, not pushed) with the first two still open: close them before the site is deployed.

- [ ] **Invite-only search.** There is no login yet, so anyone who can open the site can trigger requests to the stores.
- [ ] **Shared rate limit and cache.** Both live in memory (`lib/connectors/index.ts`, `lib/connectors/shopify.ts`, `lib/connectors/lazada.ts`), so each server process has its own.
- [ ] **Lazada price check: 8 of 10 match, pass mark is 9.** Re-run 2026-12-15 with `node spike/price-check.ts`, now through `searchLazada`, same 10 queries.
  - Lip tint: fixed. LazSelects (app-only) rows are dropped; the new top row matches.
  - Frying pan: ₱625 vs ₱550, the after-load promotion in the known limit below.
  - Molten basketball (matched on the first run): ₱243.04 vs ₱238.04 on the page. Search data has no 238.04 (`priceCompare.displayPrice` 24304), same after-load promotion limit.
- **Known limit: Lazada promotions applied after the page loads.** Some product pages lower the price once a live promotion loads (frying pan: search ₱625, page ₱550 in LazFlash). The search data carries no flash-sale, voucher or promotion price for these rows (checked 2026-12-15: `promotionId` empty, `priceCompare.displayPrice` equals `price`, no 550 anywhere in the response), so Cheapr keeps the search price and can show more than the page. No price is invented.
- [ ] **Shopify price check.** Compare 10 Shopify prices with the live product pages.
- [ ] **Requests from Vercel.** Check that the Shopify stores accept requests from Vercel's servers. Lazada cannot run there: it shows "Lazada prices are only available when the local server is running" until the Supabase worker exists.
