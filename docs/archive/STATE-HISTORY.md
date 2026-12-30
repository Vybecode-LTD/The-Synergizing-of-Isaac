# State history

Moved verbatim from `CLAUDE.md`'s "Current state" on 2026-11-29 (the lean-context pass): what each
merged pull request added, newest first. `CLAUDE.md` keeps only the state now; `docs/HANDOFF.md` has
the latest session.

## As of 2026-12-29

- PR #48 (the owner's ask of 29 December): three guides to read, `/rooms` (25), `/bosses` (101) and `/challenges` (45), a page each. A
  room's says how to get in, what is inside and when it is worth it; a boss's where it is, how it attacks and what beats it; a
  challenge's what you start with, a plan and what it unlocks. The site's own words for the wiki's facts, with page and
  revision (decision 0011), and no pictures of bosses or rooms (decision 0010). 1,360 pages, 1,186 before. The way in is "More
  guides" on `/strategies`, the footer and the home page; the menu keeps its six links (`dev plans/contracts/guides.md`).
- PR #47 (merged and live 2026-12-29 as `ab5bba0`, the owner's ask): the strategies' advice checked against each pickup's own wiki page. 41 pieces
  corrected, on 18 characters and 6 paths, and 36 tests that hold them (`docs/TESTING.md`, PR #47).
- PR #46 (merged and live 2026-12-29 as `2b5fed8`, the owner's ask): `/strategies`, how to beat every path with every character. A page for each of the 34 characters (what
  goes well and wrong, ways to play them with the pickups to look for, and a way through all ten paths with what each
  unlocks) and for each path (getting there, the fight, what helps, and every character's note). The advice is the
  site's own, from the wiki's facts with page and revision (decision 0011). 1,186 pages, 1,141 before. The menu has
  six links, so on phones and tablets it has rows of its own (`dev plans/contracts/strategies.md`).

## As of 2026-12-27

- PR #45 (merged and live 2026-12-27 as `bf541cf`, the owner's ask): one layout for every page. Sections divided by a rule with even space, the
  facts in one panel, "What the game says" in one panel with a picture beside each condition (a locust, a wisp and
  a coin drawn for the site; otherwise the character's, item's or trinket's own), tiles that fill their row, one
  style of search tray, all five pages in the phone's menu, and list pages in the footer. No page's words, titles
  or addresses changed (`dev plans/contracts/layout-polish.md`).

## As of 2026-12-26

- PR #44 (merged and live 2026-12-26 as `fdf56b7`): `/cards` (97: tarot, reversed, playing and special cards, runes, soul stones,
  objects) and `/pills` (50), and a page for each: its type, pickup quote and unlock, what the game says (with
  Tarot Cloth, Blank Card, a horse pill and so on), the items and trinkets it works with, and its
  neighbours. Seven items and two trinkets link back. Names, types and unlocks come from Repentance+'s
  `pocketitems.xml`; the eight pictures are the site's own (the owner's choice: no licence covers the
  game's). 1,141 pages, 992 before (`dev plans/contracts/cards-runes-pills-pages.md`).
- PR #43 (merged 2026-12-25 as `70a4e55`): docs only: the SEO re-measure and the contract for PR #44.

## As of 2026-12-25

- PR #41 (merged and live 2026-12-25 as `cdbb578`): the game's own lines in the builder (the search box's
  rows, each choice card, and "What each one does", a list under the shelf that opens on request), search
  by what the game says on `/items`, `/trinkets` and in the builder's box, and three list pages:
  `/abyss-locusts` (718 rows), `/book-of-virtues-wisps` (166) and `/birthright` (34), each sent with its
  rows in the head block, which now names its page (`data-path`). The sitemap has 992 pages, 989 before
  (`dev plans/contracts/game-lines-and-lookups.md`).
- PR #39 (merged and live 2026-12-25 as `ea0eb37`): "What the game says" on every item page and 181 of 188
  trinket pages: Repentance+'s own description lines (`info_display.xml`, 1.9.7.15), the ones that need
  another copy, another item, a character or a golden trinket, the Abyss locust and the Book of Virtues
  wisp; Birthright on all 34 character pages; the same lines in the crawler copy. Every achievement says how
  it is earned (641 of 641, was 245): the other 396 are the wiki's facts in the site's words
  (`data/unlock-conditions.json`). The lines load on demand in a chunk of their own, and the server sends
  each page its own entry so nothing shifts. Decision 0010 (where page text may come from) was accepted
  with it (`dev plans/contracts/game-descriptions.md`). PR #40 was its docs.
