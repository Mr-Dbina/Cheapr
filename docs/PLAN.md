# Cheapr v1 plan (Phase 2, step 3)

Status: **Approved** by the user on 2026-12-15, with the changes in section 5. Written 2026-12-15 from the approved `docs/PRD.md`.

How to read this:
- Sections 1 to 4 follow the PRD. Anything the PRD, the spec or the user's answers did not decide is tagged **(P-n)** and listed in section 5 with the user's decision of 2026-12-15. New open points found during the build are added under **Proposed** at the end of section 5.
- Release A (local, FR-1 to FR-17) is finished first. Release B (public link, FR-18 to FR-23) starts after it.
- Build steps are numbered A1… and B1…. Each one fits one sitting and ends with a "Done when" check. **(YOU)** marks a step that needs the user.

---

## 1. Tech: what runs where

| Part | Release A (local) | Release B: Vercel site | Release B: worker on the PC |
|---|---|---|---|
| Next.js site (`app/`, `components/`) | `npm run dev` on the PC. The search page calls `lib/search.ts`, which scrapes inline. | Serves pages, Google sign-in, reads saved results, creates search jobs. **Never scrapes.** [Spec: "the worker runs both adapters"] | Not used. |
| Connectors (`lib/connectors/`) | Run inside the Next.js server. | Not called. | Run here: Lazada (Playwright) and the 5 Shopify stores. |
| Matching and ranking (`lib/search.ts` `toResult`, `lib/rank.ts`) | Next.js server and browser, as today. | Same code, run on the saved listings at page time. | Not used. |
| Supabase (Postgres + Auth) | Not used. | Anon key only, plus the visitor's session. | Service key, kept in the PC's `.env`. |
| Groq `openai/gpt-oss-120b` | Only if FR-13 is needed (step A10). | Same. | Not used. |

**The connector interface does not change.** `Connector`, `Listing`, `StoreError` and `SearchAllResult` in `lib/connectors/types.ts` stay as they are, and `lib/connectors/` has no Next.js imports today (checked: only `node:` modules and `playwright`). The worker imports `searchAll` from `lib/connectors/index.ts` directly, the same way `npm test` already runs these files with Node. Moving scraping to the worker is a new caller, not a rewrite.

### How the site, Supabase and the worker fit together (Release B)

```
Visitor's browser
   |  /search?q=...
   v
Vercel site (Next.js) ---- reads ----> search_results  (anyone)
   |                 ---- reads ----> worker_status   (is the PC on?)
   |  invited + signed in + no fresh result + worker on
   |---- inserts ----> search_jobs (status queued)      RLS: invited only
                            ^
                            | claim_job(), then update status
Worker on the PC (npm run worker)
   |-- searchAll(query): Lazada + 5 Shopify stores, one search at a time
   |-- inserts ----> search_results (listings, errors)
   |-- updates ----> search_jobs (done / blocked / failed, result_id)
   '-- every 15 s --> worker_status.last_seen_at (P-5)
```

**Who writes, who reads**

| Table | Written by | Read by |
|---|---|---|
| `invites` | The user, in the Supabase dashboard (P-14) | Only the `is_invited()` database function |
| `search_jobs` | Site server: insert, as the signed-in invited user. Worker: status updates. | Worker; site (status of a job while the page waits) |
| `search_results` | Worker only | Site, for every visitor (FR-21) |
| `worker_status` | Worker only | Site |

**A search, step by step**
1. The page normalises the query to a `query_key` (P-3) and reads the newest `search_results` row for it.
2. Under 6 hours old: show it, no store requests (FR-18, NFR-1).
3. Older or none, and the visitor is signed out or not invited: show the newest saved result with its age, or "no saved result", and say why a new search cannot start (FR-21).
4. Older or none, the visitor is invited, the worker is on: the site's server inserts a `search_jobs` row, or reuses a queued or running one for the same `query_key`. The page shows the saved result, if any, and a "getting new prices" message, and checks the job every 2 seconds (P-6).
5. The worker claims the job, runs `searchAll`, saves one `search_results` row, and marks the job `done`, or `blocked` when a store blocked (FR-14). The page then shows the new result through the same `toResult` and components used today. Per-store messages come from the saved `errors` (FR-14, FR-15).
6. No answer within 30 seconds: the page says the search is taking too long and keeps the saved result on screen (NFR-2).

**When the PC is off**
- `worker_status.last_seen_at` is older than 60 seconds, so the worker counts as off (P-5).
- The site does not create a job. It shows the newest saved result with its age and says new prices need the worker; with no saved result it says so (FR-19). Saved results load, because they come from Supabase only (FR-23).
- A job queued just before the PC went off hits the 30-second message. When the worker starts again it expires queued jobs older than 5 minutes instead of running them (P-7).

**Invite list against FR-20 (the server enforces it, not the UI)**
- Layer 1, site server: the route that creates a job reads the session from the cookie on the server. No session: 401. Session whose email is not invited: 403. The page's button state is only a hint.
- Layer 2, database: the anon key is public, so anyone can call Supabase directly. `search_jobs` allows `insert` only when `is_invited()` is true and `created_by = auth.uid()`. The anon role has no insert policy. A signed-out caller and a non-invited account are both refused by Postgres, even if they skip the site.
- `invites`, `search_results` and `worker_status` have no client write policies. Only the worker (service key) and the user (dashboard) write them.
- The service key is only in the PC's `.env`, never in Vercel and never in the browser (NFR-10). The Vercel site needs only the anon key.
- Both layers are tested in steps B3 and B8, and again on the deployed site in B13.

**NFR-4 (shared rate limit and cache).** In Release B only one process scrapes: the single worker (P-8). Its in-memory rate limit is therefore shared by every scrape. The 6-hour cache is the `search_results` table, shared by every site process. The in-memory cache in `createSearchAll` stays as a second, short-lived layer inside the worker.

---

## 2. Screens

No visual redesign. The hero, logo and theme stay as they are.

| Screen | Path | Purpose | Release |
|---|---|---|---|
| Home | `/` | Search box and example searches. Unchanged in A. In B, a "Sign in with Google" / "Sign out" link is added to the existing header (P-15). | A, B |
| Search results | `/search?q=` | One page with the states below. | A, B |
| Sign-in callback | `/auth/callback` | No UI. Finishes Google sign-in and returns to the page the visitor came from. | B |

**Search results states**

| State | Requirement | Release | Built? |
|---|---|---|---|
| Grouped card, cheapest first, "too low" warning | FR-7, FR-9, FR-11 | A | Partly |
| Mixed grid | FR-8 | A | Yes |
| "Official stores only" toggle, on by default | FR-10 | A | Yes |
| Lazada promo note, once | FR-2 | A | Yes |
| Store blocked / store failed / Lazada local-only messages | FR-14, FR-15, FR-16 | A | Yes for Lazada |
| No results | FR-17 | A | Yes |
| Loading | FR-17 | A | No |
| Error (page could not load) | FR-17 | A | No |
| Every store failed | FR-15, FR-17 | A | No |
| Saved result with its age | FR-18, FR-19 | B | No |
| Getting new prices (job queued or running) | FR-22, NFR-2 | B | No |
| Worker off: saved result plus "new prices need the worker", or no saved result | FR-19, FR-23 | B | No |
| Signed out, or not on the invite list: saved result plus the reason a new search cannot start | FR-20, FR-21 | B | No |
| Taking too long (30 seconds) | NFR-2 | B | No |

There is no invite-list screen, no saved-searches screen and no alerts screen.

