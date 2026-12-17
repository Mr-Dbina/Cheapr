# Cheapr

Compare prices for any item across Lazada and Philippine online stores, cheapest first.

Live: https://cheapr-azure.vercel.app (anyone can see saved prices; starting a new search needs an invited Google account)

| 1440 px | 390 px |
|---|---|
| ![Search results at 1440 px](docs/screenshots/search-1440.png) | ![Search results at 390 px](docs/screenshots/search-390.png) |
| ![Home page at 1440 px](docs/screenshots/home-1440.png) | ![Home page at 390 px](docs/screenshots/home-390.png) |

## How it works

- Type a brand and model ("Logitech G304") or a broad term ("sunscreen"). Matching listings from different stores are grouped into one card with the cheapest price; broad searches show a mixed grid.
- Stores searched (9; each non-Lazada store is a Shopify store that passed a 10-price check):
  - General: Lazada
  - Electronics: Datablitz, PCWorx, DynaQuest, Digital Walker
  - Fashion: Penshoppe, BENCH
  - Sports: Toby's Sports
  - Beauty: Happy Skin
- Every search asks Lazada, plus the stores whose category the search names (electronics stores when it names none). More stores are registered but not searched until they pass the price check (`lib/stores.ts`).
- v1 compares prices across 9 Philippine stores in 5 categories (general, electronics, fashion, sports, beauty). Items outside those categories are mostly found on Lazada alone. Adding more categories and stores is parked after v1.
- The deployed site never contacts the stores. A worker on the owner's PC takes queued searches from Postgres (Neon), searches the stores, and saves the result. The site shows the newest saved result to everyone and asks for a new one when it is missing or 6 hours old.
- Sign-in is Google through Neon Auth. Only emails on the invite list can start new searches.

Stack: Next.js 16 (App Router), TypeScript, Tailwind, Playwright (Lazada), Neon Postgres and Neon Auth, Vercel.

## Known limits

- New prices only arrive while the owner's PC runs the worker. When it is off, saved prices still show, and new searches say the checker is offline.
- Item prices only: shipping is not included, and Lazada promos may lower the price at checkout.
- Product grouping is checked against a fixed set of test searches: 6 of 7 grouped searches pass (85.7%, target 90%). Searches that differ only by size or part number can show as a grid instead of one card.
- The rate limit and cache live in the worker's memory; there is one worker, so they are shared in practice (not yet checked on the deployed site).
- Beyond the Box is not shipped (its pages timed out in the store check).

## Run it

Built and tested with Node 24 (the worker and tests run TypeScript files directly with `node`).

```powershell
npm ci
npm run dev        # http://localhost:3000
```

Without database settings, `npm run dev` searches the stores directly from your machine (Release A mode).

With the Release B settings in `.env.local` (`SITE_DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`) and the worker's `DATABASE_URL` in `.env.neon` (both git-ignored), start the site and the worker together:

```powershell
powershell -File scripts/dev.ps1   # Ctrl+C stops both
```

Or start the worker alone with `npm run worker`.

Checks:

```powershell
npm run typecheck
npm test
npm run build
```

Plan, decisions and progress: `docs/PRD.md`, `docs/PLAN.md`, `docs/TRACKER.md`.
