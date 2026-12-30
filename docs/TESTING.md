# Testing

Last run: 2026-12-30, in a Linux cloud container, branch `claude/project-thread-jnjt3v` (one name for the site). Each row
below says when it last ran; what that run gave is in the next section.

## One name for the site (2026-12-30)

`www.isaac.toys`, `issac.toys` and `www.issac.toys` answer with a 301. In a cloud container: `api/` 974 of 974 in four parts, 51
of them new in `test_seo.py` (three names, two spellings of a host, nine addresses, GET and HEAD; every other host as before; no
loop); with the middleware taken out, the 46 that need it fail. ruff and mypy clean. On the built site with the `Host` header
set: three addresses on each name, 301 with path and query kept; Railway's health-check host 200; smoke 17 of 17
(`--ai off --indexable`). The web app is untouched, so its suites were left to CI. The real names can only be checked after the deploy.

## PR #50, the mods (2026-12-30)

| What | Result |
|---|---|
| `api/`: `pytest` | 65 new in `test_mods.py`, and 7 more breaks in `test_smoke.py`. One whole run before those: 839 passed, 8 failed, all on old counts (sitemap 1,360, 16 smoke checks) or on a copy without sprites. After the fixes the six affected files passed, 236 of 236; CI runs the rest |
| `web/`: Vitest, in two halves | 444 and 444 passed, `mods.test.ts` and `ModPages.test.tsx` new; whole-suite coverage is CI's |
| `web/`: `npm run e2e`, Playwright's Chromium | 68 of 69 in one run, then the one race fixed and 40 of 40 on it (the skip link, `docs/HANDOFF.md`). Seven new: a real click saves `pawn-shop-0.6.zip`, the right size; a mod in testing has nothing to download; words before the chunk; a 404; three pages at phone width |
| `app.smoke --ai off` on the built site | 17 of 17, the new "mods" check among them |
| `bundle:check`, `design:audit`, `check_roles.py` twice, `lint`, `typecheck`, ruff, mypy, `parity --check`, `validate` | clean; `mods` in a chunk of its own, 3.7 kB; the data chunk 480.1 kB |
| Looked at | `/mods`, `/mods/pawn-shop`, `/mods/loan-shark`, light and dark, 1440 and 390: no console error, no sideways scroll |
| Again with PR #49 merged in | The API suite 922 of 922 in three parts, the web suite 733 of 733 in two, the browser test 69 of 69 in one run, smoke 17 of 17; the data chunk 481.1 kB |
| Again with PR #51 merged in | The API suite 922 of 922, the web suite 734 of 734 in two halves, the browser test 69 of 69 in one run, smoke 17 of 17, the static checks above clean, `check_roles.py` 100 of 100 and 96 of 96; the data chunk 479.7 kB |
| Again with PR #52 merged in | The API suite 923 of 923, the web suite 746 of 746 in two halves, the browser test 69 of 69 in one run, smoke 17 of 17, the static checks above clean; the data chunk 479.7 kB |
| With Pawn Shop 0.7 in place of 0.6 | The API suite 923 of 923, the web tests that read the mods 454 of 454, the seven mods tests in the browser, smoke 17 of 17; the download is the 0.7 zip byte for byte. The tests read the version, size and date from the list now, so the next release needs no edit to them |
| Mods in the main menu (2026-12-30, after PR #50) | The web suite 747 of 747 in two halves, the browser test 70 of 70 in one run (seven links on a phone at 320, 360 and 390, four over three; one row with nothing cut off at 720, 768, 1023, 1024 and 1280), lint, types, design audit, roles, bundle check and `validate` clean; looked at in light and dark at 320, 390, 768, 1024 and 1440. The API is untouched, so its suite was left to CI |
| Not run | The rendered-contrast gate (its tool isn't in the container): the pages use only existing roles and parts, whose pairs `check_roles.py` passes. The Docker image: CI's job. A real install from the site on the owner's PC |

## Before it

2026-12-30, in a cloud container, the bosses' badge (decision 0012): web 712 tests, all 877 of the API's, browser 62 of 62,
smoke 15 of 15, every boss's page measured at 390, 360 and 320 (no sideways scroll, no name cut in two). The rendered-contrast gate did
not run. Live, PR #49 (`44f778b`): browser 62 of 62, smoke 15 of 15. Before it, the pictures branch (PR #49): web 711 tests, API suite at 99% of `app/`, browser
62 of 62, smoke 15 of 15, data chunk 478.3 kB of 500. The rendered-contrast gate did not run there. Before it: 2026-12-29, on the owner's Windows machine, branch `feat/guides` (PR #48). Each row
below says when it last ran.

## Frameworks

| Area | Tools | Config |
|---|---|---|
| Web | Vitest 5, React Testing Library 16, user-event 14, jsdom 31, `@vitest/coverage-v8` | `web/vite.config.ts`, `web/src/test/setup.ts` |
| Browser end-to-end | Playwright 1.65 (`@playwright/test`, pinned): the installed Chrome here, Playwright's Chromium in CI | `web/playwright.config.ts`, `web/e2e/` |
| Web static checks | TypeScript 6 strict (`noUncheckedIndexedAccess`), ESLint 10 + typescript-eslint, zero warnings | `web/tsconfig.json`, `web/eslint.config.js` |
| API | pytest 9, pytest-asyncio, pytest-cov, FastAPI `TestClient` | `api/pyproject.toml`, `api/tests/conftest.py` |
| API static checks | ruff (lint and format), mypy strict | `api/pyproject.toml` |
| Data | `scripts/gamedata.py validate`, run by `api/tests/test_core.py` | |
| Design system | `scripts/design/audit_design.py --strict`, `check_roles.py` (built-in pairs, then `toy-box-pairs.json`) | from the `web-design-studio` skill |
| Rendered contrast | `rendered_contrast.mjs` from the `verify-real-pass` skill (axe-core, real Chrome) | run by hand, see below |

## Commands and last results

| Command | Where | Result |
|---|---|---|
| `npm run test:coverage` | `web/` | PR #48 (2026-12-29): the pages, components, scripts and app tests (283) and the guides, strategies and parity ones (200) passed here, `guides.test.ts` and `GuidePages.test.tsx` new; the whole suite and coverage run in CI. 665 passed in 39 files, 99.37% of lines (2026-12-28, PR #46: 39 more, `strategies.test.ts` and `StrategyPages.test.tsx` among them). `npm run test` 626 passed in 37 files (2026-12-27, PR #45, in two halves: 33 more, `note-picture.test.ts`, `Section.test.tsx` and `Browse.test.tsx` among them; coverage not measured here, CI does). 593 passed in 34 files (2026-12-26, PR #44: 48 more, `PocketPages.test.tsx` and the parity cases for cards and pills among them; coverage not measured here, CI does); 545 passed in 33 files (2026-12-25, PR #41: 56 more; `BuildWords.tsx`, `LookupPages.tsx` and `useDetails.ts` are at 100% of lines from their own tests, and CI's whole-suite run on `16be949` measured 99.3% of lines, 1,719 of 1,731); 489 passed in 31 files, 99.27% of lines (2026-12-24, PR #39); 265 passed, 99.04% of lines (2026-11-29, PR #21); `npm run test` 439 passed (2026-12-16, PR #35, which then added one more; 418 at PR #33). Fails under 85% lines |
| `npm run bundle:check` | `web/`, after `npm run build` | passes (2026-12-29, PR #48): `guides` in a chunk of its own, 186.6 kB, on demand; **the data chunk 477.3 kB of 500** (`guide-index.json` and the new page words joined it), the entry 131.7 kB. Passes (2026-12-28, PR #46): `strategies` in a chunk of its own, 106.7 kB, on demand; the data chunk 454.3 kB of 500 (`paths.json` and the `marks` joined it), the entry 125.3 kB. Passes (2026-12-27, PR #45): the data chunk 442.8 kB, the entry 116.5 kB. Passes (2026-12-26, PR #44): the data chunk is 442.8 kB of the 500 it may be (`cards.json` and `pills.json` joined it), `details` 231.3 kB (48.6 kB gzipped), the entry 116.4 kB. Passes (2026-12-25, PR #41): the entry is 110.3 kB (30.4 kB gzipped; 105.1 kB before), `details` is still 204.5 kB (44.3 kB gzipped) and still loads on demand, the data chunk is 425.1 kB. Passes (2026-12-24, PR #39): `details.json` in a chunk of its own, 204.5 kB (44.3 kB gzipped), loaded on demand and held out of the data chunk, which is 423.6 kB with the 396 conditions; entry 105.1 kB; the check fails a build with `details.json` in the data chunk, sharing a chunk with code, or preloaded. Before: all nine data modules (`achievements.json` since PR #31) in the data chunk: entry 102.5 kB, `vendor` 256.7 kB, `data` 396.3 kB (2026-12-16, PR #35), the inbox's own `AdminPage` chunk 26.6 kB, runtime 0.6 kB (2026-12-12, PR #33); the single 630.8 kB bundle before the split fails it |
| `npm run e2e` | `web/`, built site running on 8001 (`SITE=<url>` for another) | 62 of 62 on 8001 in one run, none skipped (2026-12-29, PR #48: fourteen more. The guides' words are painted before their chunk; a list never asks for it; from a boss to the next; a challenge to its unlock; the skip link; the health number in the middle of its skull; a real 404). 48 of 48 on 8001 in one run, none skipped (2026-12-28, PR #46: nine more. The three strategy pages paint their words before the chunk arrives; a path reached inside the app; real 404s; six links in the menu, which alone stays while a phone scrolls). 35 of 35 on 8001 in one run, none skipped, then the four new ones on the same build: 4 of 4, and 0 of 4 on the old layout still live (2026-12-27, PR #45). New: nine pages divide their parts with the same 2px rule and the same space above it as below, at both widths; the locust and the wisp each have a picture of their own with something drawn in it; the phone's menu shows all five pages at 360 and 390. 35 of 35 on 8001, none skipped (2026-12-26, PR #44: four new. `/cards` has every card's lines before the chunk arrives and nothing moves after; a card reached inside the app shows its lines and picture; `/pills` and real 404s; four pages fit a phone). 31 of 31 on 8001, none skipped (2026-12-25, PR #41: seven new. Each list page paints its rows before the descriptions chunk arrives; an untouched builder never asks for the chunk and the box asks at first focus; search finds a pickup by the game's lines on `/items` and in the builder's box; the list under the shelf opens and closes; nothing above the choices moves when the chunk lands; the locust list and the list under the shelf fit a phone). 24 of 24 on 8001, none skipped (2026-12-24, PR #39: an item's page says what the game says, a trinket's what gold changes, a character's what Birthright does; offline, the stored details chunk draws the section on Brimstone). 23 of 23 on 8001 (2026-12-16, PR #35; 2026-12-12, PR #33: the report dialog asks for a reason, then for words on "Something else", closes with Escape back to its button, and fits a phone; it never sends); 21 of 21 on 8001 (2026-12-11, PR #31: a tick on `/unlocks` shows on The D6's page and clears its Locked mark in the builder; `/unlocks` at phone width); 19 of 19 against live isaac.toys after PR #28 merged (2026-12-11, the offline check included); 19 of 19 browser checks, none skipped, on 8001 and again on a production-mode copy with Google's tag (8002) (2026-12-11, PR #28: installs, then opens a build, an item and a pool with the network cut); 18 of 18 on 8001 (PR #27: two choices compared and one taken; four choice cards at phone width); 16 of 16 on 2026-12-10 (PR #25); 15 of 15 before it on the local demo with an admin (8011) |
| `npm run lint`, `npm run typecheck` | `web/` | clean |
| `npm run design:audit` | `web/` | clean, Laws 1 to 6 hold across 129 files (2026-12-28, PR #46; 119 at PR #45; 113 at PR #44; 110 at PR #41; 106 at PR #39) |
| `python scripts/design/check_roles.py web/src/styles/tokens.css` | repo root | 100 of 100 role pairs pass |
| same, `--pairs scripts/design/toy-box-pairs.json` | repo root | 96 of 96 pass (stickers, feature, spotlight and its light and deep sections, band, ink, tints, outlines; light and dark) |
| `node rendered_contrast.mjs PAGE` (the `verify-real-pass` skill), on the built site | `/items?q=angel+room` with `--click-each ".search-hints button"`, `/items/brimstone`, `/trinkets?q=angel+room` | 24, 4 and 4 states (1440 and 390, light and dark), 0 elements failing, 2026-11-29. PR #25: `/pools`, `/pools/devil-room`, `/transformations`, `/transformations/necromancer`, `/transformations/guppy`, `/items/seraphim`, `/characters/isaac`, 4 states each, 0 failing, 2026-12-10. The picker's "See all" row, which the gate cannot type into, measured in the page: 13.7:1 at worst, a grey-on-grey control 1.22:1. PR #27: the builder with four choices seeded (`/?i=118.145.212`: best fit, a finished transformation, a trinket, no synergy), 4 states with `--hover-every-state`, 0 failing, 2026-12-11. The gate has no way to set page state, so a temporary copy added `--init-script` (Playwright's `addInitScript`) to fill the tab's stored choices; a screenshot run with the same script counted the four cards and the best fit, the positive control. PR #31: `/unlocks` with `--click-each ".segmented__option, .unlocks__actions button"` (24 states) and again with `--click-each "#achievement-1 input"` (8 states, a ticked row and "Worth unlocking next"); `/items/the-d6` and `/characters/magdalene` with `--click-each ".unlock-box"`, 8 states each (twice the 4 of no click, so the box was found and ticked); 0 failing in all, self-test ok, 2026-12-11. PR #33: the card and the dialog (open, no reason, needs words, typed, sent) on `/?i=118.38`, 28 states; a Community card on `/items/the-sad-onion`, 4; the Reports tab on a signed-in demo (new, asking to delete, fixed, all, the Live card it opens), 24; 0 failing, self-test ok, 2026-12-12. A scratch copy added `--steps`, where each step must show a named element before it is measured, and kept the hover pass to the new controls |
| `npm run build` | `web/` | builds with no chunk-size warning; the fonts ship as six woff2 files (Latin, Latin-ext, Vietnamese) |
| `.venv\Scripts\python -m pytest --cov` | `api/` | 847 tests at PR #48 (2026-12-29: 63 of them in the new `test_guides.py`). One full run here gave 776 passed and 5 failed, all five on old expectations (counts, and descriptions cut off); after the fixes the 317 affected ones passed, and CI runs the rest. 745 tests at PR #46, 99% of `app/` (2026-12-28: 90 of them in the new `test_strategies.py`). 652 tests at PR #45 (2026-12-27: `validate` says when the locust, wisp or coin is missing; the coin's row was seen red before the change). Only `test_pocket_items.py` and `test_core.py` ran here; CI runs the rest. 649 tests at PR #44 (2026-12-26; 43 in the new `test_pocket_items.py` and `test_pocket_pages.py`). The one full run here, in four parts, had 5 failures: older tests that counted the sitemap, refused a name ending "...", or listed the copy's missing sprites. Fixed, and CI then ran the whole suite on `c841205`: 649 passed, 99% of `app/`. 605 passed, 99% of `app/` (2026-12-25, PR #41: 28 more, 25 of them in the new `tests/test_lookup_pages.py`); 577 passed, 99% of `app/` (2026-12-24, PR #39: `tests/test_details.py` is new, 31 tests); 546 tests at PR #36 (one more: `app.indexnow` repeats the reason for a refusal); 545 at PR #35 (2026-12-16; CI runs them all, and the files the change touches passed here); 512 passed, 99% of `app/`, all of `reports.py` and `store.py` (2026-12-12, PR #33) |
| `.venv\Scripts\python -m app.smoke http://127.0.0.1:8001 --ai off` | `api/`, built site running | `--ai skip` 15 of 15 on the PR #48 build (2026-12-29: a new check opens a room, a boss and a challenge); 15 of 15 checks pass (2026-12-28, PR #46: a new one opens the three kinds of strategy page); 14 of 14 (2026-12-12, PR #33; 13 before it); `--ai skip` 13 of 13 on the PR #39 build (2026-12-24); `--ai off` 14 of 14 on the PR #41 build (2026-12-25); `--ai skip` 13 of 13 on the PR #44 build (2026-12-26), whose "sprite sheets" check now reads `pocket.webp` too; live, `--ai skip --indexable`, 13 of 13 on PR #45 (2026-12-27) |
| `bash .github/scripts/community-backup.sh <site> <remote>` | a throwaway clone and bare remote | first run commits `community.json` to `backup/community`; a site that is down fails with curl's exit code |
| CI job `docker`: builds the `Dockerfile`, runs it with `PORT` and a volume at `/data`, then `app.smoke --ai off`, then `npm run e2e` against it | GitHub Actions | PR #44 (`c841205`): smoke 14 of 14, browser test 35 of 35, none skipped (log read). PR #41 (`16be949`): smoke 14 of 14, browser test 31 of 31, none skipped (log read). smoke 13 of 13 on PR #5 (log read: health answered with 719 items); on PR #9's head, smoke 13 of 13 and browser 13 passed, none skipped |
| `SITE=https://isaac.toys npm run e2e` | `web/`, the live site | **48 of 48 in one run, none skipped, on 2026-12-29** (10:27 am EST, 1.7 min, PR #46's `2b5fed8`; the smoke test ran beside it, `--ai skip --indexable`, 14 of 14). Before it: **39 of 39 in one run, none skipped, on 2026-12-27** (12:30 pm EST, 49.5 s, PR #45's `bf541cf`), with `-- --fully-parallel --workers=4`. Before it: **35 of 35 in one run, none skipped, no retries, on 2026-12-27** (10:17 am EST, 51.5 s, PR #44's `fdf56b7`), with `-- --fully-parallel --workers=4`: the tests share nothing, so they can run side by side. The day before no run finished: 24 of 35, then 26 of 35, then 3 of 5 rerun, 2 of 2 rerun, and a last full run stopped at its second failure (9 passed, 24 not run). Across the runs all 35 have passed live at least once, but never in one run. Every failure was a request stuck on the way out of this PC (Known gaps). The rest passed: `app.smoke --ai skip --indexable` 13 of 13; `seo_crawl.py` 1,141 pages at 200, no duplicate title or description, no orphan or broken link; five near-miss addresses 404. 31 of 31, none skipped, on 2026-12-25 after PR #41 deployed (`cdbb578`). With it: `app.smoke --ai skip --indexable` 13 of 13; the three list pages answer 200 with 718, 166 and 34 rows in the head block (`/abyss-locusts` was 404 before the merge) and four near-miss addresses 404; `seo_crawl.py` over the sitemap found 992 pages (989 before), no duplicate title or description, one h1 each, no orphan and no broken internal link. 13 of 13 on 2026-11-26 after PR #9 deployed (`703fd94`), and again after PR #10 (`7a494aa`, the brandmark checks included). 16 of 16 on 2026-11-29 after PR #19 deployed (`cc9a553`), with PR #20's count (449 curated + 9 Community = 458); before PR #20 the count check failed there (expected 449). 16 of 16 on 2026-12-11 after PRs #24 and #25 deployed (`51551ac`, the `/pools/devil-room` step included). 18 of 18 on 2026-12-11 after PR #27 deployed (`b004563`). 23 of 23 on 2026-12-12 after PR #33 deployed (`5003fac`), with `app.smoke --ai skip --indexable` 13 of 13; 23 of 23 on 2026-12-16 after PR #35 deployed (`5239f7b`), smoke 13 of 13, and `dev plans/tools/seo_crawl.py` 989 of 989 at 200; 24 of 24, none skipped, on 2026-12-25 after PR #39 deployed (`ea0eb37`), `app.smoke --ai skip --indexable` 13 of 13, and `/items/the-inner-eye` holds "What the game says" (0 matches before the merge, the control for "the new build is answering") |
| `app.smoke https://web-production-6d147b3c.up.railway.app --ai off --indexable --site-url https://isaac.toys` | `api/`, the live site | 13 of 13, 2026-11-25, before the key was set |
| `.venv\Scripts\python -m ruff check .`, `-m ruff format --check .`, `-m mypy` | `api/` | clean |
| `.venv\Scripts\python -m app.parity --check` | `api/` | snapshot is current |
| `python scripts/gamedata.py validate` | repo root | 0 problems |

## What the suites prove

- **The mods** (`api/tests/test_mods.py`, `test_smoke.py`, `web/src/engine/mods.test.ts`, `ModPages.test.tsx`, parity, `e2e/site.e2e.ts`;
  `dev plans/contracts/mods.md`): `validate` names twenty faults; a zip that is broken, holds a program, climbs out of its folder,
  or isn't one mod folder is refused, and `add-mod` then writes nothing; the page gives Pawn Shop's own prices and chance, read
  from the zip; both sides say everything written; the download arrives byte for byte under its version and no other address
  gives a file; a mod in testing links none and has no zip; the Steam button appears with a Workshop number, with its warning
  only where there is a zip too; with the words lost, the download still works.
- **Engine** (`web/src/engine/*.test.ts`): matching needs every piece; character synergies only for that
  character; starting items count; suggestions are exactly one pickup away; links round-trip and ignore junk.
- **Search** (`web/src/engine/search.test.ts`, `web/src/app.test.tsx`; `dev plans/contracts/search-keywords.md`):
  a room, quality or type in a search filters ("angel room", "devil deals", "q4", "actives"), longest phrase
  first, the same kind OR'd and kinds AND'd; other words match names, then effects below them; no phrase is
  part of any item or trinket name, even half typed, and every pool in `data/items.json` has one; the Items
  page, an address (`?q=`), the hints, the pool links on item pages, the Trinkets page's note and the
  picker's "See all" row. 16 of 16 mutations killed (2026-11-29): each rule broken in turn, restored byte for byte.
- **The game's own facts** (`api/tests/test_item_facts.py`, `test_pages.py`, `web/src/engine/summary.test.ts`,
  parity; `dev plans/contracts/item-facts.md`): `items.xml` read for each kind of charge (0 left out), devil
  prices, pickups (0 left out), familiars and unlocks, from UTF-8 or UTF-16; `import-sources` keeps them;
  only Devil Room items get a devil price, 1 when the file gives none; "dmg" becomes "damage" as a whole word
  only; the four actives the wiki marks variable say so; `validate` names twenty bad shapes, explicit nulls
  and a price of `true` or `1.0` among them; both sides write the same lines (eleven parity cases, every
  kind of line and two with none), singular and plural; the item page, a familiar's tag, a trinket's unlock and the
  server's copy show them. 18 of 18 mutations killed (2026-11-29), across the script, both sides and the pages.
- **What Repentance+ changes** (`api/tests/test_repentance_plus.py`, `test_item_facts.py`, `test_pages.py`,
  `summary.test.ts`, parity; `dev plans/contracts/repentance-plus-facts.md`): each XML reader (tags only where
  there are some, pools in the file's order, starting items and pocket actives); `import-game-files` writes
  both games and never reads Repentance+'s `players.xml`; only differences are kept (quality, charge, devil
  price by the Devil Room rule, pools added and removed, Greed Mode left out); D infinity varies in both;
  Mega Bean's contradicted charge is left out; `build` stops on a change the pages cannot show (pickups,
  unlock, a dropped charge); `validate` names fourteen bad `plus` shapes and an unnamed pool; the line's order,
  capitals and words on both sides (seven parity cases using every part); the shipped data carries what the
  wiki confirms. `import-sources` no longer drops `plus` (red on the old code: `KeyError: 'plus'`). Positive
  control: the import on the 1.7.9b files reproduces the stored `quality`, `pools`, `players` and
  `itemFacts` exactly. 7 of 7 mutations killed (2026-12-10), each by its named test; the first run left one
  alive (the server's lower-case charge word), closed by adding Kidney Bean to parity.
- **Item-pool and transformation pages** (`api/tests/test_browse_pages.py`, `test_pages.py`,
  `web/src/engine/browse.test.ts`, `app.test.tsx`, parity, `e2e/site.e2e.ts`;
  `dev plans/contracts/pool-and-transformation-pages.md`): a pool's address from its name (apostrophes
  dropped, both kinds); every pool in the data has a page; a pool lists best quality first, then by name in
  code-point order on both sides; what Repentance+ adds to and takes out of a pool comes from each item's
  `plus` (Dry Baby joins the Devil Room, Brother Bobby and Sister Maggy leave it); a transformation lists
  items, then trinkets, Repentance's before Repentance+'s, marked; Necromancer's page says Repentance+ only;
  the wiki link names its revision; a list shorter than what it needs (Stompy: 2 items, pills make up the rest) never reads "any 3 of these 2" (Codex on PR #25, red first on both sides); every new page has one `h1`, a canonical, JSON-LD, breadcrumbs and a
  real 404 for a wrong slug (`/pools/devil`, `/transformations/Guppy`); the sitemap and `llms.txt` list them;
  "Found in" and "Counts toward" link the new pages on both sides; `/favicon.ico` redirects to the SVG (red
  first: 404); Isaac's page words. Parity carries every pool's lists and every transformation's members,
  plus six new pages. 12 of 12 mutations killed (2026-12-10), each by its named test.
- **Which should I take?** (`web/src/engine/choices.test.ts`, `hooks/storage.test.ts`, `app.test.tsx`,
  `e2e/site.e2e.ts`; `dev plans/contracts/which-should-i-take.md`): a choice gains only synergies the build
  lacks, best first; a character's own synergy counts for that character, and what the character starts
  with counts toward synergies and transformations; a trinket choice; finishing a transformation (and not
  one already finished), and a Repentance+ only count; the choice's own stats; Best fit by rating, then
  count, then a finished transformation, with none for one choice or a tie (a later, better choice breaks
  an earlier tie); "on its own" for a pickup's solo synergy, "for this character" for a character's (red
  first: it said "for this character" for both); stored choices are checked like the address bar's build;
  sessionStorage, not localStorage. In the builder: the panel's search leaves out the build and the
  choices, takes four at most, keeps the choices across an item page and a reload, drops one that joins
  the build, and Take it and Clear all clear them; it shows on an empty builder and keeps its choices when
  the last pickup goes (Codex on PR #27, red first: the panel was missing there). Mutations: 17 of 17 in the engine (the first run left a
  check that could never change the result, removed, and the starting-items case, tested) and 8 of 8 in the
  wiring (the first left Take it keeping the others alive, fixed by taking with two choices on screen).
- **Offline app** (`web/scripts/offline.test.ts`, `sw.test.ts`, `src/offline/register.test.ts`,
  `api/tests/test_pages.py`, `e2e/site.e2e.ts`; `dev plans/contracts/offline-app.md`): the worker stores
  every built file but the page, the worker, the share card, Google's tag and the inbox's chunk; its version
  changes with one byte of a stored file and not with a left-out one; the manifest takes its name from
  `site.ts` and its colour from `index.html`. The worker itself, run in a fake service-worker world: install
  stores `/` and the list past the HTTP cache, activate drops only an older isaac.toys cache, a page comes
  from the network and, offline, from the stored `/`; an online visit refreshes the stored `/` (a builder
  visit with no second request; a 404 or a failed refresh keeps the old one), so offline Community
  synergies are as fresh as the last visit (Codex on PR #28, red first); a file comes from the store with
  no network, a failed or non-plain answer is never kept, every write finishes inside `waitUntil` (the
  fake's writes take time, so a write left outside it fails), and `/api/`, `/admin`, other sites and
  anything but GET are left to the browser (`/administrator` is not). A change to the worker's code
  changes its version. It registers only in production, after `load`. The server sends the manifest
  as `application/manifest+json` and both files `no-cache`. In real Chrome: the manifest and its three
  icons load, the worker takes over and stores `/`, the data chunk and the sprites; online, Brimstone's
  page still comes from the server and the stored `/` is then replaced (its `date` header changes); with
  the network cut, the builder (`/?i=118.38`, "1 synergy"), Brimstone and the Devil Room pool open and the sprite
  sheet comes from the store. With service workers blocked the same test fails. Mutations: 24 of 24
  killed on the first run; after the fix, 34 of 34 (three survived the first try, all gaps in the fake
  world: instant cache writes and no non-plain answer, both fixed). Live after the merge: `/sw.js` and
  the manifest answer `no-cache` (both answered 404 before it), and this check passes against isaac.toys.
- **A page that breaks** (`web/src/components/ErrorBoundary.test.tsx`): the inbox's file gone after a deploy shows "This
  page broke" under the site's own menu, and the next page works; the message stays until the address changes; a stray `%`
  after `#` and a stored build that isn't text open the page as usual. Each fix undone fails a test (4 of 4). By hand on
  2026-12-30, in Chromium with the offline worker on: `/rooms` on `44f778b`, then on `31691d6`, drew pills for the Treasure
  Room and the Shop on the first visit; with the sheets' names hashed the same change of build drew the right pictures, and
  so did a build with one picture fewer on the sheet.
- **Unlock checklist** (`web/src/engine/unlocks.test.ts`, `src/hooks/useUnlocks.test.tsx`,
  `src/pages/UnlocksPage.test.tsx`, `api/tests/test_achievements.py`, `e2e/site.e2e.ts`;
  `dev plans/contracts/unlock-checklist.md`): the four groups take each achievement once, in order
  (characters, items, trinkets, everything else); nothing reads as Locked until the first tick; "Worth
  unlocking next" lists only locked pickups with a synergy, most first. The stored ticks drop unknown ids and
  junk, survive a reload and follow another tab; with storage full or blocked, ticks still work for the
  visit (Codex on PR #31, red first). The page ticks, filters, ticks all, and unticks all only
  after the dialog; a link to `#achievement-N` scrolls to its row, and a suggestion followed under the
  Unlocked filter switches to All so its row is there (Codex on PR #31, red first). Item, trinket and character pages tick the
  same box, and the builder's picker, suggestions and character picker mark locked pickups. The server writes
  all 641 rows for crawlers, under the same four headings with the same counts, and a character page names
  its achievement. In real Chrome, a tick on `/unlocks` shows on The D6's page and clears its Locked mark in
  the builder. Mutations: 7 of 7 killed (the lock ignoring "started", the filter inverted, unknown ids kept,
  ticked pickups left in "Worth unlocking", the groups' order changed, Untick all skipping the dialog, a
  detail page's box ticking nothing).
- **Regressions from the old data** (`web/src/engine/data.test.ts`): the game's real IDs (Birthright is 619),
  and the synergies that never matched before (trinket `Cancer`, `Jacob and Esau`, `The Satanic Bible`).
- **Interface** (`web/src/app.test.tsx`): adding by keyboard, suggestions, character picker, share link,
  the AI panel's five outcomes, own synergies, filters, detail pages, 404. The Builder link and the logo
  keep the build when clicked on the builder itself; an address in the wrong case is not found.
- **Browser equals server** (`web/src/parity.test.ts`, `api/tests/test_core.py`): both compute titles,
  descriptions, headings and synergy results for the cases in `data/tests/parity.json`. The API writes that
  file (`python -m app.parity`); a difference on either side fails.
- **AI endpoint** (`api/tests/test_analyze.py`): per-visitor and site-wide daily limits, reset at midnight
  UTC, refund when the model call fails, cache hits cost nothing, unknown ids and free text are rejected,
  a forged Cloudflare header does not dodge the limit, and two requests for the same build at the same
  moment share one model call. A failure the model was paid for stays on the site's budget; any other
  error is refunded and answers 502; an IPv6 visitor is one visitor per /64; a corrected synergy is not
  answered from the cache; a request that is not JSON never reaches the model.
- **Store** (`api/tests/test_core.py`): a refund goes back to the day it was taken from, even when the
  call fails after midnight UTC.
- **Stylesheet** (`web/src/styles/tokens.test.ts`): the dark roles written for the system setting equal
  the ones written for `data-theme="dark"`, and every custom property read without a fallback is declared.
- **Share image** (`web/scripts/og-card.test.mjs`): the card prints the counts `data/` holds (a fake data
  folder and the real one), a changed count changes the card, and names are escaped.
- **Pages for crawlers** (`api/tests/test_pages.py`): one `h1`, canonical, valid JSON-LD, escaped text, real
  404s, sitemap of all 947 URLs, robots rules, no path escape from the web build, a 404 (not a 500) for a
  null byte or an over-long name, and stats printed the way the app prints them. Every kind of file the
  build writes goes out with its own type on any host (`.webp` and `.woff2` are unknown to Python 3.12).
- **Transformations** (`web/src/engine/summary.test.ts`, `api/tests/test_pages.py`, `api/tests/test_core.py`,
  parity): counted as the wiki's Repentance lists say, with Repentance+ apart. Infestation adds to
  Beelzebub only in Repentance+, Skatole counts for Oh Crap, Kid's Drawing (a trinket) for Guppy, Necromancer
  is Repentance+ only, Guardian Angel no longer counts for Seraphim, Stompy carries its pill note; both
  sides write the same "Counts toward" line; the validator names seven kinds of broken transformation file
  and stale built tags.
- **A running copy of the site** (`api/app/smoke.py`, tested by `api/tests/test_smoke.py`): 15 checks over
  HTTP, standard library only. Health and its counts, the home page, every script and stylesheet it links
  (type, not empty, cached as immutable), every font the stylesheets load (WOFF2 bytes), the three sprite sheets
  (WebP bytes, and a content hash in the name), Brimstone's page, real 404s for a page, a file and an endpoint, robots and sitemap for the
  environment, security headers, a report on a synergy no list has refused with 404 (which stores nothing),
  and AI switched off (skipped when AI is on: it would be paid for). CI runs
  it against the image; after a deploy it runs against the live site.
- **In a real browser** (`web/e2e/site.e2e.ts`, 16 tests): the server's own pages with its CSP, driven as a
  visitor would. Home is an empty builder served with `script-src 'self'`; two pickups added by keyboard
  give 1 synergy and the address carries the build through a reload; the theme switch pins dark before the
  app runs (read at DOMContentLoaded), moves the browser bar's colour and switches back; the logo goes home
  and Back returns the build; an item opens from the list with its title; Brimstone's Devil Room link opens
  the list searched for that room, every tile in it, and the builder's "See all" row does the same for the
  Angel Room; the synergy list prints the count in `data/synergies.json` plus the site's own Community
  ones from `/api/community` (none in CI's fresh image; a deployed site has those published since the last
  fold). Ignoring them, counting them twice or adding one each turned it red against live (2026-11-29, PR
  #20); `/no-such-room` and `/Items` answer 404 with the empty room; the footer credits
  CarbonDSP (link to `https://carbondsp.com/`) beside the unofficial notice; at 390px the header keeps a
  44px switch on the wordmark's row, and five pages have no sideways scroll. Every test fails on a console
  error or uncaught exception (`web/e2e/fixtures.ts`), which is how a CSP refusal shows. The reporter
  (`web/e2e/no-vacuous-pass.ts`) fails a run with nothing passed or anything skipped and prints the count.
  It never asks for an AI read.
- **Bundle layout** (`web/scripts/check-bundle.mjs`, tested by `check-bundle.test.mjs`; CI runs it after the
  build): no JavaScript file over Vite's 500 kB warning; every module from `data/` that ships sits in the one
  `data-*.js` chunk and in no other, the entry included; and `index.html` has a `rel="modulepreload"` link to
  it. Which chunk holds which module comes from the report the build writes (`chunkReport` in
  `web/vite.config.ts`, to `web/node_modules/.cache/isaac-toys/chunks.json`, never into `dist/`). A missing
  report, or one that doesn't match `dist/assets`, fails.

- **Submissions** (`api/tests/test_submissions.py`): a valid send, a pickup and a character as two
  requirements, a repeat replacing a new one and costing nothing, a reviewed one left alone, 15 kinds of bad
  input refused with nothing stored, the honeypot, the daily limits apart from the AI's, the AI's finds
  stored from the server's own saved answer (never words from the browser), submitted words never in a prompt.
- **Community synergies** (`api/tests/test_community.py`, `web/src/engine/community.test.tsx`): nothing
  live until approved; approving puts it on every page at once, counted and titled the same on both sides;
  unpublish, delete and edit apply at once; the inline list cannot break out of its element; a combination the
  curated list has is shown once; the next start-up retires copies a deploy folded in; community words never
  reach the model; the AI never offers what is live; the weekly backup restores through `add-submissions`.
- **Admin** (`api/tests/test_admin.py`, `web/src/pages/AdminPage.test.tsx`): the auth-threat-model checklist
  as tests: off without settings, one answer and one full hash for a wrong name or password, ten failures
  lock that visitor out for the day and nobody else, the cookie's flags, a new token at every sign-in, idle and
  absolute expiry, a password change signing out everywhere, another site's `Origin` or `Sec-Fetch-Site`
  refused on every write, no inbox without a session, `no-store`; then the inbox: edit, publish, delete, export.
- **"This looks wrong"** (`api/tests/test_reports.py`, `web/src/components/ReportDialog.test.tsx`,
  `src/pages/AdminReports.test.tsx`, `e2e/site.e2e.ts`; `dev plans/contracts/this-looks-wrong.md`): every
  curated synergy and a Community one can be reported, kept in the server's own words whatever the browser
  adds; an id that has left the list is a 404; "Something else" needs words; bad links, long texts and the
  honeypot store and charge nothing; a repeat replaces the one waiting and is free at the limit; the allowance
  is apart from the AI's and the submissions', the visitor's and the whole site's. A marker in a report's
  words and link reaches the Reports tab and nothing else: not the analyze prompt, the wiki check's prompt, a
  page, `/api/community`, the export, the inbox or a log line. Ten reports change no byte of four pages. What
  the site says now follows a Community synergy through a fold, and is empty once it leaves. Signed out 401
  on every route, another site's `Origin` 403 on both writes; an older database file gains the table;
  reopening a report its visitor has sent again is a 409, not a crash. The card's button is on curated and
  Community cards only; the form keeps its words after a failure and sends once however often it is pressed.
  Mutations: API 24 of 24, the first run leaving one alive (reports counted against the AI's site-wide
  budget), closed by capping the whole site in that test; web 25 of 25, after a doubled "busy" check that
  could never matter was removed. The first API run was thrown away: a wrong test already failed, so every
  break looked caught. The script now proves the unbroken tests pass first.
- **The wiki check** (`api/tests/test_wiki.py`, `api/tests/test_check.py`, `AdminPage.test.tsx`): an excerpt
  keeps the Effects section and only the bullets naming another member, with the bullet above and those
  below; a name counts only whole; the submitted words never reach the prompt (a planted leak turns it red);
  a quote from the excerpt is found and an invented one, or one on the page but not shown, is not; one page
  is enough and none means no model call and nothing counted; a broken answer is a 502 that keeps the old
  check; the daily ceiling, taken in one step so two checks at once can't both pass it (Codex, PR #14); an
  older database file gains the column; the public list carries the check and
  whether the owner changed the words; the inbox shows the check and "Use this wording" fills the editor.
- **Google Analytics** (`web/src/analytics.test.ts`, `api/tests/test_pages.py`): `analytics.js` sets consent
  before anything else (denied in the EEA, UK and Switzerland, ads denied everywhere), then starts Tag Manager
  once; the server adds it to production pages only, never `/admin` (a planted mistake turns it red); the CSP
  allows Google's tag hosts and still no inline script or eval.
- **Runtime requirements** (`test_requirements.py`): every package `app/` imports is installed by
  `requirements.txt` itself or a package it requires. The image installs only that file; `httpx` came only
  from the dev file and crashed the image at start-up in PR #14's first CI run while every test passed.
- **The weekly fold** (`test_community.py`): `add-submissions --checked-only` takes only checked entries,
  writes no `check` into the list, appends their rows to `synergy-checks.md` (a `|` escaped), and skips, not
  refuses, ones already folded. Tests never state a synergy count; they read it from the data, so a fold
  can't break them. Two Brimstone counts (63, in `test_pages.py` and `app.test.tsx`) did, and failed the
  first fold started from /admin (run 46327073935, 2026-11-29: 16 folded, CI red, nothing merged); PR #22
  reads them from the data, proven by running that fold here: the old tests red on the folded data, the new
  ones green on it and on `main`'s. The workflow itself runs only on GitHub. First proof, 2026-11-28, run 46155973486 (by
  hand): backup, fold of 4 checked entries, the three CI jobs (every step ran), merge into `main`, and
  Railway deployed it (live 449 synergies, 0 Community). A `GITHUB_TOKEN` push to `main` starts no CI there;
  the CI that counts ran on the fold branch first. Its words are copied exactly, so read each checked
  description against the wiki pages it cites before a run (one had left out My Reflection's 2x range).
- **The fold button** (`api/tests/test_fold.py`, `AdminPage.test.tsx`; `dev plans/contracts/manual-fold.md`):
  signed in only, the same Origin check as every admin write, no token → "not set up", every GitHub status
  and conclusion named, a run link kept only on `https://github.com/`, a body from the browser ignored (the
  ref is always `main`), 409 while a run is going or within 60 seconds of a start, two presses at once start
  one run, 401/403/404 → token refused, anything else → unreachable, the token never in an answer or a repr.
  The card asks once, starts only on Yes, keeps the keyboard's place, waits while a run goes, looks again
  every 10 seconds and stops when it ends, and clears a failed look once the next answers (found in the
  browser). It keeps the run it last saw going when GitHub can't be read for a look, and looks again after
  every change in the inbox (both Codex, PR #21); an older look that answers after a newer one is ignored,
  whether the newer one answered or failed, and a start that may have reached GitHub holds the minute, while
  a refused one doesn't (all CodeRabbit, PR #21). 16 of 16 server and 14 of 14 card mutations killed
  (2026-11-29, PR #21). GitHub is faked in every test: the real API is first called when the owner sets the token.
- **New synergy found** (`app.test.tsx`): one card per find after every section of the read; each card sends
  only its own key; a failure stays on its card.
- **The AI's answer** (`api/tests/test_reading.py`): the schema closed and complete at every level; stray
  Markdown and references removed; finds kept only when they fit the build; an answer it cannot show is a
  billed failure that refunds the visitor and is not saved.

- **Search and AI engines** (`api/tests/test_seo.py`, `web/src/seo.test.tsx`, parity; `dev plans/seo-2026-12-16.md`):
  no page says "0 known synergies", and every title and description stays unique and inside its length; the
  crawler copy says what the data holds (stat changes, pools, who starts with it, how to unlock it, its ID),
  links no `/?i=` build, skips no heading level and links back to its list; every item and trinket page is
  linked from at least three others, six neighbours each, at both ends of a list and for an item whose pool is
  too small to fill one (The Small Rock); `HEAD` answers as `GET` with no body bytes, asked of the app itself
  because the test client drops them; the IndexNow key file is served in production only, and the command
  sends nothing without `--send` (a fake transport, never the real service); the fold stamps the data's date;
  in the app the canonical and `og:url` follow the page, and links to builds are `nofollow`. Red first: 25 of
  29 API tests on the old code. Mutations: 22 of 22 (API 14, web 8), with a harmless control passing. The
  first run left three alive (the end of a list, the `HEAD` body, a pool too small), each closed by a test.
  Rendered contrast: 7 pages, 1440 and 390, light and dark, 0 failing.

- **What the game says, and how unlocks are earned** (`api/tests/test_details.py`,
  `web/src/engine/details.test.ts`, `web/src/components/GameWords.test.tsx`, parity;
  `dev plans/contracts/game-descriptions.md`): the import reads every section of `info_display.xml` with its
  conditions, drops colour markup and a line that is markup alone, and stops on a section or attribute it has
  no words for; `build` files each line under what it needs (another copy, an item, a trinket, a character,
  golden), joins conditions that say the same lines into one label a reader can tell apart ("or", ", or
  both", "; or"), keeps the Abyss locust and the Book of Virtues wisp apart, lists Birthright per character,
  and stops on a condition it cannot say; every achievement says how (641 of 641: 245 from the game's files,
  396 from `unlock-conditions.json`), a number in both or an empty condition stops the build, and `validate`
  catches a stale or missing `details.json` and an achievement without `how`. On the pages: the section sits
  above the synergies with its source note and game version, links the locust and the wisp to their list
  pages (PR #41; to Abyss and Book of Virtues before it), is absent for a pickup the game gives no line, and the page stands
  as it was when the file can't be fetched. The server sends a page's own entry in the head
  (`page-details`), no other page's, none for a page without lines, and no text in it can close its element;
  the app paints from it at once and ignores anything not that shape. The fallback for an achievement with no
  condition is still tested, on doctored data, because the shipped data no longer has one.
- **The game's lines in the builder and the search, and the three list pages** (PR #41,
  `dev plans/contracts/game-lines-and-lookups.md`; `search.test.ts`, `details.test.ts`,
  `builder/BuildWords.test.tsx`, `pages/LookupPages.test.tsx`, `GameWords.test.tsx`, `parity.test.ts`,
  `api/tests/test_lookup_pages.py`). Search: a match in the game's lines scores below one in the short line
  and both below the name; every word must start a word of the lines; under three letters reads no lines;
  on the real roster "flight" finds more items with the lines than without and loses none; a room filter
  joins with the lines; `matchedFirst` moves the line that answered to the front. Only the lines the game
  always shows are searched (no conditional, locust or wisp line). The builder: the box asks for the chunk
  at its first focus and not before, a row found by its lines shows the line that answered first, and
  without the chunk the box works by name and short line as before; a choice card lists the game's lines,
  or the short line until they arrive or where the game has none; "What each one does" is closed until
  pressed, asks for the chunk only then, lists the shelf in the shelf's own order (starting items, items,
  trinkets), falls back to the short line and then the page's own words, closes again, and is absent for a
  shelf with no pickup. The pages: each has one `h1`, its own title and description (no other page's), a
  canonical address and breadcrumbs; a row for every item or character, counted from `data/details.json`
  apart from the code, in name order (roster order for Birthright) on both sides; the filter narrows by
  name or line and says "N of M"; the head block carries that page's part alone and names the page it was
  sent for, and the app drops a block sent for another page; item and character pages link the lists and
  the lists link back; the sitemap and `llms.txt` list the three; an address near one is a 404.

- **Strategies** (`api/tests/test_strategies.py`, `test_smoke.py`, `web/src/engine/strategies.test.ts`,
  `web/src/pages/StrategyPages.test.tsx`, parity, `site.e2e.ts`; `dev plans/contracts/strategies.md`): `validate`
  names 24 faults, each from one change to a clean copy (a missing character, path or part, an unknown pickup, a
  sentence given twice, a path that both suits and is hard, a source with no revision); `build` stops when a
  character lacks a reward. All 45 pages answer with one `h1`, their own title and description, and every
  link in them works; a character's page holds its ten notes and a path's all 34; the head block carries that
  page's part only. In the app: from the block, from the chunk, and with the chunk refused. 36 more hold what each
  pickup's own wiki page corrected (PR #47): where it is listed, and the condition its advice must give. No test
  can say new advice is good: read the item's own page too.

- **Guides** (`api/tests/test_guides.py`, `test_smoke.py`, `web/src/engine/guides.test.ts`, `web/src/pages/GuidePages.test.tsx`,
  parity, `site.e2e.ts`; `dev plans/contracts/guides.md`): `validate` names each fault from one change to a clean copy (a
  missing part, an unknown pickup, a fact or a sentence given twice, a wrong number, a source with no revision). All 171
  pages answer with their own title and description, uncut, and hold every line written for them; every "See also" address
  is a page; a challenge's unlock is the achievement that names it; no guide both recommends a pickup and tells you to leave
  it. No page may name XV - The Devil where it means XV - The Devil?.

## Checks that tests can fail

- Guides, 2026-12-29 (PR #48): 4 of 5 mutations killed. The fifth, a `key` on the page's body, changed nothing that a reader or
  a test could see, so the key was taken out. The wrong-card test was seen red on the guides as first written (six places).
- Strategies, 2026-12-28 (PR #46): 19 mutations, 19 killed, both baselines green first and the tree the same
  after. Web, 11: a path page's notes read as a whole character, a reward's name said twice, a tainted
  character given the base one's marks, pills left out of "Look for", another page's block read, a refused
  chunk left loading, the page's own block ignored, "Good match" missing, an empty reward line, the wrong words
  on a failure, "Leave these" with nothing in it. API and data, 8: tags missing from the server's copy, every
  character sent with each page, empty brackets, a repeated name, a smoke test happy with any number of characters,
  `validate` blind to a contradiction and to an unknown item to avoid, and crashing without `pills.json`.
- The game's lines and the three list pages, 2026-12-25 (PR #41): 16 mutations, 16 killed, both baselines
  green first. Web, 12: the head block read on any page, the game's lines outranking the short line, lines
  never searched, `matchedFirst` doing nothing, the search box asking for the chunk before it is focused,
  the list under the shelf asking before it is opened, that list out of shelf order, its rows drawn while
  closed, the choice card ignoring the lines, a list page filtering by name only, its rows in file order,
  the search reading the conditional lines. API, 4: whole entries sent with a list page, rows unsorted on
  the server, the block naming no page, the sitemap forgetting the three pages. The script stopped at the
  sixteenth, unable to find its anchor, before it wrote anything; that one was run by hand (3 failed, 78
  passed) and every mutated line was then counted back in the source. No comment-only control this time.
- What the game says, 2026-12-24 (PR #39): 38 mutations, 38 killed, each by the test it was aimed at, with a
  comment-only control green on each side and both baselines green first. API and build script, 26: a golden
  line losing its label, "or both" and "; or" never used, "and" written as "or", a note that repeats the lines
  kept, the locust read as an ordinary condition, the wisp filed under the locust, another copy named as
  itself, an unknown item or a golden item line passing, markup kept (two ways), an unknown attribute
  ignored, a condition with two sources or no words passing, conditions never reaching the achievements,
  `validate` accepting a stale file, the head block unescaped, on every page, missing for a character or left
  out of the head, the server copy without its conditional rows, its game version or Birthright, Abyss
  linking to itself, `detail_texts` without notes. Web, 12: a block with no version or a list for its items
  accepted, the page's block never read, a failed fetch never retried, notes left out of the plain lines,
  locust and wisp swapped, Abyss linking to itself, the wisp row linking to Abyss, no conditional rows, no
  version in the source note, Birthright's label unlinked, a section for a pickup with no entry. A test that
  timed out would have counted as an error, not a kill; none did. The first API run, on four test files,
  took about five minutes a mutation on a shared CPU and was stopped mid-mutation, which left
  `scripts/gamedata.py` mutated: restored from the run's backup (one line differed) and proven by `validate`.
  Nine pre-existing tests also went red on the new data before they were updated (copies without
  `sources/`, and assertions that an achievement had no condition).
- The data validator has a positive control (`test_the_validator_catches_what_it_exists_for`): a copy of the
  data broken in six ways must report all six.
- Mutation check on the API, 2026-11-24: nine deliberate breaks (refund removed, refund to today instead
  of the reserved day, no second look at the cache after waiting, Cloudflare header always trusted, site
  budget skipped, `h1` unescaped, unknown page answering 200, cache ignoring the model, path escape
  allowed). All nine turned a test red. An earlier run also caught character synergies always applying.
- "Removes a pickup and clears the build" failed before the build-state race was fixed and passes after.
- Both review fixes on PR #1 were seen failing first: two model calls where one was expected, and the
  new day's count dropping to 0 after a late refund.
- Second review, 2026-11-24 (15 findings, all fixed): every new test was red before its fix. On the API,
  16 tests failed before the fixes and 81 pass after; then each fix was undone on its own, 13 mutations
  in all (site budget refunded on a paid failure, store ignoring `site=False`, cut-off answer accepted,
  empty answer counted as unpaid, unexpected error keeping the allowance, `OSError` and `ValueError` let
  out of the file lookup, IPv6 counted per address, IPv4-mapped address as its own visitor, prompt in pick
  order, cache key ignoring the prompt and the system prompt, stats unrounded). All 13 turned a test red.
  On the web, four tests failed before the fixes (build wiped by the Builder link, `/Items` rendered,
  saved synergies crashing on a non-list, a "+0" stat).
- Toy Box gates, 2026-11-25: the extra role pairs failed a copy of the tokens with ink text on the pool
  sticker (2.93:1); the drift test fails a copy whose dark `--bg-canvas` differs; the custom-property test
  found the two layout sockets before it learned that a read with a fallback is optional.
- Transformations, 2026-11-25: with the tracker's old tags put back into `items.json` and `trinkets.json`
  (from a backup, then restored), 11 of the new web tests failed, each on a fact that changed; the Kid's
  Drawing and Guardian Angel tests passed, as the old data already had those right. Before `build`,
  `validate` reported the stale tags on exactly the 14 pickups the wiki comparison found. Rendered
  contrast on the builder (a build showing every case) and on a trinket page: 0 failing in 4 states each.
- CodeRabbit's review of PR #5 (after its merge), two real findings, both red before the fix: a combined
  `X-Robots-Tag: noindex, nofollow` read as indexable; and `--ai off` against a site with a key posted a
  build to `/api/analyze`, a paid analysis. The analyze check now asks only a site whose health says AI is
  off, and a test counts the POSTs (none).
- Smoke checker, 2026-11-25: 23 deliberate breaks (wrong type, wrong bytes, a soft 404, a missing header,
  an analysis that answers with AI off, and others) each turn exactly the checks they name red, and a site
  that does not answer fails all 13 without crashing. Against the real build, with the file-type fix taken
  out, it failed fonts (`application/octet-stream`), sprite sheets (the same) and the built app
  (`application/javascript` from the Windows registry); with the fix back, 12 of 12 passed. The type test
  was red before the fix.
- Logo and theme switch, 2026-11-26 (PR #7): the logo test was red before the fix (the build stayed on
  screen). Seven deliberate breaks of the switch (`theme.js` not pinning, its two colour bars swapped, junk
  accepted; the hook not saving, not following the system, not unpinning; the label not changing) each
  turned a test red. In real Chrome against the built site with its CSP, 19 of 19 checks: dark is on by
  DOMContentLoaded after a reload (no light flash), Back after the logo returns the build, the phone header
  keeps a 44px switch on the wordmark's row with no sideways scroll, and no console errors. Rendered
  contrast with `--click-each ".theme-toggle"`: the builder 0 failing in 8 states.
- CodeRabbit's review of PR #7 (findings in PR #6's code), each red before its fix: outside production a
  `googlebot: noindex` alone passed as noindex; in production `max-image-preview: none` failed as if it were
  `none`; a transformation with its `items` list deleted, or a string for a list, passed `validate` (the
  browser would crash reading it). Its follow-up: a `null` list crashed `validate` itself with a TypeError
  in the tag step; now each malformed list is named, no tags are compared, and `build` stops with the same
  words. The live site still passes `app.smoke` 12 of 12 under the new parser.
- Favicon, 2026-11-26: the first draft drew nothing in Chrome, because its comment held `--` and so was not
  XML. `src/publicFiles.test.ts` now parses it; a copy with that comment put back fails it. The final file
  was rendered in Chrome at 16 to 256px on light and dark tab bars, and the built site serves it as
  `image/svg+xml`.
- Browser end-to-end test and footer credit, 2026-11-26 (PR #9): the footer's unit test was red before the
  footer changed (no "CarbonDSP" link). The e2e suite run against the live site, which still had the old
  footer, failed exactly the six checks that read the footer and passed the other seven, through Railway's
  real headers. With `dist/theme.js` replaced by a no-op (then restored byte for byte), the theme test failed
  (`data-theme` null at DOMContentLoaded). Four planted controls, each red: a skipped test beside a passing
  one (the reporter fails the run), no test matching (Playwright's "No tests found", then the reporter's
  "tested nothing"), a `console.error`, and an inline script, which the CSP refused ("Executing inline script
  violates ... 'script-src 'self''"). Rendered contrast with `--click-each ".theme-toggle"`: the builder and
  Brimstone's page 0 failing in 8 states each (1440 and 390, light and dark, before and after the switch).
- Data chunk, 2026-11-26 (PR #10): the bundle check failed the real build before the split for exactly four
  reasons (630.8 kB entry, no data chunk, data in the entry, data in no chunk of its own), and its six tests
  cover each failure, the limit to the byte, and a page with no entry. After the split, the server still
  sends the preload links on a page it rewrites (`/items/brimstone`) and serves the data chunk as
  `text/javascript` with `max-age=31536000, immutable`. Changing a visible string in `App.tsx` renamed only
  the entry (`index-BWOl1gZU` to `index-1MYX03ve`); `data`, `vendor` and the runtime kept their names, so a
  deploy that changes only the app leaves them in the browser's cache. (A first probe, an unused export,
  changed nothing at all, the entry included, so it proved nothing and was replaced.) Locally `npm run e2e`
  13 of 13 and `app.smoke` 12 of 12 on the split build.
- CodeRabbit's review of PR #10, two findings, both real: the committed check returned no problems for a
  build with `characters.json` in the entry, and none for a data chunk that was only `rel="prefetch"`. The
  link must now be `modulepreload` (attributes in any order). Its follow-up was right too: the first fix gave
  each data file a text marker, but `meta.json`'s marker "Repentance 1.7.9b" is also in `about.json`, so the
  committed check passed `meta.json` in the entry. Neither of `meta.json`'s values is unique to it
  (`2026-11-25` is in `transformations.json`), so the check now reads module membership from the build's
  chunk report. A real build with `meta.json` left out of the data group failed it ("the entry chunk
  index-CO9lEGKL.js holds data/meta.json"); with the config restored byte for byte it passed again.
- Footer brandmark (PR #10, decision 0007): the footer test was red before the mark existed. The browser
  test checks it loads, is decorative, is 128 px (80 px on a phone) and sits left of the three lines. Against
  the live site, which lacks it, exactly those six checks failed and seven passed. With the two PNGs moved out
  of `dist/assets`, the test failed twice over: the image never loaded, and the 404 reached the console.
  Rendered contrast on Brimstone's page: 0 failing in 8 states.
- Limit check tool, 2026-11-26 (PR #11, CodeRabbit's three findings, all real): it reported "limit holds"
  when refused before any answer, added a false "no refusal" FAIL after a limit mismatch, and DEPLOY's
  check 3 assumed a full allowance. `dev plans/tools/limit_check.py --self-test` now runs 8 made-up runs
  and sends nothing: 8 of 8 pass. With each finding's old behaviour put back on a copy, the self-test
  failed on exactly the case for it (3 of 3).
- The web coverage floor is applied, not just written: with the threshold set to 100 the run failed with
  "Coverage for lines (98.47%) does not meet global threshold (100%)"; at 85 it passes.
- Not provable on this machine: the over-long-name 500 needs Python 3.12 on Linux (Windows answers 404
  before and after; WSL here has 3.14, which no longer raises). The test forces the same `OSError` by hand
  and also asks for a real 300-character address, which CI runs on Linux with 3.12.

## By hand

- **Rendered contrast** (every visual change): with the built site running on 8001,
  `node C:\DEV\knowledge\skills\verify-real-pass\scripts\rendered_contrast.mjs http://127.0.0.1:8001/<page> --schemes dark`,
  plus `--click-each "<selector>"` for state controls. Restart the site server after `npm run build`: it
  keeps the old `index.html`, which then points at deleted assets and the gate measures an unstyled page.
  The Toy Box run (2026-11-25) and its two extra checks (the dialog in a tall viewport, the AI answer with a
  faked response) are in `docs/HANDOFF.md`.
- **Browser end-to-end, here:** `npm run build`, start the site on 8001 (restart it after every build), then
  `npm run e2e` in `web/`. It drives the installed Chrome (Playwright cannot download browsers on this
  machine); `SITE=https://isaac.toys npm run e2e` runs it against the live site at no cost. Failure
  screenshots and traces go to `web/test-results/` (git-ignored; CI uploads them as `e2e-results`).
- **Browser against server** is not a by-hand step: the parity tests (`web/src/parity.test.ts`,
  `api/tests/test_core.py`) compare both sides with `data/tests/parity.json` on every run. The first session
  also compared the browser's titles with the server's on nine routes by hand, once, with no script kept.
- **Synergy facts** against the wiki for Repentance: method and every verdict in `data/synergy-checks.md`
  (S and D on 2026-11-24, A, B and C on 2026-11-25, the first three Community ones on 2026-11-28; every entry
  checked once; since 2026-11-28 Community ones are checked in /admin and recorded by the weekly fold). After a check,
  `python scripts/gamedata.py validate`, then `python -m app.parity` (in `api/`) and `npm run og -- isaac.toys`
  when the count changes, then both suites. The 2026-11-25 extraction scripts were scratch work, not kept.

- **Rendered contrast on the AI read, 2026-11-27.** The read appears only after the click's request
  returns and the gate measures right after a click, so a pass could be vacuous. Control: one colour
  (`--fg-on-spotlight-deep-muted`) broken in the built CSS made the verdict label, the finds' lede and hint
  fail at 1.8:1, in the light theme (`--click-each '.ai-panel .button, .notice[data-tone="quiet"] .button'`,
  whose "Send" state exists only once the read is on screen) and in the dark (the same with `.theme-toggle`
  first, `--schemes light`). Real runs after a rebuild: 12 and 8 states, 0 failing; the sign-in page 4 and the
  open dialog 8, 0 failing. The gate had also caught deep navy on the pool at 2.73:1 (a deep card now wears
  a chalk-blue rim, `--border-spotlight-deep`) and ink on pool at 2.93:1.
- **Browser test against live, 2026-11-27**, before PR #12 deployed: 13 passed and exactly the two new
  `/admin` checks failed (404), so they test the new page and nothing else.
- Every web test of the new paths was watched fail once on a real mistake before passing: the clipboard
  stub user-event installs, a cookie jar filing `testserver` as `testserver.local`, unsorted ids, the phone-width
  overflow of a find's button (fixed by stacking the card).

## Known gaps

- PR #48, the advice against each pickup's own page (2026-12-29): 259 pickups in 599 places. Each was read beside the game's own
  lines for it, and the bosses', rooms' and challenges' ones were looked up on both wiki pages, in raw source. Changed: the
  wrong Devil card on five pages; 15 recommendations taken out on 13 pages (Pyromaniac against rock waves, gone since
  Repentance; Ouija Board against Peep's and The Bloat's eyes, which stop spectral shots too; a boss's own drop); and the
  reason written beside the pickup on 32 pages. General ones (flight over creep, piercing shots for a worm, Lost Contact
  against shots) rest on what the pickup does, not on a line about that boss. Nobody has played the advice.
- PR #48, the numbers (2026-12-29): Codex's review found the Curse Room door given as a full heart on every floor. It is half a heart in
  Chapters 1 to 3 and a full one from Chapter 4 (the wiki's Health page), and the full heart was on none of the pages that guide
  listed. So all 689 numbers were looked up in their own guide's source pages, by script (a made-up one was reported missing), and
  the lines about hearts read beside those pages. One more was wrong: the sins' page gave Envy a touch damage its wiki page doesn't. Both
  have a test, seen red first. The lookup proves a number is on the page, not that it is about the same thing.
- PR #48, two wiki pages disagree: The Adversary's and The Cage's say Pyromaniac stops their rock waves, Pyromaniac's own marks
  that as removed in Repentance. The guides follow the pickup's page and leave it out.
- PR #48, rendered contrast (2026-12-29): 0 failing on `/rooms`, `/bosses`, `/rooms/sacrifice-room`, `/rooms/curses`, `/bosses/seven-deadly-sins`
  and `/challenges/darkness-falls`, light and dark, at 1440 and 390. A boss's health sits on a drawn circle the gate can't
  read ("undecided"): measured by hand at 7.86 to 1 or better. Nothing was hovered. All 45 portraits on `/challenges` load
  once scrolled to, at both widths (6 and 8 were still waiting before).
- PR #46, rendered contrast (2026-12-28): 0 failing on `/strategies`, `/strategies/tainted-lost`, `/strategies/the-beast`,
  light and dark, at 1440 and 390 (61, 96 and 194 pieces of text each); a broken control failed on 16. Links and buttons were
  hovered on `/strategies/azazel` only (light at 1440, dark at 390).
- PR #46, widths: every strategy and character page at 320, 360 and 768, 237 measurements, none scrolls sideways. The whole
  local site crawled as a search engine does: 1,186 pages, no duplicate title or description, no broken link.
- PR #46, the strategies' numbers: 116, each found on a page the strategy lists or another page read the same day, but one.
  Tainted Keeper's "15 cents" was not on his page, and was reworded. Nothing re-reads the wiki by itself.
- PR #46, advice that would lose a run: Codex's review found one (Plan C on Delirium with any extra life; it has to be one that
  revives in the same room), and checking it turned up another (Plan C after I'm Drowsy against The Beast). Both are fixed and
  tested. They came from reading a boss's page and not the item's own: read both before advising an item for a fight.
  The rest of the item advice was checked in PR #47, below.
- PR #47, the advice against each pickup's own page (2026-12-29): all 299 pickups the strategies name (276 listed, in 486
  places, and 23 only in the text) were read on their own wiki page, and all 34 characters' pages again in raw source, where
  the version marks show. 41 pieces of advice changed, on 18 characters and 6 paths. Five kinds of fault: a fact from before
  Repentance (Emergency Contact on Hush, Magdalene's Speed Up pill); a fact from Repentance+ alone (free boss items as a ghost)
  or not in it (Tainted Eden's pools); a pickup that doesn't do what it was listed for (Number One and Mom's Eye for a longer
  beam, Rotten Baby beside Gnawed Leaf); a missing condition (2 of Hearts needs more than 12 charges); and one with no reason
  given. 36 tests in `test_strategies.py` hold them, all seen red on the old advice. Run here: 324 API tests (strategies,
  pages, smoke, parity) and 220 web tests (the engine, the strategy pages, titles). Live from `ab5bba0` (11:24 am EST): smoke
  test 14 of 14 (`--ai skip --indexable`), browser test 48 of 48 in one run, and all 764 texts of the 44 path and character
  pages read back from the live site; the 23 fully replaced ones are gone. How strong the advice is stays the
  site's view: nobody has played it.
- **Passed 2026-12-27: 35 of 35 in one run.** Just before it a probe loaded `github.com` 5 of 6 times, Wikipedia 6 of 6
  and two isaac.toys pages 12 of 12. The hang went away by itself and its cause is still not found, so it can come back:
  PR #44, the live browser test could not finish from this PC (2026-12-26, 1 to 1:30 am EST). Pages hung in the
  automated Chrome until the test gives up, on other sites as well: `github.com` loaded 0 of 6 times and Wikipedia
  5 of 6 in the same probe (`github.com` 1 of 4 at 1:31 am). It is not the server: over those 22 minutes Railway's log has no 5xx, no request over
  5 s and a slowest answer of 223 ms (p99 28 ms), and the 50 requests it logs as closed by the client (499) had
  reached it 1 to 13 ms before. It is not the crawl run beside the first try (the second ran alone and failed too),
  Tag Manager or QUIC (blocking each still left hangs). Plain connections were fine: 60 of 60 to each of three
  sites. What on this PC holds them is **not found**; PR #41's stall below looks like the same thing.
- PR #45, rendered contrast (2026-12-27): 0 failing on 17 pages, light and dark, at 1440 and 390, and on the builder with
  its list, four choices and an AI read all open (a made-up answer handed to the page: no paid call). Two broken
  controls failed as they should (719 of 719 and 24 of 24 names). Links and buttons were also hovered on eight
  (home, the builder, an item, a trinket, a card, a character, transformations, about), not on the long lists, the pools,
  Birthright, unlocks, synergies or one transformation's page.
- PR #45, names at 390 and 360: none of 1,088 is cut (a control word is), no tag or tile name overflows and nothing scrolls
  sideways on the six pages measured.
- PR #45, **every automated Chrome and Edge on this PC lost its network from about 11:30 am EST**, `github.com`
  included, while curl got an answer in 5 ms: the same fault as 26 December, now seen without the live site being
  involved. Another project's browser tests and an Android build were running. The way round it: Playwright's
  `context.route`, with Node's `fetch` getting each file and `route.fulfill` handing it over (`serviceWorkers: "block"`).
  The page drawn is the same; only the transport differs.
- PR #44, rendered contrast: 0 failing on 9 pages, 4 states each (1440 and 390 wide, light and dark), with a scratch
  copy of the gate that fills the filter and counts what it measured. Whole and **with no hover pass**: `/cards`
  (97 rows), `/pills` (50) and `/cards` with nothing found. With every link and button hovered: `/cards` narrowed
  to "temperance" (2 rows), `/pills` to "range" (2), `/cards/temperance`, `/cards/justice-reversed` (the unlock
  tick box), `/pills/range-down`, `/items/tarot-cloth` and `/trinkets/safety-scissors` (the "Works with" row).
  Control: with the fact labels, game lines and tile names forced grey, `/cards/temperance` failed 13 elements.
- PR #44, local crawl (`seo_crawl.py` on 8001): 1,141 pages at 200, no duplicate title or description, one h1 each,
  no orphan, no broken internal link. **Short pages:** 83 of 97 cards and 48 of 50 pills have under 100 words
  in the crawler copy (medians 89 and 70). They say all the game does; there is nothing sourced to add yet.
- PR #44, no mutation run: the new tests were seen failing before the code and passing after, on both sides.

- PR #41, rendered contrast: 0 failing in every state reached, light and dark, 1440 and 390 wide. The
  skill's gate cannot type in a filter or set remembered choices, so a scratch copy (not kept) added a fill,
  an init script, a wait and a count of what it measured; with `.game-lines li` and `.name-link` forced
  grey on `/birthright` it failed 105 elements, so it sees them. Measured: `/birthright` (34 rows, every
  link and button hovered); `/abyss-locusts` and `/book-of-virtues-wisps` whole (718 and 166 rows, **with
  no hover pass**, which does not finish on lists that long) and narrowed (9 rows for "brimstone" with
  the hover pass, 1 for "the d6", the empty note for "zzzz"); the builder with the list under the shelf
  open (`/?i=118.584`, 2 rows, 8 states), with a choice card's game lines (`/?i=118.105` and two remembered
  choices, 5 lines, 8 states) and with the search box open on "invulnerable dashing" (2 rows); the label
  links on `/items/abyss`, `/items/the-d6` and `/characters/azazel`. **Not measured:** hover on the list
  rows outside the narrowed lists (the same component as the 44 that were).
- PR #41, a stall with no cause found: during those runs the gate's browser sometimes stopped mid-load
  for 60 seconds while the server answered `curl` in milliseconds (65 of 65 during one stall). Rechecked
  later: 42 of 42 loads finished in Chrome (0.4 to 7.1 s, on a PC at 99% CPU) and 120 of 120 compressed
  requests on one connection came back in under 0.2 s. Read as the PC being busy, not the site; the
  browser test (31 of 31) never hit it. A timed-out load was retried; a contrast result never was.
- PR #41, behaviour: a visitor who reaches a list page by a link inside the app, with no offline worker
  yet and the descriptions chunk failing to load, sees the heading and no rows, with no message. A page
  loaded from the server has its rows in the head block and is not affected.
- PR #39: rendered contrast was measured on eight pages with the new section (`/items/the-inner-eye`,
  `/items/the-d6`, `/items/abyss`, `/trinkets/missing-poster`, `/trinkets/black-lipstick`,
  `/characters/azazel`, `/characters/judas`, `/about`; 4 states each with `--hover-every-state`, 0 failing).
  `/unlocks` was not: the hover pass over its 641 rows did not finish in 20 minutes and was stopped. Its rows
  changed words only. The 396 unlock conditions were read from the wiki once and no test re-reads it.
  The phone-width fit of the section was measured in the page (15 elements, none past 375 px), not by a kept test.
- The browser test covers the paths above, not every interaction: the AI panel (it would be paid for), the
  own-synergy dialog and the filters are covered in jsdom only. It runs in Chromium; no Firefox or Safari.
- jsdom does not lay anything out. The browser test measures the phone header and sideways scroll on five
  pages; other clipping and sticky behaviour is only checked by eye.
- The `Dockerfile` cannot be built locally (no Docker on this machine). CI's `docker` job builds and runs it
  on every pull request and push to `main`.
- `ClaudeAnalyzer` is tested against a stubbed client. No real model call has been made, and none with the
  JSON schema: the first paid analysis after PR #12 deploys is the first proof the schema is accepted.
- The admin inbox signed in is seen only on a local demo: a throwaway script, not kept, that serves the built
  site with a fake GitHub and treats every request as the signed-in owner (the gate cannot sign in). Through
  it the rendered-contrast gate measured `/admin` with the fold card on 2026-11-29: a passed run with "Run it
  now" clicked (8 states), running, token refused and not set up (4 each), 0 failing. The submission cards'
  colours are covered by the role pairs, not by a rendered run.
- The fold button against the real GitHub, once (2026-11-29, 7:07 pm EST, after the owner set
  `GITHUB_FOLD_TOKEN`): the card read the runs (no refusal logged), and "Run it now" was accepted (202) and
  started run 46327073935 as `workflow_dispatch`. Its fold failed CI on two hard-coded counts (fixed in PR
  #22); the button and the token did their part. Every test still fakes GitHub.
- The weekly workflow ran on GitHub by hand on 2026-11-28 (run 46155973486); its first scheduled run is
  Monday 2026-11-30, 4:17 am EST.