---

## 3. Database (Supabase Postgres, Release B)

One migration file, `supabase/migrations/0001_init.sql`. Row level security (RLS) is on for every table.

### `invites`
| Column | Type | Notes |
|---|---|---|
| `email` | text, primary key | Stored lower case: `check (email = lower(email))`. |
| `added_at` | timestamptz, default `now()` | |

No policies, so no client can read or write it. Function `is_invited()`: `security definer`, returns true when `lower(auth.jwt() ->> 'email')` is in `invites`. Google sign-in gives a verified email.

### `search_results`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid, primary key, default `gen_random_uuid()` | |
| `query_key` | text, not null | Normalised query (P-3). |
| `query` | text, not null | As typed, for the page heading. |
| `listings` | jsonb, not null | `Listing[]` exactly as `searchAll` returns it (P-2). |
| `errors` | jsonb, not null | `StoreError[]` exactly as `searchAll` returns it. |
| `created_at` | timestamptz, default `now()` | The result's age (FR-18, FR-19). |

Index on `(query_key, created_at desc)`. Policy: `select` for `anon` and `authenticated`. No insert policy: only the worker's service key writes. The site rebuilds the page with `toResult(query, { listings, errors })`, the function used today, so ranking and the official toggle work on saved results too.

### `search_jobs`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid, primary key, default `gen_random_uuid()` | |
| `query` | text, not null | `check (char_length(query) between 1 and 80)` (FR-1). |
| `query_key` | text, not null | |
| `status` | text, not null, default `'queued'` | `queued`, `running`, `done`, `blocked`, `failed`, `expired` (P-4). |
| `created_by` | uuid, not null, default `auth.uid()`, references `auth.users` | |
| `created_at` | timestamptz, default `now()` | |
| `started_at`, `finished_at` | timestamptz, null | |
| `result_id` | uuid, null, references `search_results` | Set when the worker saves a result. |
| `error` | text, null | Short reason for `failed`. |

Unique partial index on `query_key` where `status in ('queued', 'running')`, so two people searching the same thing share one job. Policies: `insert` for `authenticated` with check `is_invited() and created_by = auth.uid() and status = 'queued'`; `select` for `authenticated` using `is_invited()`. No update or delete policy for clients. Function `claim_job()`, granted to `service_role` only: marks the oldest `queued` row `running` and returns it (`for update skip locked`). The worker reads queued rows; the site never scrapes.

### `worker_status`
| Column | Type | Notes |
|---|---|---|
| `id` | int, primary key, `check (id = 1)` | One row. |
| `last_seen_at` | timestamptz | Updated by the worker every 15 seconds (P-5). |

Policy: `select` for `anon` and `authenticated`. Only the worker writes.

---

## 4. Build steps

Every step names the FRs it serves. Steps marked "check" confirm built work and change code only if the check fails.

### Release A: local app (FR-1 to FR-17)

