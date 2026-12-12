---
feature: Item-pool and transformation pages
status: done         # built in PR #25; merged and live 2026-12-11 (`51551ac`), checked live
approved: 2026-12-10 # the owner said "Yes, start there" to the small fixes, Repentance+ facts and category pages
plan: dev plans/assessment-2026-12-10-whats-next.md (#3)
pr: 25
---

# Contract: item-pool and transformation pages

## 1. Goal
A visitor (or a search engine) can open one page per item pool ("Devil Room items") and one per
transformation ("Guppy: every item that counts"). Each lists the items in it, Repentance first, with what
Repentance+ adds or removes marked, as decision 0006 has it. Item pages link their pools to these pages.
The data is already in the repo: `pools` on items, `plus` (PR #24) and `data/transformations.json`. In the
game, transformations are counted by the same tags as item categories (book, mushroom, fly…), so the
transformation pages also cover searches like "books".

## 2. Interfaces
- Public URLs: `/pools`, `/pools/<slug>`, `/transformations`, `/transformations/<slug>`. A pool's slug comes
  from its name in `poolNames` (`devil-room`, `moms-chest`): lower case, apostrophes dropped, other runs of
  non-letters a hyphen. A transformation's slug is its `id` in `transformations.json`. An unknown slug is a
  real 404 on both sides.
- Page kinds `pools`, `pool`, `transformations`, `transformation`: templates in `data/content/pages.json`.
  Values: `{name}`, `{n}` (Repentance count), `{needs}`, `{versionLead}` (empty, or "Repentance+ only. " for
  Necromancer), `{pools}` and `{transformations}` (site counts).
- Shared rules, one per side, checked through parity:
  - `poolSlug(name)` and `poolList(data)` in `web/src/engine/browse.ts`, and `pool_slug` and
    `GameData.pool_list()` in `api/app/gamedata.py`. A pool is `{ id, slug, name, items, plusAdded,
    plusRemoved }`, its items in Repentance ordered by quality (highest first), then name, and the pools in
    `poolNames` order.
  - `transformationMembers(t, data)` and `GameData.transformation_members(t)`: its items and trinkets, each
    marked Repentance+ only where it is.
- React: `PoolsPage`, `PoolPage` (`web/src/pages/PoolPages.tsx`), `TransformationsPage`,
  `TransformationPage` (`web/src/pages/TransformationPages.tsx`); routes in `App.tsx`; footer links to both
  lists. `ItemPage`'s "Found in" links go to `/pools/<slug>`, not to a search.
- Server: `describe`, `all_paths` (sitemap), `render_copy`, breadcrumbs and `llms.txt` learn the four kinds.

## 3. Data
None changes. `data/tests/parity.json` gains `/pools`, `/pools/devil-room`, `/pools/moms-chest`,
`/transformations`, `/transformations/guppy`, `/transformations/necromancer`.

## 4. Files
`data/content/pages.json`; `web/src/engine/browse.ts` (+ test), `web/src/seo.ts`, `web/src/App.tsx`,
`web/src/pages/PoolPages.tsx`, `TransformationPages.tsx` (+ tests), `ItemPages.tsx`; `api/app/gamedata.py`,
`pages.py`, `server_copy.py`, `parity.py`; tests in `api/tests/test_pages.py`, `web/src/app.test.tsx`,
`web/e2e/site.e2e.ts`; `dev plans/contracts/web-app-seams.md` (URL list).

## 5. Conventions this follows
`CLAUDE.md` rules 3 and 4; the list-and-detail pattern of `CharacterPages.tsx`; `server-copy-for-crawlers`
(real head tags, words and 404s for every public URL).

## 6. Non-goals
- What a transformation does, or any other new text: that waits on the description-source decision.
  Each transformation page links its wiki page and revision as the source of its list.
- Tag pages beyond transformations (food, batteries…), Greed Mode pools, pool weights.
- Devil prices or quality filters on the pool pages.
- New main-menu entries: the menu is already full on a phone; the lists are linked from the footer, the
  item pages and the sitemap.

## 7. Acceptance
- `web/src/engine/browse.test.ts`: slugs are unique and match the server's; every pool in the data has a
  page; Repentance+ additions and removals come from `plus`; members are marked.
- `web/src/app.test.tsx`: each page renders its heading, its items and its marks; an unknown slug is the
  404 page; an item's "Found in" link opens its pool page.
- `api/tests/test_pages.py`: each kind has one `h1`, a canonical URL, valid JSON-LD, breadcrumbs, and a
  real 404 for an unknown slug; the sitemap lists every pool and transformation.
- Parity: the six paths in §3.
- `web/e2e/site.e2e.ts`: from Brimstone's page, "Devil Room" opens `/pools/devil-room` with every item in
  the pool.
- Live: `/pools/devil-room` and `/transformations/bookworm` answer 200 with their lists in the server's copy.

## 8. Open questions
None.

## Changes after approval
- Titles: the first of each list fits 60 characters ("Devil Room Items: Binding of Isaac Repentance"); the
  transformation description names Repentance only in the title, so Necromancer's does not contradict itself.
- The server's copy of an item page now lists "Found in" with links, as the app does, and "Counts toward"
  links each transformation on both sides.
- Folded in from the assessment's small fixes: `/favicon.ico` redirects to `/favicon.svg`; a character with no
  starting items reads "The game's own character table gives no starting items."
- Parity also carries every pool's lists and every transformation's members, not only the six pages.
- A transformation whose list is shorter than what it needs (Stompy: 2 items, and One Makes You Larger pills
  make up the rest) reads "3 in all, from 2 and more" and "To transform, pick up 3 in all: these 2 count, and
  so do the pickups noted below." (Codex review, PR #25). `/transformations/stompy` joins parity.
