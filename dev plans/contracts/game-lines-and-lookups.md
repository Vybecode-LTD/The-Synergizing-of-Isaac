---
feature: The game's lines in the builder and the search, and three lookup pages
status: done         # draft → approved → done, or superseded (link the replacement)
approved: 2026-12-25 # the owner chose "Cheap wins bundle", then "Approve, one PR" with the answers in §8
plan: dev plans/ideas-2026-12-24.md ("Cheap wins from what PR #39 added": the first, third and fourth)
pr: 41               # merged 2026-12-25 as cdbb578; proven on the live site (docs/TESTING.md)
---

# Contract: the game's lines in the builder and the search, and three lookup pages

## 1. Goal
Three things from `data/details.json` (PR #39), in one PR:
- **A. The builder says what the game says.** A pickup's own description lines show in the search box's
  rows, on the cards of "Which should I take?" and in a list under the shelf. Today those places show the
  tracker's one short line, or nothing. The short line stays where the game has no line.
- **B. Search by what a pickup does.** "flight", "homing" or "black heart" in any item or trinket search
  also finds the pickups whose game lines say so ("flight": 16 items; the short line alone finds 9).
- **C. Three pages people search for:** every Abyss locust (718 items), every Book of Virtues wisp (166
  active items) and Birthright for every character (34).

## 2. Interfaces
**A and B are browser only.** The server, its crawler copy and the AI prompt do not change for them.
- `useDetails(wanted = true): Details | null` (`web/src/hooks/useDetails.ts`): fetches the chunk only once
  `wanted` is true, so an empty builder loads nothing more than today. Asked for by: `EntityPicker` from its
  first focus; `ChoiceCard` when a card is drawn; `BuildWords` when opened; `ItemsPage` and `TrinketsPage`
  from the first letter in the search box (a `?q=` link included).
- `web/src/engine/search.ts`: `Findable` gains `lines?: readonly string[]`. `textScore` keeps the name and
  short-line scores and adds: 3 when the text has 3 letters or more and every word of it starts a word of
  `lines`. So the order is name, then short line, then the game's lines.
  `matchedFirst(text: string, lines: readonly string[]): string[]`: the lines, with the first one in which
  a word of the text starts a word moved to the front.
- `web/src/engine/details.ts`: `searchLines(details: Details | null, kind: "item" | "trinket", id: number):
  readonly string[]`: the pickup's `lines` and nothing else (no notes, no Abyss, no wisp).
- `EntityPicker`: a row's second line is `matchedFirst(text, lines).join(" · ")` when the pickup has lines,
  else the short line as today. Still one line with an ellipsis, so no row changes height.
- `ChoiceCard` (`Choices.tsx`): the game's `lines` as a list (`choice__lines`) in place of the short line;
  the short line when there are none or the chunk has not come.
- `BuildWords({ build }: { build: Build })`, new, `web/src/components/builder/BuildWords.tsx`, under
  `BuildShelf` in `BuilderPage` when the shelf has a pickup: a button "What each one does"
  (`aria-expanded`, closed on every visit) and, open, every pickup in shelf order: sprite, name linked to its
  page, its lines (else its short line, else `fallbacks.itemEffect` or `trinketEffect`). See §8, 1.

**C, both sides, checked through parity:**
- URLs `/abyss-locusts`, `/book-of-virtues-wisps`, `/birthright` (§8, 2). Page kinds `abyssLocusts`,
  `virtuesWisps`, `birthright` in `data/content/pages.json` (`titles`, `description`, `h1`, `lede`); new
  values `{locusts}` and `{wisps}` (row counts) beside `{characters}` and `{version}`. Each first title fits
  60 characters. An address near them (`/Birthright`, `/birthright/isaac`) is a real 404.
- `detailRows(details, data, part: "abyss" | "wisp"): { id: number; lines: string[] }[]` in `details.ts` and
  `GameData.detail_rows(part)`: the items that have that part, by name (code-point order, as `pool_list`
  compares names). `birthrightRows(details, data): { slug: string; lines: string[] }[]` and
  `GameData.birthright_rows()`: in `characters.json` order.
- React: `AbyssLocustsPage`, `VirtuesWispsPage`, `BirthrightPage` in `web/src/pages/LookupPages.tsx`, routes
  in `App.tsx`. Each has `PageHead`, a `Breadcrumb` (Items, Items, Characters), a `SearchField` that narrows
  the rows by name or line (`normalize`; browser only), the count, the rows (sprite or portrait, name
  linked to its page, lines) and the `details.source` note.
- Server: `LISTS`, `all_paths`, `render_copy`, `_trail` (Builder › Items › Abyss locusts; Builder ›
  Characters › Birthright), `site_values` and `llms_txt` learn the three kinds. Every row is in the crawler
  copy.
- First paint: `details_tag` sends these pages their own part (every item's `abyss`, or `wisp`, or the whole
  `birthright` map; measured 38 kB, 15 kB and 4 kB before compression). Every block now says which page it
  was sent for: `<script type="application/json" id="page-details" data-path="/abyss-locusts">`, and
  `readPageDetails()` ignores a block whose `data-path` is not `location.pathname`, so a page reached by a
  link inside the app never paints part of an entry.
- Links, both sides: the "Abyss locust" and "Book of Virtues wisp" labels on item pages and "Birthright" on
  character pages go to the list pages (PR #39 sent them to the item's own page); each list's lede links
  its item. No footer or menu entry: the labels on 718, 166 and 34 pages are the way in.

## 3. Data
None changes. `data/tests/parity.json` gains the three paths, `detailRows` for both parts and
`birthrightRows`.

## 4. Files
Web: `hooks/useDetails.ts`, `engine/search.ts`, `engine/details.ts`, `components/EntityPicker.tsx`,
`components/GameWords.tsx`, `components/builder/Choices.tsx`, `components/builder/BuildWords.tsx` (new),
`pages/BuilderPage.tsx`, `pages/ItemPages.tsx`, `pages/TrinketPages.tsx`, `pages/LookupPages.tsx` (new),
`App.tsx`, `seo.ts`, `styles/components/builder.css`, `detail.css` or `browse.css`, a test beside each, and
`e2e/site.e2e.ts`. API: `gamedata.py`, `pages.py`, `server_copy.py`, `parity.py`, `tests/test_pages.py`,
`tests/test_details.py`. `data/content/pages.json`, `data/tests/parity.json`. Docs:
`dev plans/contracts/web-app-seams.md` (URLs, the block), `docs/TESTING.md`, `CLAUDE.md`, `docs/HANDOFF.md`.

## 5. Conventions this follows
`CLAUDE.md` rules 2 to 5; `contracts/game-descriptions.md` (the chunk, the block, decision 0010);
`contracts/search-keywords.md` (`find`, scores); `contracts/pool-and-transformation-pages.md` (list pages on
both sides); `dev plans/seo-2026-12-16.md` and `C:\DEV\SEO_OPTIMIZATION.md` (titles, links that are
returned); the `verify-real-pass` skill (the rendered-contrast gate, both themes).

## 6. Non-goals
- The game's lines in the AI prompt: it changes what a paid call sends, so it needs its own OK.
- Pages for cards, runes and pills; "This looks wrong" on an unlock row; "Locked? Here is the run".
- Conditional lines ("With another copy", "As Keeper"), Abyss and wisp lines in the search, the rows or the
  cards: the pickup's page has them.
- The short line on item and trinket pages, the tiles of `/items`, the suggestions and the synergy cards.
- New hint buttons, the Synergies page's search, any search on the server.
- Grouping or sorting the lists, or explaining the game's locust and wisp shorthand ("x1 locust 2x Isaac's
  damage") beyond its own words.
- Remembering whether the list under the shelf is open.

## 7. Acceptance
- `search.test.ts`: a lines match scores below a short-line match and both below a name; every item whose
  lines have a word starting "flight" is found; under 3 letters matches no lines; `matchedFirst`.
- `details.test.ts`: `searchLines`, `detailRows`, `birthrightRows`; a block sent for another path is ignored.
- `app.test.tsx` and component tests: the picker asks for the chunk on focus, not before; a row found by its
  lines shows the line that matched; without the chunk the picker works as today; a choice card lists the
  game's lines, or the short line; `BuildWords` opens, lists the shelf in order and closes; each list page
  renders its heading, rows, count and filter; the three labels link to the lists.
- `api/tests`: each kind has one `h1`, a canonical URL, valid JSON-LD and breadcrumbs; the sitemap and
  `llms.txt` list the three; the crawler copy has a row per entry (counted from the data); the block carries
  that page's part only, with its `data-path`; a near-miss address is a 404.
- Parity for §3. `npm run bundle:check` holds: no new data module, the details chunk still not preloaded.
- `e2e`: `/abyss-locusts` paints its rows before the chunk arrives and the filter narrows them; in the
  builder "flight" finds a pickup by its lines; with a remembered build and two remembered choices, the
  shelf and the search box do not move when the chunk arrives.
- Design: `design:audit` and `check_roles.py` clean; the rendered-contrast gate on the builder (list open, a
  choice card) and the three pages, both themes. On the long lists, with the filter narrowed first:
  `--hover-every-state` does not finish on hundreds of rows (handoff, Warnings).
- Live: the three URLs answer 200 with their rows in the server's copy; `app.smoke`; `seo_crawl.py` shows
  992 pages at 200 (989 today) and none of the new ones with a single link to it.

## 8. Open questions
Answered 2026-12-25:
1. **The shelf: a list under it, closed until pressed.** Lost: the first line inside each tile (tiles are
   narrow, the shelf would double in height and jump when the lines arrive); leaving the shelf alone.
2. **The three URLs: `/abyss-locusts`, `/book-of-virtues-wisps`, `/birthright`.** Lost: `/locusts` and
   `/wisps` (they don't name the item); addresses under `/items/…` and `/characters/…` (a new routing shape).

Still open, for after the deploy: may `app.indexnow` send the three new URLs to Bing?

## Changes after approval
Built 2026-12-25 on `feat/game-lines-and-lookups`. What differs from the text above, and why:
1. **No `{locusts}`, `{wisps}` or `{version}` in a title or description** (§2, C). The app fills its head tags
   before the chunk arrives, so it does not have those counts; the two sides could not agree. The titles use
   `{characters}` and `{domain}` only ("Every Abyss Locust…", "All Book of Virtues Wisps…", "All 34
   Birthright Effects…"). The count is on the page ("718 items") and in the crawler copy. `site_values` is
   unchanged.
2. **The lede does not link the item; a line under it does**: "More about Abyss" (`copy.lookupMore` in
   `pages.json`), on both sides. The lede stays plain text, as every other page's.
3. **Shared classes, not `choice__lines`**: `.game-lines` (a list of the game's lines) and `.name-link` (a
   pickup's name as a link) in `controls.css`, used by the choice card, the list under the shelf and the
   three pages. `browse.css` has the pages' rows (`.lookup`), `builder.css` the list under the shelf.
4. **`readPageDetails(doc, path)`** takes the path (default `location.pathname`, a trailing slash ignored). A
   block with no `data-path` is still read, so a page cached before this ships still paints its lines.
5. **`useDetails` shares one copy** (`useSyncExternalStore`): whichever part of a page asks for the chunk,
   every part that reads the details has them when it arrives. A card, a search box and the list under the
   shelf never disagree.
6. **Parity stores ids, not lines**: `detailRows` is `{abyss: [item ids], wisp: [item ids]}` and
   `birthrightRows` a list of slugs, in page order. The lines themselves are already compared per pickup
   (`details`, `birthright`), so the snapshot grew by 971 lines, not 40 kB.
7. **The browser test for "flight" runs on `/items`**, where every match shows. The builder's box shows 8
   rows and the pickups whose short line says "flight" fill them, so there the test types words only the
   game's lines answer ("invulnerable dashing", A Pony).
8. **A new API test file**, `api/tests/test_lookup_pages.py`, beside the two §4 names; and
   `web/src/components/builder/BuildWords.test.tsx` holds the builder's tests (list, box, choice card).
9. **Known gap:** if the chunk cannot be fetched and the page was reached by a link inside the app (so no
   block came with it), a list page shows its heading, lede and filter with no rows and no message, the
   same way an item page then has no "What the game says". The offline worker stores the chunk, so this
   needs a first visit that loses its connection mid-way.