- **A1. Shopify login and challenge pages count as "blocked" (FR-14).** In `lib/connectors/shopify.ts`, an HTML answer instead of JSON (login, password or challenge page) or an HTTP 403 throws an error named `BlockedError`, with no retry. `searchAll` already reports that name as `blocked`. Done when a new test in `lib/connectors.test.ts` with a fake HTML answer gives `blocked: true` after one request.
- **A2. "Every store failed" state (FR-15, FR-17).** When no listings come back and every store failed or was blocked, `components/SearchResults.tsx` says "Could not check any store" with the per-store reasons, instead of "No products found". Done when the page shows that text with `CHEAPR_SIMULATE_BLOCK=1` and the Shopify stores unreachable.
- **A3. Loading and error states (FR-17).** Add `app/search/loading.tsx` ("Checking stores…") and `app/search/error.tsx` (a message and a retry link). Read the Next.js 16 docs in `node_modules/next/dist/docs/` first. Done when a slow search shows the loading text and a thrown error shows the message, not a blank page.
- **A4. Apply the approved "too low" rule (FR-11).** In `lib/rank.ts`, flag a non-official listing whose price is under 50% of the median of the **other** listings in the same group (today: under 60% of the median official price). Applied to the grouped card only (P-10). Update the test in `lib/search.test.ts`. Done when tests show: flagged under 50%, not flagged at 50% or more, a flagged listing is never "Cheapest".
- **A5. Check "shipping not included" on every price view (FR-12).** Check `PriceComparisonCard`, `MixedResultsGrid`, the results header and the home page. Done when every view that shows a price says "shipping not included" and a search of the code finds no "shipping included".
- **A6. (YOU) The 20-query match list (SM-1, FR-7, FR-9).** Write `spike/match-queries.json`: 20 real queries, a mix of gadgets and other items, with 7 that test grouping by brand and model (changed 2026-12-15 from "at least 12 with a brand and model": that number came from the gadget-only plan, and Cheapr now covers any item, so most real queries name no model). SM-1 is measured over those 7 grouping queries: q01 to q06 expect one grouped product and q19 expects a safe non-grouping. This sample is smaller than the plan assumed, so one miss moves the score by about 14 points. The other 13 queries check that brand-only and no-brand searches stay a mixed grid (FR-8, FR-9 "when unsure, don't group") and are reported beside the score. Done when the user has reviewed and approved the list. **Done 2026-12-15: approved as on disk (commit 1f4b0d4), q07 kept as a mixed-grid trap.**
- **A7. Run the match check and save the listings (SM-1, FR-7, FR-9).** `spike/match-check.ts` runs the 20 queries through `searchAll` once, spaced out, and saves raw listings to `spike/match-fixtures/` so later checks need no store requests. It prints each grouped card for grading. Done when the fixtures exist and the user has graded each query right or wrong, giving a score. **Done 2026-12-15:** each query judged against its `expect` only. Live run, no blocks, all 20 fixtures saved. SM-1 = passes / judged over q01 to q06 and q19 = 4 / 7 = 57.1% (target 90%); all 20 queries: 16 / 20. Misses for A8: q02, q03, q04 (a grouped card holds other models), q08 (brand-only search grouped). q19 ran without Lazada (a local Chrome error, not a block) and was judged on the Shopify rows. Grouped cards were graded by reading the titles (`spike/match-grades.json`); the user may overrule a grade. Results in `spike/match-results.json`; the offline check is `lib/match.test.ts`, where each miss is a TODO test.
- **A8. Fix grouping misses (FR-7, FR-9).** For each wrong group from A7, add a test from the saved fixture, then fix `sameProduct` in `lib/search.ts`. One sitting fixes one batch of misses; repeat the step if more are left. Done when SM-1 reaches 90% or more on the fixtures and `npm test` passes. **Done 2026-12-15:** user grades unchanged from A7 (SM-1 before the fixes 4 / 7 = 57.1%). q19 rerun live once with Lazada (40 rows): still a mixed grid, pass. Four general rules in `sameProduct`, one commit each: a letter-only code is a model only when most titles naming it write it in capitals (q08); a title naming a second model of the same family is not grouped, "RK61 RK71", "Go 4 / Go 5" (q04, q03); a title naming an edition the search does not name is not grouped, "Vitality Edition" (q02); "play" or "active" right after the model code names a sub-model (q02). SM-1 = passes / judged over q01 to q06 and q19 = 7 / 7 = 100%; all 20: 20 / 20. The other 16 queries keep their A7 verdicts, and q01, q05, q06 keep their group sizes. A7 TODO tests are real tests; new rule tests use made-up titles. Hold-out (3 queries chosen after the fixes, run live once, not part of SM-1, `spike/holdout-*.json`): 0 / 3, see P-20; not fixed in A8.
- **A8b. Hold-out follow-up: hyphenated codes and joined words (FR-7, FR-9, P-20).** Scope is the two hold-out causes only, each a general rule in `sameProduct` with unit tests on made-up titles, no word lists: (1) a model code with an internal hyphen, such as WH-CH520, is one token for comparison, and the two-model rule applies to it (h01 `sony wh-ch520 headphones`); (2) a searched word pair written as two words in the query and one word in a title ("power bank" and "Powerbank") still counts as present (h02 `anker 622 power bank`). h03 `philips hd9252 air fryer` is an invalid hold-out: no store listed the product. Its fixture is kept, its `expect` is unchanged and it is not counted; an offline test with made-up titles shows that when no title carries the searched model, nothing is grouped. After the fixes h01 and h02 become tuning queries in the regression set with their fixtures and grades, and no longer count as hold-out. A fresh hold-out of 3 new brand-and-model queries (h04 to h06), in 3 categories different from each other and from h01 to h03, is chosen before running, run live once, and not tuned on. None of the 20 queries, h01 or h02 may get a worse verdict. Done when both rules are in with tests, `npm test` passes, and the fresh hold-out is recorded. The Phase 4 box "Group the same product across stores" is ticked only if the fresh hold-out scores 2 of 3 or more judged, with no regression on the 20; under 2 of 3, the misses are reported and the step stops without another round of fixes. Runs before A11. **Done 2026-12-15:** two general rules, one commit each: a model code with internal hyphens is one token, so "WH-CH520 / WH-CH530" names a second model of the family and leaves the h01 group (37 to 36 listings; commit b00fb82); two adjacent searched words that are letter words and joined equal a title word count as both, so "Powerbank" holds "power bank" and h02 groups 2 listings (commit 33b07e3). The joined-word rule first also matched codes ("GO4" for "go 4") and grew q03 from 6 to 8 listings; it was narrowed to letter words, so q03 stays at 6 and code spellings remain outside this step. The 20 queries keep their verdicts and group sizes: SM-1 = passes / judged over q01 to q06 and q19 = 7 / 7 = 100%; all 20: 20 / 20. Regression set (h01, h02, `spike/regression-*.json`, `--regression`): 2 / 2. h03 marked invalid, not scored, plus a safe-grid test (commit 7f1c8d4). Fresh hold-out chosen before running (commit 819d8a8) and run live once, no blocks (commit 4651cc4): h04 `samsung ep-ta800 charger` pass (a group of 1 listing), h05 `8bitdo ultimate 2c controller` miss (the card mixes the Ultimate 2C Bluetooth and the Ultimate 2C Wired, see P-21), h06 `huawei band 9` pass (2 Lazada listings). Hold-out = passes / judged = 2 / 3 = 66.7% (h03 excluded), not part of SM-1. The Phase 4 box "Group the same product across stores" is ticked under the 2 of 3 rule; every fresh hold-out group comes from Lazada alone. Caveat recorded 2026-12-15: the fresh hold-out was 2 / 3 on Lazada-only groups, so it did not test grouping across stores (see the A9 proposal).
- **A8c. Conflicting connection types split a group (FR-7, FR-9, P-21).** Scope is the h05 cause only, one general rule in `sameProduct` with unit tests on made-up titles, no per-query words. One closed family list, `CONNECTIVITY` in `lib/search.ts`, in two sides: cable (`wired`, `usb`) and wireless (`wireless`, `bluetooth`, `2.4g`). When the search names none of these words, a title that names only one side is a cable title or a wireless title; a title naming both sides (a tri-mode keyboard) or neither has no side. If one group holds cable titles and wireless titles, they are not grouped together: the side with a strict majority stays with the titles that have no side, and the rest leave. With no majority the group becomes a mixed grid (FR-9: when unsure, do not group). A kept side always has 2 or more titles, so a split never leaves a group of one. A search that names a connection word is left to the existing every-word rule. h05 `8bitdo ultimate 2c controller` moves from the hold-out set to the regression set with its fixture and grade. **User decision 2026-12-15:** its `expect` changes from `grouped-one-product` to `mixed-grid` in the regression set: the search names two products (Ultimate 2C Bluetooth and Ultimate 2C Wired), neither has a majority, so the safe page is a grid. h05 no longer counts as hold-out. No new hold-out round in this step. None of the 20 queries, h01, h02, h04 or h06 may get a worse verdict. Done when the rule and its tests are in, h05 passes as a regression test, `npm test` passes, and SM-1 stays at 7 / 7. **Done 2026-12-15:** the rule as above, commit fd8598c, with 4 unit tests on made-up titles (a 1-to-1 conflict is a grid; a majority side stays with the titles naming no side; an all-"wireless" group still groups and a title with no connection word stays; a tri-mode title has no side and a searched connection word is respected). Trade: the scope as first written (any two different family words conflict) was checked against the saved groups first and would have made q04 a grid (a miss, SM-1 6 / 7) and dropped listings from q02 (9 to 8), q03 (6 to 5) and h01 (36 to 26), because sellers write "Wireless" and "Bluetooth" for the same product and tri-mode keyboards name every mode; so the family is read in two sides. h05: both titles leave ("8BitDo Ultimate 2C Bluetooth Controller" 945, "8BITDO Ultimate 2C Wired Controller" 1,050), one each, no majority, so a mixed grid; none stayed. Every other saved query keeps its mode and group size. SM-1 = passes / judged over q01 to q06 and q19 = 7 / 7 = 100%; all 20: 20 / 20; regression h01, h02, h05: 3 / 3 (commit cab508c); h04 and h06 pass as before. The recorded A8b hold-out run stays at 2 / 3. Offline scoring gave identical results on 2 runs. tsc, 88 of 88 tests and next build (scratch clone) pass. Known limit: two wireless kinds (a Bluetooth model and a 2.4G model of one name) are not told apart; **P-22:** leave it until a hold-out shows it (**Decided 2026-12-15: accepted as proposed**). **Recorded 2026-12-15 (A8c report decisions):** h05's `expect` was changed from `grouped-one-product` to `mixed-grid` **after its result was known** (it had run as a hold-out and missed). The user accepted the change because the query names no connection type, so no single product can be chosen. Because the change was made after seeing the result, h05 is kept out of any score called "hold-out"; it counts only in the regression set.
- **A8d. Strict regrade and version-count words (FR-7, FR-9, P-24).** Added 2026-12-15 after the A9 report. **Strict regrade, offline, from the saved fixtures, before any code change:** every grouped card in the A7 set (q01 to q06, q19), the regression set (h01, h02, h05) and the hold-out set (h04, h06) was read again under "a group must contain one product version" (colours stay variants). Three grades changed, pass to miss, the old grade kept in an `old` field of each grades file (commit d622d19):
  - q04: the card mixes 8 RK61 tri-mode listings with 2 dual-mode listings ("DUAL RK61 ... Dual Mode Bluetooth 5.2 and Wired" 1,709, "RK61 Dual Mode Non-Hotswap" 1,500). The A7 grade was more lenient.
  - q06: the card mixes the HHRCFS 1.4L (the 7-size listing, 975) with the 10L ("... 10L 50 Cups ... HHRC 100FS", 6,098), one each. Grader reading: a size at a very different price is a version; the A7 grade treated sizes like colours and asked the user to confirm. The user may overrule.
  - h02: the card holds "ANKER 622 ... (A1614)" 2,990 and "Anker MagGo 622 ... A1611H11" 5,345.13; another title in the same fixture says "A1611 for old and A1614 for new version", so two versions, one each.
  - No change: q01, q02, q03, q05, q19, h01, h05, h04, h06. q02 "Global Version" and h01 "Official Domestic" are market labels in some titles, with no title naming another version.
  SM-1 = passes / judged over q01 to q06 and q19: old 7 / 7 = 100%, strict 5 / 7 = 71.4%. All 20: 20 / 20 to 18 / 20. Regression: 3 / 3 to 2 / 3. Hold-out h04, h06 unchanged (the recorded A8b hold-out run stays 2 / 3).
  **Rule (SM-1 under 90%):** one closed family list, `VERSION_COUNT` in `lib/search.ts` (single, dual, two, tri, triple, three, quad, four, and the digits 1 to 4), read only on "mode": "Dual Mode", "dual-mode", "3-Mode", "Tri-Mode", "Trimode", "Three Modes". A title naming one count has that version; a title naming none, or two counts, has none and stays. Titles with different counts in one group are split: the count with a strict majority stays with the titles naming none; no majority gives a mixed grid (FR-9). Only these words are compared, so a tri-mode title naming every connection mode (the A8c finding) does not matter here; a searched count word is in every title. Failing tests first (commit 9615e4f), then the rule (commit 0ecba3b), unit tests on made-up titles: a split by majority, a 1-to-1 tie is a grid, an all-"tri-mode" or all-"dual mode" group still groups, "Dual Microphones" or "3 Colors" is no version and a two-count title stays, a searched count word is respected. q04: 10 to 8 listings; left: the two dual-mode titles; stayed: 6 Datablitz "Tri-Mode", Lazada "Tri-Mode / Three Modes" 1,699 and Lazada "2.4G Wireless Wired ... with Bluetooth 5.0" 1,664 (no count word). On all 32 saved fixtures only q04 changed (A7 and the A9 live rows, both 10 to 8). After A8d: SM-1 = 6 / 7 = 85.7%, still under 90%; all 20: 19 / 20; regression 2 / 3. q06 and h02 stay misses (sizes and a second model number, not version-count words): TODO tests, P-25 and P-26. Offline scoring identical on 2 runs. q04 was tuned on after its result was seen.
