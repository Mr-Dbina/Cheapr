# Tracker

Open items that must be closed before `feat/shopify-connector` is merged to `main`.

- [ ] **Invite-only search.** There is no login yet, so anyone who can open the site can trigger requests to the stores.
- [ ] **Shared rate limit and cache.** Both live in memory (`lib/connectors/index.ts`, `lib/connectors/shopify.ts`), so each serverless instance has its own.
- [ ] **Price check.** Compare 10 prices with the live product pages.
- [ ] **Requests from Vercel.** Check that the stores accept requests from Vercel's servers.
