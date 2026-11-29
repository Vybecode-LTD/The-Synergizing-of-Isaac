---
feature: Search by room, quality, type and effect
status: approved     # draft → approved → done, or superseded (link the replacement)
approved: 2026-11-29 # the owner chose "search first" from the plan in chat; non-goals 3 to 5 are flagged in the PR
plan: this file (one PR)
pr: 18
---

# Contract: search by room, quality, type and effect

## 1. Goal
A visitor types where an item is found ("angel room", "devil deal", "secret room", "shop"), its quality
("quality 4", "q4") or its type ("active") into any item search, and sees only those items. Other words
still match names, and now also the effect line ("homing"). Each pool on an item page links to that list.

## 2. Interfaces
`web/src/engine/search.ts` (`normalize` and `matchScore` stay as they are; `find` replaces `search`):
- `type QueryFilter = { kind: "pool"; value: string; label: string } | { kind: "quality"; value: number; label: string } | { kind: "type"; value: "active" | "passive"; label: string }`
- `interface ParsedQuery { filters: QueryFilter[]; text: string }`: `text` is what is left, normalized.
- `parseQuery(query: string): ParsedQuery`: whole words, longest phrase first; the last word may end in
  "s"; a "pool", "item" or "items" right after a phrase is dropped.
- `interface Findable { name: string; effect?: string; weight?: number; pools?: readonly string[]; quality?: number; type?: "active" | "passive" }`
- `textScore(text: string, entry: Findable): number`: `matchScore` on the name; else 5 when every word of a
  text of 3 or more letters starts a word of the effect; else 0.
- `queryScore(parsed: ParsedQuery, entry: Findable): number`: filters of one kind are OR'd, kinds are
  AND'd, and an entry without the property (a trinket) fails them (0); then `textScore` when there is text,
  else 1. `matchesQuery(parsed, entry): boolean` is `queryScore > 0`.
- `filterSummary(filters: readonly QueryFilter[]): string`: "found in Angel Room or Devil Room · Quality 4".
- `PHRASES: readonly Phrase[]` (`Phrase = { words: readonly string[]; filter: QueryFilter }`), longest first.
- `find<T extends Findable>(query: string, entries: readonly T[], limit = 8): { results: T[]; total: number; filters: QueryFilter[] }`:
  best first (score, then weight, then shorter name, then name); nothing for an empty query.
- `poolSearch(pool: string): string`: the phrase an item page links with, e.g. `"angel room"`.

Phrases: each pool's label from `POOL_NAMES` (`summary.ts`), normalized, plus `item room` (Treasure Room),
`devil deal`, `angel deal`, `ultra secret`, `gold chest`, `demon beggar`; `quality N` and `qN` (0 to 4);
`active`, `passive`. A test forbids any phrase that would also match an item or trinket name, which is why
"angel", "devil", "secret", "curse" and "treasure" are not phrases on their own.

URLs: `/items?q=<text>` and `/trinkets?q=<text>` fill the box. Typing does not write the address back:
Tag Manager counts history changes as page views (decision 0009), so each letter would be one. Browser only:
the server already answers them as `/items` with the bare canonical. Item pages link pools as
`/items?q=angel+room`.

React: `ItemsPage` and `TrinketsPage` (search box, hint buttons, the count saying which filters apply);
`components/Browse.tsx` adds `useUrlSearch(): [string, (value: string) => void]` and
`SearchHints({ lead, hints, onPick })`; `EntityPicker` uses `find` and, when a filter applies and more match
than fit, ends its list with an option "See all N on the Items page" (N counts the whole roster).

## 3. Data
None. Pools, quality and type are already in `data/items.json`.

## 4. Files
`web/src/engine/search.ts` and `search.test.ts`; `web/src/pages/ItemPages.tsx`, `TrinketPages.tsx`;
`web/src/components/EntityPicker.tsx`, `Browse.tsx`; `web/src/styles/components/browse.css`, `picker.css`,
`controls.css` (`.text-link` loses a button's own padding); `web/src/engine/summary.ts` (`poolNames` goes,
unused); `web/src/app.test.tsx`;
`web/e2e/site.e2e.ts`; `dev plans/contracts/web-app-seams.md` (the `?q=` line); `docs/TESTING.md`.

## 5. Conventions this follows
`CLAUDE.md` rule 4 (tokens, `design:audit`, the rendered-contrast gate); `ToggleGroup` in
`components/Browse.tsx` for OR within a group; the `verify-real-pass` skill.

## 6. Non-goals
1. No new data, and no change to the server or the crawler HTML.
2. Trinkets have no pools in the game, so room phrases filter items only; the Trinkets page says so.
3. No stat phrases ("tears up"): the stat changes recorded are not every stat change, so the list would look complete and not be.
4. No transformation phrases: "guppy" must keep finding Guppy's Head by name.
5. No indexable pool pages ("Every Angel Room item"): a separate decision, with server pages and parity.
6. The Synergies page's search is unchanged.

## 7. Acceptance
- `search.test.ts`: phrases parse, longest first, plurals and "pool"; OR within a kind, AND across; trinkets
  fail pool filters; effect words match below names; no phrase matches a roster name; every pool in
  `items.json` has a phrase.
- `app.test.tsx`: "angel room" on `/items` lists only Angel Room items, and the count says so; a hint button
  fills the box; `/items?q=devil+deal` opens filtered; Brimstone's page links Devil Room to
  `/items?q=devil+room`; the picker lists Angel Room items for "angel room" and links to all of them; the
  Trinkets page explains that rooms are for items.
- `web/e2e/site.e2e.ts`: the same "angel room" search in a real browser.
- Live: `https://isaac.toys/items?q=angel+room` shows 66 of 719 items.

## 8. Open questions
None.

## Changes after approval
- 2026-11-29: typing no longer writes `?q=` into the address, which the plan in chat proposed: Tag Manager
  sends a page view for each history change (decision 0009), so a search would have been logged once per
  letter. The address still fills the box, so pool links and shared links work.
