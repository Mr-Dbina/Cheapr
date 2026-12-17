# N4 query set (frozen 2026-12-17)

**Frozen before any live run. Do not swap, edit or drop a query after results are seen.** Approved by the owner with no swaps; run once on 2026-12-17 (results below).

Fresh: none of these appear in `lib/routing.test.ts`, `spike/*queries*.json`, `spike/match-fixtures/`, or earlier checks (bucket hat, badminton racket, lip balm, keyboard, cap, sunscreen, q01 to q20, h01 to h06 excluded).
Expected stores come from `selectStores(query, SHIPPED_STORE_IDS)` in `lib/routing.ts` at commit 2e58587 (checked with Node, no store request). Shipped order: Lazada, Datablitz, PCWorx, DynaQuest, Digital Walker, Penshoppe, BENCH, Toby's Sports, Happy Skin. E4 = Datablitz, PCWorx, DynaQuest, Digital Walker. Beyond the Box and the 7 candidates are in no list.

| ID | Query | Intent | Expected asked stores | Note |
|---|---|---|---|---|
| n4-01 | `stapler` | unknown (office) | Lazada + E4 | no keyword; fallback |
| n4-02 | `car wax` | unknown (automotive) | Lazada + E4 | no keyword; fallback |
| n4-03 | `portable monitor` | electronics | Lazada + E4 | `monitor` |
| n4-04 | `usb c hub` | electronics | Lazada + E4 | `usb` |
| n4-05 | `denim jacket` | fashion | Lazada, Penshoppe, BENCH | `jacket` |
| n4-06 | `cargo pants` | fashion | Lazada, Penshoppe, BENCH | `pants` |
| n4-07 | `jump rope` | sports | Lazada, Toby's Sports | `jump rope` |
| n4-08 | `volleyball knee pads` | sports | Lazada, Toby's Sports | `volleyball` |
| n4-09 | `setting powder` | beauty | Lazada, Happy Skin | `powder` |
| n4-10 | `micellar water` | beauty | Lazada + E4 | **gap:** no beauty keyword matches; beauty intent falls back to electronics |
| n4-11 | `basketball shoes` | cross-category (sports + fashion) | Lazada, Penshoppe, BENCH, Toby's Sports | `basketball` + `shoes`; asks both |
| n4-12 | `dog shampoo` | out-of-category (pets) | Lazada, Happy Skin | **gap:** `dog` = pets (no shipped store), `shampoo` = beauty, so a pet item goes to a beauty store |

## Pass / fail rubric (per query, run once)

1. **Routing:** the stores asked (worker log) equal the expected list exactly. Any extra or missing store = fail. For n4-10 and n4-12 the expected list is today's behaviour; a match passes routing and the gap stays recorded, not fixed.
2. **Store result:** each non-Lazada asked store gives rows, or an empty result or error that is shown and recorded. A store that is asked but silently missing = fail. Record per store: rows / empty / error.
3. **Price spot-check (flag):** for one row per query from a non-Lazada store, open its product page and compare the price. Record match / mismatch / not checkable. Lazada pages may show no price (N3b); that is "not checkable", not a pass.
4. **Matching (informational):** record mode (grouped card or mixed grid) and whether the top result is the searched item type. Target per category set by owner (Release N done-when is Proposed).

## Live N4 results (run once, 2026-12-17, 23:41 to 23:43 PST, Philippine time)

**How it ran.** The 12 queries above ran verbatim, once each, in order, 8 s apart, with no retries and no swaps. They ran from the owner's PC through the same code path the worker uses: `createSearchAll` with the same connectors (`lazadaConnector` and `SHOPIFY_STORES` through `shopifyConnector`) and `selectStores`, then `shippedOnly` and `toResult`. A throwaway script outside the repo ran them, with no database, no `.env` and no code change.

**Asked stores: observed directly, not from the worker log.** `worker/index.ts` logs only the totals (`rows`, `store error(s)`). It does not log or save the list of stores it asks. The run script wrapped each connector's `search` to record each call, so the asked lists below are the stores that were actually called.

**Spot-check.** One request per query, no retry. For Shopify stores the request was the product's `.js` JSON. For Lazada it was one plain page GET. The checked row is the first non-Lazada row, or a Lazada row when no other store had any.