- PR #38 (merged 2026-12-24 as `d500791`): the docs that closed the fold-fix session. No code or data.

## As of 2026-12-16

- PR #37 (merged and live 2026-12-22 as `665b4ab`): four tests no longer rely on The Sad Onion having no synergies,
  which had failed three folds. The fold after it added 10 synergies (`d9029ce`, 507 in all).
- PR #35 (the SEO session, merged and live 2026-12-16 as `5239f7b`): item, trinket and character pages with no known synergies get a title and
  description of their own instead of "0 known synergies"; pages say in words more of what the data holds and
  link six neighbours ("More Treasure Room items"); crawlers are no longer sent to `/?i=…` copies of the
  builder; `HEAD` answers; the canonical follows the page inside the app; the fold stamps the data's date;
  `python -m app.indexnow` can tell Bing (dry run unless `--send`). Evidence: `dev plans/seo-2026-12-16.md`.
- The weekly fold of 2026-12-14 (run 49291876578, `6894062`) moved checked Community synergies into
  `data/synergies.json`. PR #34 was the docs for #33.

## As of 2026-12-12

- PR #33 (merged and live 2026-12-12, `5003fac`): "This looks wrong" on every curated and Community
  synergy: one of five reasons, a few words and a link if the visitor likes, no account. Reports have their
  own table and their own tab at `/admin`, each beside what the site says now, closed as Fixed or Right as it
  is. A report changes nothing by itself and only the signed-in owner sees its words
  (`dev plans/contracts/this-looks-wrong.md`). PR #32 was the docs for #31.
- PR #31 (merged and live 2026-12-12, `05a0047`): an unlock checklist at `/unlocks`, kept in the browser:
  641 achievements grouped as Characters, Items, Trinkets and Everything else, filters, Tick all, and
  "Worth unlocking next" (the locked items and trinkets in the most curated synergies). Item, trinket and
  character pages name the achievement that unlocks them, with the same tick box, and once anything is
  ticked the builder marks what is still locked. Conditions come from the game's files, kept only where
  the wiki agrees (245); the other 396 rows say the files don't. The Steam import waits for the owner
  (`dev plans/contracts/unlock-checklist.md`).
- The weekly fold of 2026-12-12 (run 48915211974, `7648bc6`) moved the checked Community synergies into
  `data/synergies.json` (478 to 484). PR #29 was the 2026-12-11 docs.

## As of 2026-12-11

- PR #28 (merged and live 2026-12-11, `60dc259`): the site installs as an app (a manifest and home-screen
  icons drawn from the favicon), and a service worker versioned by the build keeps the built files, so it
  opens with no signal (checked live: a build, an item and a pool). Pages still come from the network when
  there is one, and each online visit refreshes the stored `/` (`dev plans/contracts/offline-app.md`).
- PR #27 (merged and live 2026-12-11, `b004563`): "Which should I take?" in the builder: up to four pickups
  compared against the build, with the synergies and transformation progress each would add, a Best fit and
  Take it (`dev plans/contracts/which-should-i-take.md`). Browser only. PR #26 was the session's docs.
- PR #25 (merged and live 2026-12-11, `51551ac`): a page per item pool (`/pools`, `/pools/<slug>`, 24) and
  per transformation (`/transformations`, `/transformations/<id>`, 15), linked from item and trinket pages,
  the footer, `llms.txt` and the sitemap (988 pages). A list shorter than its count ("Stompy": 3 in all, from
  2 and more) says so. `/favicon.ico` redirects to the SVG; Isaac's page no longer reads like a gap
  (`dev plans/contracts/pool-and-transformation-pages.md`).
- PR #24 (merged and live 2026-12-11, `1a36da2`): item pages say what Repentance+ changes (quality, charge,
  devil price, pools) for 158 items, imported from both games' files (decision 0006).
- PRs #22 and #23 (merged 2026-11-30): Brimstone's synergy count read from the data, and the 2026-11-29
  handoff with a leaner `CLAUDE.md`. Weekly folds since then are merges of `community/fold-*` branches.

