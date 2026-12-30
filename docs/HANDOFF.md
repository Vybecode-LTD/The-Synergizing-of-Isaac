# Handoff — 2026-12-29 (eighteenth session: one layout, the strategies, then the room, boss and challenge guides)

Earlier handoffs: `docs/archive/HANDOFF-ARCHIVE.md`. What each merged PR added: `docs/archive/STATE-HISTORY.md`.

## Since then: the pictures and the mods (2026-12-30, two cloud sessions)

- **PR #49** (the pictures, decision 0012) is merged (`44f778b`), and **PR #51** (the bosses' round badge) after it (`31691d6`): live
  and checked, smoke 15 of 15 and browser 62 of 62. **PR #52** (hashed sprite sheets, the broken-page message) is live too (`d3d12b6`).
- **PR #50** (the mods, decision 0013) is live (`9a5a310`, 30 December, 12:13 am EST, on the owner's "go for it"): `/mods`, a page per
  mod and the download itself. Live checks: smoke 16 of 16, browser 69 of 69, the zip byte for byte. One open question in §8 of
  `dev plans/contracts/mods.md`.
- Pawn Shop 0.7 can be downloaded: it fixes the Downpour floors 0.6 got wrong, and the owner played it and said "it's good"
  (30 December). Loan Shark 0.1 and Mute Button 0.1.0 are "In testing", with no zip in the repository: neither has
  run in the real game. Once one has, `python scripts/gamedata.py add-mod <zip>` opens its download.
- PR #48 is merged (`b919bd3`), so its lines below are history.
- **SEO check** (30 December, `dev plans/seo-2026-12-16.md`, last section): the pages are clean. `www.isaac.toys` and
  `issac.toys` had just gone live as whole copies of the site; the branch `claude/project-thread-jnjt3v` sends them to
  `isaac.toys` with a 301 and waits for the owner's OK. The 178 guide and mod pages went to IndexNow at 15:33 UTC with
  the owner's OK (200, accepted), which answers step 2 below.
- After that merge: `curl -sI` on `www.isaac.toys`, `issac.toys` and `www.issac.toys` must each say 301, and `isaac.toys` 200.
- The browser test "the skip link still leads to the page's own content" could press Tab before the app had drawn, and failed
  2 runs in 13 here. It waits for the link now: 40 of 40.

## State (2026-12-29)