| ID | Query | Asked stores (observed) | Routing | Non-Lazada store results | Lazada | Mode (shown rows) | Spot-check: listed / page |
|---|---|---|---|---|---|---|---|
| n4-01 | `stapler` | Lazada + E4 | pass | Datablitz empty (0), PCWorx empty (0), DynaQuest empty (0), Digital Walker 1 row | 40 rows | mixed (39) | Digital Walker "Desktop Monitor Stand" ₱1,245 / ₱1,245: match (row not a stapler, not shown in grid) |
| n4-02 | `car wax` | Lazada + E4 | pass | Datablitz, PCWorx, DynaQuest, Digital Walker: all empty (0) | 40 rows | mixed (34) | Lazada "Rivers Wash and Wax Shampoo…" ₱175.21 / no price on page (HTTP 200, no bot challenge): not checkable |
| n4-03 | `portable monitor` | Lazada + E4 | pass | Datablitz 10, PCWorx 10, DynaQuest 10, Digital Walker 10 | 39 rows (1 app-only row dropped) | mixed (61) | Datablitz "DreaMonitor Arie 1401D…" ₱14,995 / ₱14,995: match |
| n4-04 | `usb c hub` | Lazada + E4 | pass | Datablitz 10, PCWorx 10, DynaQuest 10, Digital Walker 10 | 40 rows | mixed (67) | Datablitz "UGREEN USB-C TO 4 USB 3.0 Hub" ₱602 / ₱602: match |
| n4-05 | `denim jacket` | Lazada, Penshoppe, BENCH | pass | Penshoppe 10, BENCH 10 | 40 rows | mixed (49) | Penshoppe "Slim Denim Zip Jacket" ₱799 / ₱799: match |
| n4-06 | `cargo pants` | Lazada, Penshoppe, BENCH | pass | Penshoppe 10, BENCH 10 | 40 rows | mixed (48) | Penshoppe "Slim Fit Cargo Pants" ₱499 / ₱499: match |
| n4-07 | `jump rope` | Lazada, Toby's Sports | pass | Toby's Sports 10 | 40 rows | mixed (48) | Toby's "Elite Soft Grip Jump Rope" ₱199 / ₱199: match |
| n4-08 | `volleyball knee pads` | Lazada, Toby's Sports | pass | Toby's Sports 10 | 40 rows | mixed (32) | Toby's "Mizuno Volleyball Knee Pad" ₱899 / ₱899: match |
| n4-09 | `setting powder` | Lazada, Happy Skin | pass | Happy Skin 10 | 39 rows (1 app-only row dropped) | mixed (29) | Happy Skin "Dew Aqua Cooling Setting Powder" ₱699 / ₱699: match |
| n4-10 | `micellar water` | Lazada + E4 | pass (gap) | Datablitz, PCWorx, DynaQuest, Digital Walker: all empty (0) | 40 rows | mixed (37) | Lazada "Garnier Vitamin C Brightening Micellar Water" ₱149 / no price on page (HTTP 200, no bot challenge): not checkable |
| n4-11 | `basketball shoes` | Lazada, Penshoppe, BENCH, Toby's Sports | pass | Penshoppe 10, BENCH 10, Toby's Sports 10 | 40 rows | mixed (48) | Penshoppe "Women's Mary Jane Sneakers" ₱1,299 / ₱1,299: match (not basketball shoes, not shown in grid) |
| n4-12 | `dog shampoo` | Lazada, Happy Skin | pass (gap) | Happy Skin 6 | 40 rows | mixed (29) | Happy Skin "Hair Volume & Bouncy Volumizing Shampoo" ₱399 / ₱399: match (human shampoo, not shown in grid) |

E4 = Datablitz, PCWorx, DynaQuest, Digital Walker. "Empty (0)" means the store's search resolved with an empty list and no error. No store errored, was blocked, or timed out (`errors` was empty on all 12). Matching: every query gave a mixed grid, with no grouped card, as expected for generic item searches. In every query the top grid row was the searched item type. The weak case is n4-02, whose top row is a "Wash and Wax" shampoo rather than a wax.

**Routing gaps (confirmed live, not fixed):**
- n4-10 `micellar water`: beauty intent, but no beauty keyword matches, so the search falls back to the 4 electronics stores. All 4 returned empty, and Happy Skin was not asked. Only Lazada served the query.
- n4-12 `dog shampoo`: `shampoo` routes the pet item to Happy Skin. Its 6 rows were human hair products, none containing "dog", so none were shown in the grid. Only Lazada served pet shampoo.

**Findings:**
- An empty store is recorded at the connector, which returns an empty list, but it is not shown per store. `toResult` and the saved `search_results` carry only errors, blocks and local-only stores. A user cannot tell from the page that, for example, Datablitz was asked and had none. This is not a silent failure under the rubric, since each store's call resolved, but it is unrecorded in the saved result.
- Lazada product pages were fetched with a plain GET (HTTP 200, no challenge page), but no price was in the HTML, so the 2 Lazada spot-checks are not checkable. This matches the N3b finding. Lazada checkout discounts are not shown on listings either.

**Tally:** routing 12 / 12 pass against the expected lists (n4-10 and n4-12 pass as today's behaviour, gaps recorded). Non-Lazada store results: 0 errors, 0 blocks, 0 silent misses. 11 asked-store results were explicit empties: E4 on n4-02 and n4-10 (8), plus Datablitz, PCWorx and DynaQuest on n4-01 (3). Spot-checks: 10 match, 0 mismatch, 2 not checkable (Lazada, no price on page), 0 blocked. Beyond the Box and the 7 candidates: 0 requests (no call recorded to any of them).