- **A8e. Sizes and part numbers split a group (FR-7, FR-9, P-25, P-26).** Added 2026-12-15 by the user's decisions (rules first, before Groq). Two general rules in `sameProduct`, each with a closed list or pattern and unit tests on made-up titles; the split uses the same strict-majority helper as A8d (`keepMajority`). (1) Sizes, closed list `SIZE_UNIT` (l, ltr, liter, liters, litre, litres, ml, kg; not "g", since "2.4G" is wireless): titles naming different sizes are different products; "1.8L" and "1.8 Liters" are one size; a title naming several sizes ("in 7 Sizes", "1.4L / 1.8L") is its own label, since its price is for one unknown size. (2) Part numbers (1 or 2 letters, then 3+ digits, letters after the digits are a SKU suffix, so "A1611H11" is "A1611"): titles naming different part numbers are different versions; the searched code written another way ("CH520" for "WH-CH520") is not a part number. Both: a title naming none stays, a strict majority stays, no majority gives a mixed grid. Failing tests first (commit ba2f647), then the rules (commit c28cc1f). **Changed tests, by the P-25 decision:** "A8: size variants of one model still group" became "A8e (P-25): sizes of one model are different products; one each, no majority, is not grouped" (now expects no group); two older capital-letter-code tests had a sized title beside another size ("ZRCFS 1.4L" with "10L"; "HHRCFS ... in 7 Sizes" with "HHRCFS 1.8L"), and the size word was removed from one title in each so they still test capital letters. On the 32 saved fixtures only q06 and h02 changed, both from a grouped card of 2 to a mixed grid (one each, no majority). **Score unchanged:** q06 and h02 still expect a grouped card, so a grid is a miss: SM-1 = 6 / 7 = 85.7%, all 20: 19 / 20, regression 2 / 3; their tests stay TODO with the reason. No grade or expect was changed (P-29). Offline scoring identical on 2 runs. tsc, 103 of 105 tests pass with 2 TODO, 0 fail, next build (scratch clone) pass. P-28 done in the same sitting: the home page lists shipped stores only and says "four Philippine stores" (commit dee3553).
- **A9. Shopify 10-price check (FR-6, SM-3).** `spike/shopify-price-check.ts` compares Cheapr's price for 10 listings per store with the live product page (P-9). A store passes at 9 of 10. Record the result per store in `docs/TRACKER.md`. A store that fails is marked "not shipped" there and does not block Release A. Done when all 5 stores have a recorded pass or fail. The tracker's "One Shopify scraper for the 5 stores" box (C-8) depends on this step only (P-11). **Cross-store check (proposed 2026-12-15 after A8b; Decided 2026-12-15: accepted):** A9 also checks that at least 2 queries produce a group with listings from 2 or more stores, so cross-store grouping is tested for the first time; every A8b fresh hold-out group came from Lazada alone. Counted first offline from the saved fixtures, then on the fresh live runs, reported separately. Pass: at least 2 queries with a cross-store group, and every cross-store group judged correct by reading titles (same brand and model, no variant mixing), grades in a grades file in `spike/`. Under 2: reported "not met" with the closest queries; no queries are added and no grades edited to pass.
  **How the price check is run (user decisions 2026-12-15):**
  - Sample: fresh live searches of the 6 [A9] queries (q01, q03, q04, q05, q07, q19) through the app's own search path (`createSearchAll` with the Shopify connectors, normal throttle and cache). 10 rows per store picked by a seeded random choice; the seed and the rule are written in the script before sampling. No rows picked by hand. A product in more than one query counts once.
  - A store with fewer than 10 distinct priced rows: reported, then up to 3 more queries, listed before running, from different categories and aimed at what that store sells. Still under 10: "too few to judge", not shipped, with the count.
  - Compare: the price Cheapr shows against the price on the rendered live product page, not the JSON endpoint the connector uses. A "from" price with a variant name is compared with that variant's page price and with the lowest variant price.
  - Pass per store: at least 9 of 10 exact matches. A close price is a mismatch. Each mismatch is reported with its cause (stale cache, variant, sale price loaded late, parser bug, out of stock).
  - A sold-out page, a page with no price, or a 404 is "not checkable" and is replaced from the same store's unsampled rows in seed order, listed. A sale price the search data did not have is a mismatch, cause "late promo".
  - A failure from a parser bug may be fixed once per store, with a test, in its own commit; then one fresh seeded sample of 10 for that store is checked once. A second failure: "not shipped". No re-draw otherwise.
  - A store showing a challenge or login page stops at once and is named; its other checks are "not run (blocked)". A product page path disallowed by robots.txt is not loaded; that store is "not checkable under NFR-7". Page loads are one at a time, at least 4 seconds apart, only for sampled rows.
  **Done 2026-12-15: 4 of 5 Shopify stores shipped (10 of 10 each). Beyond the Box not shipped, recheck once on another day (cause unknown, P-23, Later). Cross-store check: met after a fix tuned on q04.** Earlier status, partly done 2026-12-15: Script `spike/shopify-price-check.ts` (commit ec6e265), data `spike/price-check-results.json`, `spike/match-fixtures/a9/`, `spike/cross-store-grades.json` (commit 1bd5efc). robots.txt: all 5 stores allow `/products/<handle>` and `/products/<handle>?variant=<id>` (group `*`; no group names CheaprBot). Live searches of the 6 [A9] queries, no blocks; distinct priced rows per store: Datablitz 59, PCWorx 58, DynaQuest 51, Digital Walker 29, Beyond the Box 29, so no queries were added. Seed 20261215 (store i uses 20261215 + i, in `SHOPIFY_STORES` order). Score = exact matches / checked rows, pass at 9 of 10:
  - Datablitz 10 / 10, shipped. PCWorx 10 / 10, shipped. DynaQuest 10 / 10, shipped. Digital Walker 10 / 10, shipped. No mismatch, no sold-out or 404 page, no replacement used.
  - Beyond the Box: no score, not shipped. Its first sampled product page did not load in the browser within 45 seconds, twice (once waiting for the load event, once for DOMContentLoaded); no HTTP answer and no challenge page were seen, and its robots.txt and search JSON answered normally. Not tried a third time. Cause unknown; see P-23.
  - Three "from" rows were checked against the named variant's rendered page: all matched. PCWorx q07 (TP-Link Deco X50, from 14,780 for "3 Pack / TP-Link") matched its variant; the lowest-variant comparison did not (a sold-out 1 Pack at 3,900), as the connector picks the lowest variant you can buy.
  - The sample was never re-drawn. Runs stopped by a reader problem (Datablitz theme, PCWorx hidden quick-view form and an `<html>` class) were rerun on the same sample after fixing the script's page reader; the run notes in the results file list each run. No parser fix in `lib/` was needed.
  - Cross-store check, **not met.** Offline (saved fixtures): 4 queries with a cross-store group, q01, q03, q04 (A7, tuned on) and h01 (regression); none from a hold-out. Live (fresh A9 runs): 3 queries, q01 (Lazada, Datablitz, PCWorx) correct, q03 (Lazada, Datablitz, PCWorx) correct, q04 (Lazada, Datablitz) wrong: it mixes the RK61 tri-mode and dual-mode versions (see P-24). Two correct cross-store groups exist, but the rule needs every cross-store group correct. Not fixed in A9 (matching is out of scope). The A7 grade had accepted the same kind of q04 card; the A9 grade applies the stricter "no variant mixing" rule.
  - SM-1 stays 7 / 7; all 20: 20 / 20; regression 3 / 3 (offline rescore). tsc, 88 of 88 tests and next build (scratch clone) pass.
  **Closing results (2026-12-15, after the A9 report decisions):**
  - Cross-store check, re-judged offline from the same A9 live rows after A8d, strict grading: 3 queries with a cross-store group, all correct: q01 (Lazada, Datablitz, PCWorx, 16 listings), q03 (Lazada, Datablitz, PCWorx, 6), q04 (Lazada, Datablitz, 8, tri-mode only). **Met after a fix tuned on q04.** The count of 2 or more holds without q04 (q01, q03); "every cross-store group correct" holds only because A8d, tuned on q04 after its result was seen, changed the q04 group. Not independent evidence: a fresh query is proposed for A11 (P-27). Grades in `spike/cross-store-grades.json`, the old q04 grade kept.
  - Throttle (rule: at least 4 s after the previous load finished): the kept rows have no per-load timestamps, only each load's duration, so no gap can be shown from them. Datablitz 10 / 10 came from run 2, which spaced loads 5 s start to start; its kept loads took 3.2 to 6.7 s, so the idle time before each next load was 1.8 s or less. **Datablitz: kept, gap rule not met.** Not rerun in this step. DynaQuest and Digital Walker (run 3) and PCWorx (run 5) ran after the change to 5 s after each load ends, per the run notes; with no timestamps this is not shown, so they are not marked compliant either.
  - PCWorx q07 "from 14,780" (3 Pack) with a sold-out 1 Pack at 3,900: decided behavior, the connector shows the lowest variant that can be bought.
  - FR-6 in the app: the live search queried Beyond the Box and showed its rows. A shipped-stores gate in the search layer (`shippedOnly` in `lib/search.ts`, `SHIPPED_STORE_IDS` in `lib/stores.ts`) now leaves its rows and errors out of live results, and "every store failed" counts shipped stores only. Connectors unchanged; the request to Beyond the Box is still made. Saved fixtures are scored as saved; no saved verdict changed. The home page still lists Beyond the Box among the stores compared (UI unchanged, P-28).