- **isaac.toys is live from `main` `ab5bba0`** (PR #47): 719 items, 507 synergies, 1,186 pages, AI on. Smoke test 14 of 14 and
  live browser test 48 of 48 in one run (`docs/TESTING.md`).
- **PR #48** (`feat/guides`): the guides the owner chose on 29 December, `/rooms` (25), `/bosses` (101) and `/challenges` (45). It
  takes the site to 1,360 pages. **It waits for the owner's OK to merge.** Contract: `dev plans/contracts/guides.md`; what was
  run, and what was not: `docs/TESTING.md`, the PR #48 entries.
- PRs #45 (one layout), #46 (the strategies) and #47 (their advice corrected) are merged and live.
- **PR #30** (`test/choices-card-gaps`): another session's draft. Waits for the owner.
- **The weekly backup and fold did not run on Monday 28 December**: GitHub never started the job, over a bill the owner has since
  paid. The live Community list was empty, so nothing was missed. The next one is Monday 4 January, 4:17 am EST: look that it ran.

## What was decided

- **New features are pages people only read** (the owner, 2026-12-29): nothing to tick, track, upload or install. That rules out
  the run tracker, the save-file reader and the planner in `dev plans/ideas-2026-12-24.md`.
- The menu has seven links since 30 December: the owner put Mods in it. There is no room for an eighth on a phone. The guides are reached from "More guides" on `/strategies`, the footer and the home page.
- No game art of cards, pills, bosses or rooms: there is no licence for it. Each has a picture the site drew (PR #49), and the
  bosses share a round badge with the owner's words on it (PR #51; decision 0012).
- Strategies and guides are the site's own advice, from the wiki's facts with page and revision (decision 0011).

## Next steps

1. Done: PR #48 is merged and live.
2. Done: every page has been sent to IndexNow once (1,186 on 29 December, the other 178 on the 30th, both accepted). Look in
   Railway's log in a few days for Bingbot on `/strategies`, `/bosses` and `/mods`.
3. More polish, or another page to read, if the owner names one. Other passive ideas were offered on 29 December and not
   chosen; ask before starting one.
4. Bing: by 27 December, 10:18 am EST, Bingbot had read none of `/abyss-locusts`, `/book-of-virtues-wisps`, `/birthright`,
   `/cards`, `/pills` or a card's or pill's page (77 requests since PR #41's merge). Look again in a few days.
5. Small: the tests that add The Sad Onion + The Inner Eye, Spoon Bender or Cricket's Head should pick unused pairs.
   A deploy deletes the last build's files, so a tab left open across one can miss its data file: reload once by
   itself, or keep the last build's files? Once the owner has sent and closed a real report, mark
   `dev plans/contracts/this-looks-wrong.md` done.

## Waiting on the owner

- **PR #48**: merge it? Is the advice right for how they play, and are the three guides easy enough to find without a menu link?
- **Strategies**: is the advice right for how they play, and do the menu's new rows suit them on a phone?
- Does the new layout look right on their own phone and screen, and which places still need work?
- **Search Console** is set up (under another of the owner's accounts; ask which) and was read on 27 December: 291 pages indexed, 697
  "Discovered - currently not indexed" (`dev plans/seo-2026-12-16.md`). Only the owner can press Request indexing, on a few
  pages that matter; links from other sites are what moves the rest.
- The three older list pages show no rows and no message if the descriptions fail to load inside the app. Add a "could not
  load, reload" line?
- From the SEO report: Bing Webmaster Tools, the `issac.toys` redirect, `www`, links from other sites, the GitHub
  repository's website, description and topics.
- From the assessment: a wiki-check budget, a Steam key or keyless import, Pillow for share pictures, a Bag of
  Crafting spike.
- Reword the 4 live descriptions that say "the excerpts"? (`grep -n excerpts data/synergies.json`)
- Delete the three branches the failed folds left (`community/fold-2026-12-22-…-1`)?
- PR #30: finish, merge or close it? Should the base switch from Repentance to Repentance+?
- Older: Railway's "Wait for CI", renaming "1UP" and "Number two", check 3's other-network half (paid), GA4.
- Memory notes of promotion candidates wait for a yes or no (`MEMORY.md`; the newest is `eighteenth-`).

## Warnings

- **Layout lives in shared pieces.** `.page`, `Section`, `Entity` and `FactRow` set the spacing; a page that sets its own
  breaks the browser test "every page divides its parts the same way".
- **Automated Chrome and Edge can lose their network on this PC** while curl works (26 and 27 December). Load `github.com` in the
  same browser before blaming the site; `docs/TESTING.md` (PR #45) has the way round it.
- The sprite sheets have a content hash in their names, so new pictures show at once. The portraits and the boss badge
  keep their names: a redrawn one can look old for one visit.
- **The `own` picture sheet's order is `web/scripts/own-sheet.mjs`'s**, and `OWN_CELLS` in `Sprite.tsx` must match it (a test does).
  A new card, pill, room or challenge needs a drawing in `dev plans/tools/draw_own_art.py`; `validate` says if one is missing.
- `cards.json` and `pills.json` are generated: change `data/sources/` or `scripts/gamedata.py`, then `build`,
  `validate` and `python -m app.parity`. Never edit `details.json`: its lines are Nicalis's own wording.
- **The data chunk is 481.1 kB of the 500 `bundle:check` allows.** The next list, or much more page text, needs a chunk of its own.
- XV - The Devil? (reversed) is the card that kills Mom, and kills you at Satan. XV - The Devil only adds damage.
- The wiki's pages can disagree about a pickup: read the pickup's own in raw source, where the version marks show.
- A character on a path's page has only its notes for that path: ask `characterStrategy()`, never the record itself.
- Two breakpoints shape the header (`shell.css`, 60rem and 42rem): a seventh link needs both looked at again.
- Check a recommendation against the vendor's own guide before asking the owner to choose.
- **Item advice needs the item's own wiki page as well as the character's or boss's, in the raw source** (`action=raw`, read
  in Chrome): the rendered page drops the version marks (`{{dlc|nr}}` is "not Repentance"), and a long one is cut off.
- Railway's edge log (`http`) keeps the path without its query string: count builds in the app's own log.
- Importing `scripts/gamedata.py` leaves `scripts/__pycache__`: delete it before committing.
- `app.indexnow` sends the whole sitemap, never a few addresses. Sending needs the owner's OK each time.
- The head block (`page-details`) is read only where its `data-path` is the address. In a jsdom test under
  `MemoryRouter` the address stays `/`: set it with `history.replaceState`, as `PocketPages.test.tsx` does.
- To hold the descriptions chunk back in a browser test, block the offline worker (`serviceWorkers: "block"`).
- The stock contrast gate cannot fill a filter, and its hover pass does not finish on the long lists. The
  `seventeenth-` memory note says how to patch a scratch copy. Retry a timed-out load, never a contrast failure.
- `npm run e2e` must never press Send with a reason the form accepts: the same test runs against live.
- On a busy PC Vitest workers time out before a test starts: `--maxWorkers=3 --testTimeout=60000`, in two shards.
- CI's API job runs `ruff format --check` as well as `ruff check`. This project has no Prettier: do not run it.
- A test must not name an item as having no synergies: a fold can give it one. "Run it now" on `/admin` merges
  into `main` and deploys, and can land mid-session. Railway deploys a merge before CI on `main` finishes.
- Unlock ticks live only in the visitor's browser, under `isaac-toys:unlocks:v1`: never rename the key.
- The wiki answers 403 to scripted requests from this PC, so read it in Chrome. Never list Railway variables.
- Restart the 8001 server after every `npm run build`, and wait for 200 before `npm run e2e`.
