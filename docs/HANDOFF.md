# Handoff — 2026-12-29 (eighteenth session: one layout for every page, the strategies, then their advice checked)

Earlier handoffs: `docs/archive/HANDOFF-ARCHIVE.md`. What each merged PR added: `docs/archive/STATE-HISTORY.md`.

## State (2026-12-29)

- **isaac.toys is live from `main` `ab5bba0`** (PR #47, merged 11:23 am EST with the owner's OK): 719 items, 507
  synergies, 1,186 pages, AI on. Smoke test 14 of 14 and live browser test 48 of 48 in one run (`docs/TESTING.md`).
- **PR #45**: the owner set the ideas list aside and asked for the site to be polished: even spacing, defined sections, the
  Abyss locust with a picture. Contract: `dev plans/contracts/layout-polish.md`.
- **PR #46**: the strategies section the owner asked for. 45 pages, and a menu of six links. Contract:
  `dev plans/contracts/strategies.md`; how it is sourced: decision 0011.
- **PR #47** (merged and live): every pickup the strategies name was read on its
  own wiki page. 41 pieces of advice corrected, on 18 characters and 6 paths; the rest stood. What was wrong:
  `docs/TESTING.md`, the PR #47 entry.
- **`docs/strategies-advice-live`**: a local branch, not pushed, one docs commit (PR #47's live results). Start the next branch
  from it, so it goes in with the next pull request.
- **PR #30** (`test/choices-card-gaps`): another session's draft. Waits for the owner.
- **The weekly backup and fold did not run on Monday 28 December**: GitHub never started the job ("your account is locked due to a
  billing issue"). The owner has paid that bill (said 29 December), and every check since then ran. The live Community list was
  empty, so nothing was missed. The next one is Monday 4 January, 4:17 am EST: look that it ran.
- What was run, and what was not: `docs/TESTING.md` (the PR #45 and #46 entries).

## What was decided

- **Ideas are on hold** (the owner, 2026-12-27): polish what exists first. `dev plans/ideas-2026-12-24.md` keeps them.
- The locust, the wisp and the coin are drawn for the site, like the cards and pills (decision 0010's rule on pictures).
- `/admin` was left alone: only the owner sees it.
- Strategies are the site's own advice, from the wiki's facts with page and revision (decision 0011, accepted by merging).

## Next steps

1. IndexNow: the whole sitemap (1,186 pages, the 45 strategy pages with it) was sent on 29 December, 11:45 am EST, with the
   owner's OK, and accepted (200). Accepted is not indexed: look in Railway's log for Bingbot on `/strategies` in a few days.
2. More polish, if the owner names places. Ask which page before guessing.
3. When the owner brings the ideas back: `dev plans/ideas-2026-12-24.md`, and a contract first.
4. Bing: by 27 December, 10:18 am EST, Bingbot had read none of `/abyss-locusts`, `/book-of-virtues-wisps`, `/birthright`,
   `/cards`, `/pills` or a card's or pill's page (77 requests since PR #41's merge). Look again in a few days.
5. Small: the tests that add The Sad Onion + The Inner Eye, Spoon Bender or Cricket's Head should pick unused pairs.
   A deploy deletes the last build's files, so a tab left open across one can miss its data file: reload once by
   itself, or keep the last build's files? Once the owner has sent and closed a real report, mark
   `dev plans/contracts/this-looks-wrong.md` done.

## Waiting on the owner

- **Strategies**: is the advice right for how they play, and do the menu's new rows suit them on a phone?
- Does the new layout look right on their own phone and screen, and which places still need work?
- **Search Console** is set up (under another of the owner's accounts; ask which) and was read on 27 December: 291 pages indexed, 697
  "Discovered - currently not indexed" (`dev plans/seo-2026-12-16.md`). Only the owner can press Request indexing, on a few
  pages that matter; links from other sites are what moves the rest.
- When ideas are back on: the run tracker (Chrome and Edge only, accepted), the save-file reader, or the planner?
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
- Sprite sheets are cached for an hour, so for up to an hour after a new picture goes live a returning visitor may see an
  empty chip where it should be.
- **The picture sheet's order is `cardTypes`' order in `pages.json`, then `pictures` in `web/sprite-config.json`.** A new
  one needs a file in `data/sprites/pocket/`; `validate` says if one is missing (its list is in `validate_pocket`).
- `cards.json` and `pills.json` are generated: change `data/sources/` or `scripts/gamedata.py`, then `build`,
  `validate` and `python -m app.parity`. Never edit `details.json`: its lines are Nicalis's own wording.
- The data chunk is 454.3 kB of the 500 `bundle:check` allows. The next list of things needs its own chunk.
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