- **A10. Only if A8 ends under 90%: Groq checks unclear pairs (FR-13).** Planned in detail only if needed (P-13). Done when SM-1 reaches 90%, or skipped with the reason written in the tracker. **Status 2026-12-15: trigger met, not started.** After the strict regrade and A8d, SM-1 = 6 / 7 = 85.7%, under the 90% in FR-13. The user decides whether to start A10. **Decided 2026-12-15: rules first.** q06 (sizes) and h02 (a second model number) are handled by general rules in step A8e, offline, with unit tests; Groq is built only if SM-1 is still under 90% afterwards and the user then asks for it. **After A8e (2026-12-15): SM-1 is still 6 / 7 = 85.7%; the FR-13 trigger is still met; Groq not started.** The remaining miss (q06) is a safe grid judged against a grouped expect, so Groq would not change it either (see P-29).
- **A11. Release A walkthrough (FR-1 to FR-5, FR-7, FR-8, FR-10, FR-14 to FR-17, NFR-3, NFR-11).** Playwright at 390 px and 1440 px: a branded search, a broad search, a non-gadget search, the official toggle, Lazada blocked (`CHEAPR_SIMULATE_BLOCK=1`), one Shopify store failing, an 81-character query, the rice cooker variant link, "HHRCFS". Done when every item works and screenshots are saved to `spike/screenshots/release-a/`. **Release A is done.**

### Release B: public link (FR-18 to FR-23)

**Decided 2026-12-16: Neon instead of Supabase.** Release B started early (user decision 2026-12-16) so the Vercel link can show Lazada results for any item. The user chose Neon for the backend. What changes; everything else in Release B stands:
- **Database:** Lakebase Postgres on Neon (free plan), the same 4 tables as section 3. One migration file, `db/migrations/0001_init.sql`.
- **Sign-in:** Neon Auth (managed Better Auth) with Google, users and sessions stored in the same Postgres. Replaces Supabase Auth (P-1, P-15 placement unchanged).
- **No database access from the browser.** Supabase's model was the anon key in the browser plus RLS. With Neon the browser never talks to Postgres: the Vercel site queries it only from server code, and the worker from the PC. So the two layers of FR-20 become: (1) the server route checks the Neon Auth session and the `invites` table (401 / 403); (2) Postgres roles: the site connects as a role `cheapr_site` that can only `select` `search_results`, `worker_status`, `search_jobs` and `insert` into `search_jobs`; it cannot write `search_results` or read `invites` directly (the invite check is a `security definer` function `is_invited(email)`). The worker connects as the owner role. B3 tests these grants instead of RLS policies.
- **Secrets (NFR-10):** the site's `cheapr_site` connection string and Neon Auth settings live in Vercel env as server-only variables (no `NEXT_PUBLIC_`); the owner connection string lives only in the PC's `.env`. Neither is ever in the browser, chat or git.
- **Libraries (P-1 replaced):** `@neondatabase/serverless` for queries, and the Neon Auth client library for sign-in, chosen from the Neon docs in B6. No other new dependency.
- **Invite list (P-14):** filled by SQL in the Neon console instead of the Supabase dashboard.
- **P-12 (Supabase pausing):** replaced by the Neon free-plan rule: compute scales to zero when idle and wakes on the next query, so saved results still load (first query a little slower). Checked against current Neon limits in B1.