## As of 2026-11-29

- PR #22 (open): two tests read Brimstone's synergy count from the data, not 63; the first fold from the
  button (run 46327073935) failed CI on them and merged nothing.
- PR #21 (merged and live 2026-11-29): a Weekly fold card in `/admin` shows the latest run and starts it now
  through GitHub (decision 0008, point 10; `dev plans/contracts/manual-fold.md`). `GITHUB_FOLD_TOKEN` is set
  on Railway (2026-11-29) and the button started a real run.
- PR #20 (merged and live 2026-11-29): the browser test's synergy count adds the site's live Community ones.
- PR #19 (merged and live 2026-11-29): the game's own facts on item and trinket pages (charge, devil deal
  price, pickups, familiar, unlock) from `items.xml`, and "dmg" written out (`dev plans/contracts/item-facts.md`).
- PR #18 (merged and live 2026-11-29): search by room, quality, type and effect ("angel room", "devil deal",
  "q4", "homing"), pool links on item pages (`dev plans/contracts/search-keywords.md`). Browser only.
- PR #15 (merged and live 2026-11-28): Google Analytics through Tag Manager on production pages, never
  `/admin`; EU/UK/CH consent off by default, ads off everywhere (decision 0009). Verified in Chrome on live.
- PR #14 (merged and live 2026-11-28): the wiki check in `/admin`, the weekly fold, a "New synergy found"
  card per AI find (decision 0008, points 7 to 9; the contract's 2026-11-28 amendment). The owner checks a
  submission against the wiki with one click (the model writes from the wiki pages, never the submitted
  words); every Monday `community-backup.yml` folds the checked live ones into `data/synergies.json`, runs
  the full CI on a branch and merges it into `main` itself. Unchecked ones stay Community. Tests read the
  synergy count from the data. **Proven live** (2026-11-28): four wiki checks from Railway, then the fold
  run by hand (backup, fold, CI, merge, deploy) took the list to 449; PR #17 added two missing full stops.
- PR #13 (merged and live 2026-11-28): the first three Community synergies, checked by hand, in the curated
  list (all three had a claim the wiki contradicts).
- PR #12 (merged and live 2026-11-27): synergy submissions and Community synergies (decision 0008,
  `dev plans/contracts/synergy-submissions.md`): published at `/admin`, live at once from SQLite, marked
  Community, backed up weekly to `backup/community`. The AI read is JSON in sections (a paid live run passed
  on 2026-11-28). The admin login is set on Railway (2026-11-28).

- Web app, API, data pipeline, tests and CI are on `main` (PR #1, merged 2026-11-25). **Live at
  `isaac.toys` with AI on** since 2026-11-26 (Railway; `docs/DEPLOY.md` has the ids; checks 1 to 5 passed,
  apart from check 3's other-network half).
- PR #9 (merged and live 2026-11-26): a browser end-to-end test in CI's `docker` job (`web/e2e/`,
  Playwright), and a footer credit, "Built by CarbonDSP for the TBOI community", linked to carbondsp.com.
- PR #10 (merged and live 2026-11-26): the game data and the libraries load as chunks of their own
  (`web/vite.config.ts`), so no file passes 500 kB and a deploy that changes only the app leaves them
  cached; `npm run bundle:check` holds it in CI. Also the CarbonDSP brandmark in the footer, the reverse
  version for the dark band (decision 0007).
- AI: 10 fresh analyses per visitor per day (`AI_PER_VISITOR_PER_DAY` on Railway, owner, 2026-11-26).
- PR #7 (merged 2026-11-26): a light/dark switch, the logo goes home to an empty builder, an original
  favicon (decision 0005, amended).
- Every synergy checked against the wiki for Repentance (`data/synergy-checks.md`): S and D in PR #2, A, B
  and C in PR #4 (merged 2026-11-25), the first three Community ones in PR #13.
- The Toy Box look (decision 0005, PR #3) is on `main`: light by default, a dark Toy Box by system
  setting or the header switch. See `docs/HANDOFF.md` for what is next.
- PR #5 (merged): CI builds and smoke-tests the Docker image. Transformations follow Repentance with the
  Repentance+ differences marked (decision 0006, PR #6, merged 2026-11-26).
- Owner decisions on record: `docs/decisions/`. Open questions for the owner: `docs/HANDOFF.md`.
