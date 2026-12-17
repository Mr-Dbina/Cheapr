# N4 query set (frozen 2026-12-17)

**Frozen before any live run. Do not swap, edit or drop a query after results are seen.** Awaiting owner approval; not run yet.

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