- **B1. (YOU) Neon project and Google sign-in setup (FR-20), replaced 2026-12-16 (was Supabase).** Sign in to Neon on the PC (`neon login`), create or link the project, enable Neon Auth with Google, and keep the connection strings in `.env` / `.env.local`, never in chat. Original text, kept for the record: Create a free Supabase project (P-12), create a Google OAuth client, turn on the Google provider, and put the URL and keys in `.env.local` (site) and `.env` (worker). Never paste a key in chat. Done when the dashboard shows the project with Google enabled.
- **B2. Migration: tables, policies, functions (FR-18, FR-20, FR-21, FR-22).** Write and apply `supabase/migrations/0001_init.sql` from section 3. Done when the four tables exist with RLS on.
- **B1-B3 on Neon, done 2026-12-16.** B1: `neon login` by the user; project `cheapr` (super-fire-73464598) created in aws-ap-southeast-1, branch `main`, linked in `.neon`; connection strings in `.env.neon` (git-ignored, never printed; the user's `.env` untouched). Neon Auth and Google are set up in B6, when sign-in is built. B2: `db/migrations/0001_init.sql` (invites in schema `private`, `is_invited(email)` security definer, `search_results`, `search_jobs` with the one-open-job index, `worker_status` row 1, `claim_job()`), applied in one transaction; role `cheapr_site` created with `neon roles create --access read_only`, then `0002_site_role.sql` (insert of query, query_key, created_by on `search_jobs`; execute `is_invited`; nothing on `private` or `claim_job`). B3: `db/tests/site_role_check.sql` run as `cheapr_site`: 9 of 9 ok (reads the three public tables; inserts a queued job; cannot write `search_results` or `worker_status`, change a job's status, insert a job with its own status, read the invite list, or claim a job; `is_invited` false for an unknown email), rolled back; plus an invited test email answers true in any letter case, then removed. Nothing left in the tables.
- **B4-B5 on Neon, done 2026-12-16.** `worker/index.ts` (`npm run worker`, reads `DATABASE_URL` from `.env.neon`), driver `@neondatabase/serverless` (the only new dependency; replaces `@supabase/supabase-js` in P-1). It expires queued jobs older than 5 minutes and fails running ones older than 2 minutes on start (P-7), updates `worker_status` every 15 seconds (P-5), and every 2 seconds claims one job with `claim_job()`, runs `searchAll` with the shipped-stores gate (`shippedOnly`, FR-6), saves one `search_results` row and closes the job `done` or `blocked` (`jobStatus` in `worker/job.ts`, unit test) or `failed` with the reason. Connectors unchanged. Live check: a job queued 10 minutes earlier was expired at start; a job inserted by hand ("promatrix whey protein") was `done` in 16.8 s with a result of 40 Lazada rows, 0 store errors (NFR-2: 30 s); heartbeat 9 s old while running, 47 s old 35 s after the worker stopped. The test job was removed; the real result is kept. The worker ran from the scratch clone, because the project folder's `node_modules` does not have the new package until `npm ci` runs there.
- **B3. Check the database policies (FR-20, FR-21).** A short SQL script, run as the `anon` role and as `authenticated` with a fake invited and a fake non-invited email. Done when: anon insert into `search_jobs` is refused, non-invited insert is refused, invited insert works, anon can read `search_results`, nobody but the service role can write `search_results`.
- **B4. Worker: claim, search, save (FR-22, NFR-4, NFR-5).** `worker/index.ts`, started with `npm run worker`: every 2 seconds calls `claim_job()`, runs `searchAll(query)`, inserts `search_results`, marks the job `done` or `blocked` with `result_id`, one job at a time. Done when a job inserted by hand in SQL is `done` with a result within 30 seconds (NFR-2).
- **B5. Worker: heartbeat and stale jobs (FR-19, FR-22).** Every 15 seconds update `worker_status`. On start, expire queued jobs older than 5 minutes and fail running ones older than 2 minutes (P-7). Done when stopping the worker leaves `last_seen_at` stale and a restart expires an old test job.
- **B6. Google sign-in on the site (FR-20).** Sign-in and sign-out link in the existing header, `/auth/callback` route, session read on the server (P-1, P-15). Done when the user can sign in locally and the server sees the email.
- **B7. Show saved results (FR-18, FR-21, FR-23).** The search page reads the newest `search_results` row for the `query_key` and renders it with `toResult` and the existing components, with its age. Done when a result saved by the worker shows signed out, with the worker stopped, within 2 seconds (NFR-1).
- **B8. Server-side job creation with the invite check (FR-20).** A server route creates the job: no session 401, not invited 403, worker off 503, otherwise insert or reuse the job and return its id. Done when a request without a cookie gets 401 and a request as a non-invited account gets 403, both refused by the server, and an invited request creates one job.
- **B9. Waiting and finished states (FR-22, FR-14, FR-15, NFR-2).** The page checks the job every 2 seconds and shows the new result when it is done; blocked and failed stores show the existing messages; after 30 seconds it shows "taking too long" and keeps the saved result. Done when a new search with the worker on shows Lazada prices on the page.
- **B10. Worker-off, signed-out and not-invited states (FR-19, FR-21, FR-23).** With the worker off: saved result with its age and "new prices need the worker", or "no saved result yet". Signed out: "Sign in to get new prices". Not invited: "Your account is not on the invite list". Done when each state shows on the local site.
- **B11. (YOU) Vercel deploy (FR-20, NFR-10).** Create the Vercel account and project, set the Supabase URL and anon key only. Done when the site loads on its Vercel link and a search of the built JavaScript finds no service key.
- **B12. Dropped 2026-12-15 (P-11).** The site never scrapes, so a check of the Shopify scraper from Vercel's servers has no purpose. The number is not reused.
- **B13. Deployed checks (FR-18 to FR-23, NFR-1, NFR-2, NFR-11).** On the Vercel link: B8's 401 and 403 checks; an anon-key insert straight to Supabase refused; PC off, a saved result loads and says the worker is off; PC on, a new invited search gets Lazada prices within 30 seconds; 390 px and 1440 px screenshots. Done when all pass. **Release B is done.**
- **B14. (YOU) Fill the invite list (FR-20).** Add each friend's email to `invites` in the Supabase dashboard. Done when one invited friend starts a search from the link (SM-5).
- **B15. README and screenshots (portfolio goal, tracker Phase 8).** A `README.md` that says what Cheapr does, its known limits, how to run it and the worker, and screenshots of the deployed site at 390 px and 1440 px. Serves the portfolio goal; no FR. Done when the README is on `main` with its screenshots.

### Coverage check

| FR | Steps | | FR | Steps |
|---|---|---|---|---|
| FR-1 | A11 (check), B2 (length check in the database) | | FR-13 | A10 (only if needed) |
| FR-2 | A11 (check) | | FR-14 | A1, A11, B9 |
| FR-3 | A11 (check) | | FR-15 | A2, A11, B9 |
| FR-4 | A11 (check) | | FR-16 | A11 (check); replaced on the deployed site by B10 |
| FR-5 | A11 (check) | | FR-17 | A2, A3, A11 |
| FR-6 | A9 (and its shipped-stores gate) | | FR-18 | B2, B7, B13 |
| FR-7 | A6, A7, A8, A8b, A8c, A8d, A11 | | FR-19 | B5, B10, B13 |
| FR-8 | A11 (check) | | FR-20 | B1, B2, B3, B6, B8, B11, B13, B14 |
| FR-9 | A6, A7, A8, A8b, A8c, A8d | | FR-21 | B2, B3, B7, B10 |
| FR-10 | A11 (check) | | FR-22 | B2, B4, B5, B9, B13 |
| FR-11 | A4 | | FR-23 | B7, B10, B13 |
| FR-12 | A5 | | | |

