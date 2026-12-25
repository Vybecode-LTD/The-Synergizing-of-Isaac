# Handoff — 2026-12-25 (sixteenth session: the game's lines in the builder, search by them, three list pages)

Earlier handoffs: `docs/archive/HANDOFF-ARCHIVE.md`. What each merged PR added: `docs/archive/STATE-HISTORY.md`.

## State (verified 2026-12-25, 12:15 pm EST)

- **isaac.toys is live from `main` `cdbb578`** (PR #41, merged 12:07 pm EST on the owner's "Merge when green";
  CI 3 of 3 on `16be949`, Codex review with no findings; GitHub's deployment status for `cdbb578` says
  success): AI on, 719 items, 507 synergies, 0 Community waiting (`/api/health`).
- **Proven on the live site:** `/abyss-locusts`, `/book-of-virtues-wisps` and `/birthright` answer 200 with
  718, 166 and 34 rows (404 before the merge); `app.smoke --ai skip --indexable` 13 of 13;
  `SITE=https://isaac.toys npm run e2e` 31 of 31, none skipped; a crawl of the sitemap found 992 pages (989
  before), no duplicate title or description, no orphan, no broken internal link.
- **IndexNow:** the 992 addresses went to Bing at 12:13 pm EST (17:13 UTC) on the owner's OK; Bing answered
  "200: accepted". That is acceptance, not a crawl.
- **PR #42** (`docs/close-game-lines` → `main`): these docs only. The owner said to merge it when green.
- **PR #30** (`test/choices-card-gaps`): another session's draft. Waits for the owner.

## What PR #41 added

The owner chose the "cheap wins bundle" from `dev plans/ideas-2026-12-24.md`, a list under the shelf, full-name
addresses, and one PR. Contract (done): `dev plans/contracts/game-lines-and-lookups.md`; its "Changes after
approval" lists the nine places the build differs from the draft.

1. **The game's own lines in the builder**: in the search box's rows, on each choice card, and in "What each one
   does", a list under the shelf that opens on request. The descriptions chunk loads only when one of them asks.
2. **Search by what the game says**: "flight" or "invulnerable dashing" finds the pickup, on `/items`,
   `/trinkets` and in the builder's box. A name match still ranks above a line match.
3. **Three list pages**: `/abyss-locusts`, `/book-of-virtues-wisps`, `/birthright`, each with a filter, a
   crawler copy, a sitemap entry and a line in `llms.txt`. The labels on item and character pages link to them.
   The server sends each page its rows in the head, so they paint before the chunk arrives.

No new dependency, no Railway setting, no paid call. The game data is untouched: only the pages' words
(`data/content/pages.json`) and the parity snapshot changed. What was proven: `docs/TESTING.md`.

## Next steps

1. See whether Bing crawls: RailQL `http{service=web client_ua=~*bingbot*}`, a day at a time. It must find the
   key-file request of 16 December, 20:57 UTC; if it does not, the query is wrong. Then look for one after
   25 December, 17:13 UTC, and for Bingbot on the three new pages.
2. Measure the SEO work again: the last section of `dev plans/seo-2026-12-16.md`.
3. The next idea. The owner said Chrome and Edge only is acceptable for the run tracker (idea 1); ask whether
   that is next, then write its contract first.
4. Small: the tests that add The Sad Onion + The Inner Eye, Spoon Bender or Cricket's Head should pick unused
   pairs. Once the owner has sent and closed a real report, mark `dev plans/contracts/this-looks-wrong.md` done.

## Waiting on the owner

- A list page reached by a link inside the app shows no rows and no message if the descriptions chunk fails to
  load (no offline worker yet, bad network). Add a "could not load, reload" line? (`docs/TESTING.md`, Known gaps)
- Which idea is next. Cards, runes and pills: their lines are imported (97 and 50) and shown nowhere. Pages?
- From the SEO report: Bing Webmaster Tools, the `issac.toys` redirect, `www`, links from other sites, the GitHub
  repository's website, description and topics, whether a session may read Search Console.
- From the assessment: a wiki-check budget, a Steam key or keyless import, Pillow for share pictures, a Bag of
  Crafting spike.
- Reword the 4 live descriptions that say "the excerpts"? (`grep -n excerpts data/synergies.json`)
- Delete the three branches the failed folds left (`community/fold-2026-12-22-…-1`)?
- PR #30: finish, merge or close it? Should the base switch from Repentance to Repentance+?
- Older: Railway's "Wait for CI", renaming "1UP" and "Number two", check 3's other-network half (paid), GA4.
- Fifteen memory notes of promotion candidates wait for a yes or no (`MEMORY.md`; the newest is `sixteenth-`).

## Warnings

- **The description lines are Repentance+ 1.9.7.15's**, Nicalis's own wording, short and sometimes terse. The
  list pages say so. `details.json` is generated: never edit it.
- `app.indexnow` sends the whole sitemap, never a few addresses. Sending needs the owner's OK each time.
- The head block (`page-details`) is read only where its `data-path` is the address. In a jsdom test under
  `MemoryRouter` the address stays `/`: set it with `history.replaceState`, as `LookupPages.test.tsx` does.
- To hold the descriptions chunk back in a browser test, block the offline worker for that test
  (`serviceWorkers: "block"`), or the worker answers it from its store.
- The stock contrast gate cannot type in a filter or set remembered choices, and its hover pass does not finish
  on `/abyss-locusts` (718 rows) or `/unlocks` (641). How a scratch copy got round it: the `sixteenth-` memory note.
- On 2026-12-25 the gate's browser sometimes stopped mid-load for 60 s while the server answered at once. Not
  explained; the PC was busy. Retry a timed-out load, never a contrast failure.
- Stopping a mutation run mid-mutation leaves the source mutated. A mutation script must find every anchor
  before it writes one.
- `npm run e2e` must never press Send with a reason the form accepts: the same test runs against live.
- On a busy PC Vitest workers time out before a test starts: `--maxWorkers=1 --testTimeout=60000`.
- CI's API job runs `ruff format --check` as well as `ruff check`. This project has no Prettier: do not run it.
- A test must not name an item as having no synergies: a fold can give it one. "Run it now" on `/admin` merges
  into `main` and deploys, and can land mid-session. Railway deploys a merge before CI on `main` finishes.
- Unlock ticks live only in the visitor's browser, under `isaac-toys:unlocks:v1`: never rename the key.
- The wiki answers 403 to scripted requests from this PC, so read it in Chrome. Never list Railway variables.
- Restart the 8001 server after every `npm run build`, and wait for 200 before `npm run e2e`.
