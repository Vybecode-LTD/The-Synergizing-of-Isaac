# Handoff — 2026-12-25 (sixteenth session: game lines and list pages, the SEO re-measure, the next contract)

Earlier handoffs: `docs/archive/HANDOFF-ARCHIVE.md`. What each merged PR added: `docs/archive/STATE-HISTORY.md`.

## State (verified 2026-12-25, 7:05 pm EST)

- **isaac.toys is live from `main` `0dd5b73`** (PR #42, docs; the code is PR #41's, `cdbb578`): AI on, 719
  items, 507 synergies, 0 Community waiting (`/api/health`). GitHub's deployment status for `0dd5b73`: success.
- **PR #43** (`docs/seo-remeasure` → `main`): docs only: the SEO re-measure, the next contract, these docs. The
  owner said to merge it when green.
- **PR #30** (`test/choices-card-gaps`): another session's draft. Waits for the owner.
- **IndexNow:** 992 addresses sent 25 December, 17:13 UTC, on the owner's OK; "200: accepted".
- What PR #41 added, and how it was proven: `docs/archive/STATE-HISTORY.md`, `docs/TESTING.md`.

## What the re-measure found

All of it, with the queries: `dev plans/seo-2026-12-16.md`, "Measured again, 25 December".

1. **Bing crawls.** No Bingbot request from 25 November to 16 December; 164 from 21 to 25 December, all 200,
   for 128 different pages. Nine more in the seven hours after the 25 December send, none yet for the three
   new list pages (PerplexityBot, Exa and Ahrefs read those the same day).
2. **Crawlers mostly stopped asking for copies of the builder:** 451 requests a day for the home address
   before PR #35, 114 after, 47 over the last four days.
3. **No item page is thin:** median 154 words (63 before PR #35), none under 100. Still short: all 15
   transformation pages (median 48 words) and 7 of the 24 pool pages.
4. **Google has not noticed.** It still shows "Broken Watch Synergies… 0 known synergies"; Googlebot last
   read that page on 29 November. Of its 105 requests since the fix, 30 were builder copies and 10 were real
   item, trinket or character pages.
5. **Search Console:** `isaac.toys` is not a property of the Google account in the owner's Chrome.
6. **Decided by the owner: builds stay open to Google.** A Googlebot rule in `robots.txt` was chosen, then
   dropped before it was built, once Google's crawl guide was read (the SEO report has the reason).

## Next steps

1. **Build the cards, runes and pills pages**: `dev plans/contracts/cards-runes-pills-pages.md`, approved
   25 December. 149 pages (97 cards and runes, 50 pills, two lists). **Pictures come first** (the owner's
   answer): look for the game's pocket-item art under a written licence the site can use; if there is none,
   stop and tell the owner before building text-only pages. Then the import (`pocketitems.xml`,
   `stringtable.sta`), the build, the pages on both sides.
2. When the owner has added `isaac.toys` to Search Console: ask to read it again (the 25 December OK was for
   that day), then its crawl stats and page indexing.
3. Bing: has Bingbot read `/abyss-locusts`, `/book-of-virtues-wisps`, `/birthright`? The owner can run
   `site:isaac.toys` on Bing; it shows this browser a challenge, which a session does not solve.
4. Small: the tests that add The Sad Onion + The Inner Eye, Spoon Bender or Cricket's Head should pick unused
   pairs. Once the owner has sent and closed a real report, mark `dev plans/contracts/this-looks-wrong.md` done.

## Waiting on the owner

- **Search Console:** Add property, Domain, `isaac.toys`; the TXT record at Spaceship; Verify; send the sitemap;
  URL Inspection on a few retitled pages. It is the only way to tell Google the titles changed.
- A list page reached by a link inside the app shows no rows and no message if the descriptions chunk fails to
  load (no offline worker yet, bad network). Add a "could not load, reload" line? (`docs/TESTING.md`, Known gaps)
- After the cards pages: the run tracker (Chrome and Edge only, accepted), the save-file reader, or the planner?
- From the SEO report: Bing Webmaster Tools, the `issac.toys` redirect, `www`, links from other sites, the GitHub
  repository's website, description and topics.
- From the assessment: a wiki-check budget, a Steam key or keyless import, Pillow for share pictures, a Bag of
  Crafting spike.
- Reword the 4 live descriptions that say "the excerpts"? (`grep -n excerpts data/synergies.json`)
- Delete the three branches the failed folds left (`community/fold-2026-12-22-…-1`)?
- PR #30: finish, merge or close it? Should the base switch from Repentance to Repentance+?
- Older: Railway's "Wait for CI", renaming "1UP" and "Number two", check 3's other-network half (paid), GA4.
- Fifteen memory notes of promotion candidates wait for a yes or no (`MEMORY.md`; the newest, `sixteenth-`,
  grew by five on 25 December).

## Warnings

- **Check a recommendation against the vendor's own guide before asking the owner to choose.** The Googlebot
  rule was recommended, chosen, and only then found to be against Google's crawl guide.
- Railway's edge log (`http`) keeps the path without its query string: count builds in the app's own log,
  `logs{service=web "GET /?i="}`. Prove a log query on a number the report already holds before trusting it.
- The cards' and pills' names are keys in `pocketitems.xml`; the words are in the mirror's `stringtable.sta`.
  `slugify("???")` gives `blue-baby`: the pill "???" needs its slug by hand (the contract, §2).
- A probe that imports `scripts/gamedata.py` leaves `scripts/__pycache__`: delete it before committing.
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