Every FR has at least one step. Every step names at least one FR, except B15, which serves the portfolio goal. B12 was dropped (P-11). FR-1 to FR-5, FR-8 and FR-10 are built; their only step is the A11 check. NFR coverage: NFR-1 B7, NFR-2 B4 and B9, NFR-3 A11, NFR-4 B4, NFR-5 B4, NFR-10 B11, NFR-11 A11 and B13. NFR-6, NFR-7, NFR-8 and NFR-9 are rules every step follows. NFR-7 was adopted as written on 2026-12-15; checked the same day: Lazada's `/catalog/` and the Shopify stores' `/search/suggest.json` and `/products/*.js` are not disallowed by their robots.txt.

---

## 5. Decisions (2026-12-15)

The user's decisions on P-1 to P-16. "Accepted as proposed" means the text below it stands as written.


- **P-1. Libraries.** `@supabase/supabase-js` in the worker and the site, `@supabase/ssr` for the sign-in cookie in Next.js. Both are Supabase's own packages; no other new dependency. **Decided: accepted as proposed.**
- **P-2. Listings as one jsonb column** in `search_results`, not a separate listings table. A result is always read whole for one query, and v1 has no cross-search queries (price history is Later). **Decided: accepted as proposed.**
- **P-3. `query_key`** = the query trimmed, inner spaces collapsed, lower case. The same rule the in-memory cache in `lib/connectors/index.ts` uses today. **Decided: accepted as proposed.**
- **P-4. Job statuses `failed` and `expired`** in addition to `queued`, `running`, `done`, `blocked`. **Decided: accepted as proposed.**
- **P-5. Worker on/off.** Heartbeat every 15 seconds; off when the last one is older than 60 seconds. The site creates no job while the worker is off. **Decided: accepted as proposed.**
- **P-6. Timings.** Worker checks for jobs every 2 seconds; the page checks a job every 2 seconds and gives up after 30 seconds (NFR-2). **Decided: accepted as proposed.**
- **P-7. Stale jobs.** On start, the worker expires queued jobs older than 5 minutes and fails running jobs older than 2 minutes (a crash mid-search). **Decided: accepted as proposed.**
- **P-8. One worker process only.** That makes its in-memory rate limit the shared one (NFR-4). Running two workers is out of scope. **Decided: accepted as proposed.**
- **P-9. Shopify price check size.** 10 listings per store, pass at 9 of 10 per store, so each store ships or not on its own. (The PRD says "10-price check" without saying per store or in total.) **Decided: 10 prices per store, a store passes at 9 of 10. A store that fails is "not shipped" and does not delay Release A.**
- **P-10. FR-11 only in the grouped card.** The mixed grid holds different products, so a median there means nothing and nothing in it is called "Cheapest" today. **Decided: accepted as proposed.**
- **P-11. Keep B12 or drop it.** With the worker doing all scraping, the Vercel check gates no FR. It is kept only because the user tied the C-8 tick to it. Drop it if the user unties them. **Decided: B12 is dropped. The site never scrapes, so a Vercel check of the Shopify scraper has no purpose. The C-8 tick for the Shopify scraper depends on step A9 only.**
- **P-12. Supabase free plan.** Not checked against current limits. Free projects may be paused after a period without activity, which would stop saved results loading (FR-23). Check the current rule during B1; if it applies, decide then (for example, open the site once a week, or a paid plan). **Decided: stays open until B1. Not blocking Release A. Kept as a risk.**
- **P-13. Groq, if FR-13 is needed.** Runs on the server only (NFR-10), only for pairs the rules mark unclear, with the answer stored with the result. Details planned in A10. **Decided: accepted as proposed.**
- **P-14. Invite list managed in the Supabase dashboard** (table editor or SQL). No invite screen. **Decided: accepted as proposed.**
- **P-15. Sign-in link placement.** A text link in the existing header; no other layout change. **Decided: accepted as proposed.**
- **P-16. Old results are kept.** No clean-up job in v1; the newest row per `query_key` is the one shown. **Decided: accepted as proposed.**

## 6. Phase mapping

The 8-phase tracker stays. The releases cut across it:
- **Release A:** Phase 3 (scrapers, finish), Phase 4 (match and rank), Phase 6 (website, finish), Phase 7 first item (full test at phone and desktop sizes).
- **Release B:** Phase 5 (database, login and worker), Phase 7 security check and the people on the invite list trying it, Phase 8 (put it online; README and screenshots are step B15).

### Other decisions (2026-12-15)

- **NFR-7 (robots.txt): adopted as written in the PRD.** A connector that conflicts with it is reported, not changed.
- **Phase 7 wording:** "you and people on the invite list" try it.
- **A1 to A5 report (2026-12-15):** the four `docs/PRD.md` line changes (NFR-7 adopted, the C-8 entries) are approved. The A2 and A3 checks that read source files instead of rendering the pages are accepted for now; render-level tests are listed under Later below.
- **A8c report decisions (2026-12-15):** the tracker recovery is accepted; the Recycle Bin copy is kept as a backup. Who deleted the Downloads tracker is not known and no cause is assumed; if it vanishes again, that is reported first, before any other work. The narrowing of the connection rule to two sides (cable and wireless) is accepted. P-22 is accepted as proposed. h05's after-the-result `expect` change is accepted and recorded in A8c; h05 stays out of any "hold-out" score. The A9 cross-store check is decided. The A9 price-check method is recorded under A9.
- **A9 report decisions (2026-12-15):** P-23: Beyond the Box stays not shipped, cause unknown, one recheck under Later. P-24: the strict A9 grade stands; grading rule "a group must contain one product version" from now on. **PCWorx q07 "from 14,780" (3 Pack) while the page also lists a 1 Pack at 3,900 marked unavailable: accepted as decided behavior.** The connector shows the lowest variant that can be bought; a sold-out variant is not a price anyone can pay. Throttle: the kept A9 results are checked for a gap under 4 s after the previous page load finished; a kept score from a run that broke the rule is marked "kept, gap rule not met", not rerun in this step. Beyond the Box in the app: checked whether the live search shows its rows; FR-6 says a store ships only after its check.
- **A6 decisions (2026-12-15):** option (a), keep the mix with 7 brand-and-model queries (step A6 changed above, with the reason). `spike/match-queries.json` is used as it stands on disk. q07 "tp-link deco" stays a mixed-grid trap. Queries that name a brand but no model expect a mixed grid, following FR-9 "when unsure, don't group". No query is swapped unless it cannot run.

## Proposed (found during the build; decided items marked)

- **P-17. Which median and which listings for "too low" (A4, FR-11).** The A4 instructions of 2026-12-15 say "50% of the median official price", and their example flags a "₱499 official listing". The approved FR-11 and step A4 above say a **non-official** listing under 50% of the median of the **other** listings in the group. Built as FR-11 and A4 say, since the PRD is approved and the example's numbers (median ₱1,000: ₱499 flagged, ₱500 not) give the same result either way. Official listings are never flagged. Change it if the median should use official prices only. **Decided 2026-12-15: accepted as built.** A test for a group with no official listing was added (`lib/search.test.ts`) and passes with no rule change.

