# Handoff — 2026-12-26 (seventeenth session: the cards, runes and pills pages)

Earlier handoffs: `docs/archive/HANDOFF-ARCHIVE.md`. What each merged PR added: `docs/archive/STATE-HISTORY.md`.

## State (verified 2026-12-26, about 1:30 am EST)

- **isaac.toys is live from `main` `fdf56b7`** (PR #44): 719 items, 507 synergies, 1,141 pages, AI on.
- **PR #44** is merged (the owner: "Merge when green") and live: 149 new pages. `/cards` (97 cards, runes and soul stones) and `/pills`
  (50), a page for each, and links to them from the seven items and two trinkets they work with. Smoke and
  crawl are clean on the live site, and all 35 live browser tests passed in one run on 2026-12-27 (`docs/TESTING.md`).
- **IndexNow:** all 1,141 addresses sent once, 2026-12-26 1:29 am EST, with the owner's OK; Bing answered 200,
  accepted. That says it took the list, not that it has crawled or indexed anything.
- **`docs/pocket-pages-live`**: a local branch, not pushed, docs commits only (these live results). Start the next
  branch from it, so it goes in with the next pull request.
- **PR #30** (`test/choices-card-gaps`): another session's draft. Waits for the owner.
- What was run, and what was not: `docs/TESTING.md` (the PR #44 entries).

## What was decided

- **The pictures are our own** (the owner, 2026-12-26: "Draw our own"). No source gives a licence for the game's
  card and pill art: the tracker has none, the mirror's licence does not cover it, and the wiki's file pages say
  Nicalis or McMillen hold it. Eight pictures, one per type, from `dev plans/tools/draw_pocket_art.py`.
- What else changed from the contract while building: its last section, nine points.

## Next steps

1. ~~One clean run of the live browser test~~: done 2026-12-27, 35 of 35 in 51.5 s with
   `SITE=https://isaac.toys npm run e2e -- --fully-parallel --workers=4`.
2. When the owner has added `isaac.toys` to Search Console: ask to read it (crawl stats, page indexing).
3. Bing: not yet, on 2026-12-27 at 10:18 am EST. Of Bingbot's 77 requests since PR #41's merge, none was for
   `/abyss-locusts`, `/book-of-virtues-wisps`, `/birthright`, `/cards`, `/pills` or a card's or pill's page. Look again in a few days.
4. The next idea is the owner's pick: `dev plans/ideas-2026-12-24.md`.
5. Small: the tests that add The Sad Onion + The Inner Eye, Spoon Bender or Cricket's Head should pick unused pairs.
   A deploy deletes the last build's files, so a tab left open across one can miss its data file (one visitor on
   26 December, fine after a reload 2 s later; Bingbot once too): reload once by itself, or keep the last build's files?
   Once the owner has sent and closed a real report, mark `dev plans/contracts/this-looks-wrong.md` done.

## Waiting on the owner

- **Search Console:** Add property, Domain, `isaac.toys`; the TXT record at Spaceship; Verify; send the sitemap;
  URL Inspection on a few retitled pages. It is the only way to tell Google the titles changed.
- After the cards pages: the run tracker (Chrome and Edge only, accepted), the save-file reader, or the planner?
- The three older list pages show no rows and no message if a visitor reaches them inside the app and the
  descriptions fail to load. Add a "could not load, reload" line? (`/cards` and `/pills` keep their names and links.)
- From the SEO report: Bing Webmaster Tools, the `issac.toys` redirect, `www`, links from other sites, the GitHub
  repository's website, description and topics.
- From the assessment: a wiki-check budget, a Steam key or keyless import, Pillow for share pictures, a Bag of
  Crafting spike.
- Reword the 4 live descriptions that say "the excerpts"? (`grep -n excerpts data/synergies.json`)
- Delete the three branches the failed folds left (`community/fold-2026-12-22-…-1`)?
- PR #30: finish, merge or close it? Should the base switch from Repentance to Repentance+?
- Older: Railway's "Wait for CI", renaming "1UP" and "Number two", check 3's other-network half (paid), GA4.
- Memory notes of promotion candidates wait for a yes or no (`MEMORY.md`; the newest is `seventeenth-`).

## Warnings

- `cards.json` and `pills.json` are generated: change `data/sources/` or `scripts/gamedata.py`, then `build`,
  `validate` and `python -m app.parity`.
- **The picture sheet's order is `cardTypes`' order in `pages.json`, the pill last**, in both `build-sprites.mjs` and
  `Sprite.tsx`. A new type needs a word there and a picture in `data/sprites/pocket/`; `validate` says if one is missing.
- The data chunk is 442.8 kB of the 500 `bundle:check` allows. The next list of things needs its own chunk.
- The description lines are Repentance+ 1.9.7.15's, Nicalis's own wording. Never edit `details.json`.
- Check a recommendation against the vendor's own guide before asking the owner to choose.
- Railway's edge log (`http`) keeps the path without its query string: count builds in the app's own log.
- Importing `scripts/gamedata.py` leaves `scripts/__pycache__`: delete it before committing.
- `app.indexnow` sends the whole sitemap, never a few addresses. Sending needs the owner's OK each time.
- The head block (`page-details`) is read only where its `data-path` is the address. In a jsdom test under
  `MemoryRouter` the address stays `/`: set it with `history.replaceState`, as `PocketPages.test.tsx` does.
- To hold the descriptions chunk back in a browser test, block the offline worker (`serviceWorkers: "block"`).
- The stock contrast gate cannot fill a filter, and its hover pass does not finish on the long lists. The
  `seventeenth-` memory note says how to patch a scratch copy. Retry a timed-out load, never a contrast failure.
- **A live browser test that times out is not proof against the site.** Load `github.com` in the same Chrome, and read
  Railway's `http` log: 499s that lasted 1 ms were stuck before they reached it.
- `npm run e2e` must never press Send with a reason the form accepts: the same test runs against live.
- On a busy PC Vitest workers time out before a test starts: `--maxWorkers=1 --testTimeout=60000`.
- CI's API job runs `ruff format --check` as well as `ruff check`. This project has no Prettier: do not run it.
- A test must not name an item as having no synergies: a fold can give it one. "Run it now" on `/admin` merges
  into `main` and deploys, and can land mid-session. Railway deploys a merge before CI on `main` finishes.
- Unlock ticks live only in the visitor's browser, under `isaac-toys:unlocks:v1`: never rename the key.
- The wiki answers 403 to scripted requests from this PC, so read it in Chrome. Never list Railway variables.
- Restart the 8001 server after every `npm run build`, and wait for 200 before `npm run e2e`.