- **P-18. Sub-model words only right after the model code (A8, FR-9).** "Play" and "Active" name other products in "Buds 6 Play" and "Buds 6 Active", but are features elsewhere ("Active Noise Cancellation", "All-day Play"). They are a separate two-word list (`SUB_MODEL` in `lib/search.ts`), not added to OTHER_PRODUCT, which counts anywhere in a title. Add a word to it only with a test. **Decided 2026-12-15: accepted as proposed.**
- **P-19. Any edition the search does not name splits the group (A8, FR-9).** "Vitality Edition" and "Youth Edition" are other products. The rule also drops "Limited Edition" or "Global Edition" listings of the searched product, which may leave out a real offer: accepted under FR-9 (when unsure, do not group). **Decided 2026-12-15: accepted as proposed.** Any change in behavior beyond the tests is flagged in the A8b report.
- **P-21. Connection type names a separate product (A8b hold-out h05, FR-9).** "8BitDo Ultimate 2C Wired" and "Ultimate 2C Bluetooth" are two products at different prices, and the search named neither, so the grouped card mixed them. No rule reads words like wired, wireless or Bluetooth. Not fixed in A8b: h04 to h06 are not tuned on. **Proposed:** decide whether a later step treats a connection type in titles, when the search names none, as unsure under FR-9, judged on a new hold-out. **Decided 2026-12-15: accepted as step A8c**, general rule only: when titles in one group carry different connection words the search did not name, the conflicting titles are not grouped together; one small closed family list (wired, wireless, bluetooth, usb, 2.4g) with a test, like P-18. h05 becomes a regression query with `expect: mixed-grid`; no new hold-out round.
- **P-20. Hold-out misses after A8 (0 / 3, not tuned on).** h01 `sony wh-ch520 headphones`: one title sells the WH-CH520 and WH-CH530; the two-model rule reads codes as letters then digits, so a code with letters on both sides of a hyphen is not split into a family. h02 `anker 622 power bank`: titles write "Powerbank" as one word, so no title has every searched word and nothing groups (an older rule, not A8). h03 `philips hd9252 air fryer`: no store returned an HD9252 listing, so the mixed grid is the safe page, but the judge counts it a miss. SM-1 is 7 / 7 on a small sample; the hold-out shows the rules do not yet carry to new queries. **Proposed:** a follow-up step before A11 for the h01 and h02 causes, judged on a fresh hold-out set; A10 (Groq) is not triggered, since SM-1 is over 90%. **Decided 2026-12-15: accepted as step A8b** (inserted between A8 and A9, runs before A11), scope the two causes only, as general rules, not word lists. h03 is marked "invalid hold-out: no store listed the product": expect unchanged, not counted, fixture kept, plus a safe-grid test on made-up titles. h01 and h02 join the regression set after A8b.
- **P-22. Two wireless kinds of one name (A8c, FR-9).** The A8c rule reads connection words in two sides only, so a Bluetooth model and a 2.4G model with the same name can still share a group. **Proposed:** leave it until a hold-out shows it. **Decided 2026-12-15: accepted as proposed.**
- **P-23. Beyond the Box product pages did not load (A9, FR-6).** Two browser loads of one product page timed out at 45 seconds with no answer, while its search JSON works. It is marked not shipped with no score. **Proposed:** the user decides whether to (a) try the check once more on another day, same seed and sample, starting from the first unchecked row, or (b) leave it not shipped. Not a block under FR-14 as far as seen, so nothing in the connector changes. **Decided 2026-12-15: (b) leave it not shipped; no retry in this step. Cause recorded as unknown.** One recheck is listed under Later (once, on a different day, same seed 20261215, same sample method, one attempt).
- **P-24. Dual-mode and tri-mode versions in one group (A9 cross-store, FR-9).** The live q04 card groups the RK61 tri-mode (Bluetooth, 2.4G and wired) with the RK61 dual-mode (Bluetooth and wired). The A8c rule gives a title naming both sides no side, so both stay. Close to P-22. **Proposed:** the user decides whether this is variant mixing (the A9 grade) or one keyboard (the A7 grade); if mixing, a later step may treat "2.4G" as its own side, judged on a new hold-out. Not fixed in A9. **Decided 2026-12-15: the stricter A9 grade stands.** A group that mixes tri-mode and dual-mode RK61 listings mixes two versions sold at different prices, so it is variant mixing. The A7 grade of q04 (which accepted wired, dual-mode and tri-mode RK61 titles as one keyboard) was more lenient. **Grading rule from 2026-12-15 on: a group must contain one product version.** Colours (and switch colours) of one model stay variants of one product, as in the A7 and A9 grades. Every grouped card in the A7 set, the regression set and the hold-out set is regraded under this rule, offline, from the saved fixtures (step A8d below).
- **P-25. Sizes of one model in one group (A8d strict regrade, q06, FR-9).** The q06 card holds the HHRCFS 1.4L (975) and 10L (6,098). Under the strict rule a size at a different price is a version; no rule reads sizes. The test "A8: size variants of one model still group" (`lib/connectors.test.ts`) encodes the older reading and was not changed. **Proposed:** the user confirms or overrules the q06 grade; if confirmed, a later step decides whether sizes split a group (and that test changes with the user's approval). **Decided 2026-12-15: confirmed. Different sizes or capacities (1.4L vs 10L) are different products and are split, not grouped. The size test in `lib/connectors.test.ts` changes to match (step A8e).**
- **P-26. A second model number in a title (A8d strict regrade, h02, FR-9).** "622 ... (A1614)" and "622 ... A1611H11" are two versions of the Anker 622; the rules read only the searched code. **Proposed:** leave it as a known regression miss until a later step, judged on a new hold-out. **Decided 2026-12-15: fix it now with a general rule (step A8e), not Groq.**
- **P-27. A fresh cross-store query for the A11 walkthrough.** The cross-store check was met only after a fix tuned on q04. **Proposed:** add `tp-link tapo c200 camera` (a home camera, a category no earlier query used; brand and model code) to A11, chosen before running, not tuned on, judged under the strict rule. Not run. Whether 2 or more stores list it is not known.
- **P-28. Home page store list (FR-6).** The home page lists 6 stores, including Beyond the Box, and says "five Philippine stores", while live results now hide it. UI was out of scope. **Proposed:** the user decides whether the list shows shipped stores only. **Decided 2026-12-15: change it now: the home page lists shipped stores only and its text names the shipped count (step A8e).**
- **P-29. q06 and h02 expect a grouped card that the strict grades rule out (A8e).** Each card held two listings, one each of two versions, and the strict grade marks both, so no grouping of these rows can pass; after A8e both are safe mixed grids, the FR-9 page for "no majority". **Proposed:** the user decides, for each, whether (a) the expect stays `grouped-one-product` and the query stays a miss (SM-1 6 / 7, A10 Groq trigger stays met), or (b) the expect changes to `mixed-grid` as h05 did in A8c, recorded as changed after the result was seen, and SM-1 then reads 7 / 7 with that caveat. Not changed in this step.

## Later

- **Render-level tests for the loading and error pages** (`app/search/loading.tsx`, `app/search/error.tsx`, and the A2 "Could not check any store" state). A2 and A3 are checked today by reading the source files, not by rendering the pages. Not in a release step.
- **Recheck Beyond the Box once (added 2026-12-15, P-23).** On a different day, same seed 20261215, same sample method, one attempt. Cause of the A9 page-load timeouts is unknown. Not in a release step.
