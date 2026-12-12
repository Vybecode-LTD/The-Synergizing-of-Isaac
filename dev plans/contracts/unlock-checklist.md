---
feature: Unlock checklist
status: done         # built in PR #31; merged and live 2026-12-12 (`05a0047`), checked live
approved: 2026-12-11 # the assessment's #6, checklist half, which needs no owner decision; the owner said "Go ahead and start number 6"
plan: this file (one PR); dev plans/assessment-2026-12-10-whats-next.md (#6)
pr: 31
---

# Contract: the unlock checklist

## 1. Goal
A visitor ticks off the achievements they have earned on `/unlocks`, kept in their browser, and sees what each
unlocks and, where the game's files say, how to earn it. Item, trinket and character pages say which
achievement unlocks them, with the same tick box. Once the visitor has ticked anything, the builder marks
what is still locked, and the checklist suggests what is worth unlocking next: the locked items and trinkets
in the most curated synergies. The Steam import is the second half of #6 and waits for the owner (§6).

## 2. Interfaces
- Public URL `/unlocks`, page kind `unlocks` (template in `data/content/pages.json`; values `{n}` all
  achievements, `{base}` Repentance's, `{how}` those with a condition). Each row has the anchor
  `#achievement-<id>`. Footer, sitemap, breadcrumbs and `llms.txt` learn it, as #25's pages did.
- Data rule, one per side, checked through parity: `unlockLine(n, achievementById, words)` in
  `web/src/engine/summary.ts` and `GameData.unlock_line(n)` in `api/app/gamedata.py`, used by
  `factLines`/`fact_lines`: "Unlock: Beat Chest with Cain (achievement 75)", or "Unlock: Achievement 410 (the
  game’s files don’t say how to earn it)". Characters get the same line. The groups are `unlockGroups` and
  `GameData.unlock_groups`, also checked through parity. The server copy of `/unlocks` lists every achievement
  grouped as the browser does.
- Browser store, `web/src/hooks/useUnlocks.ts`: key `isaac-toys:unlocks:v1`, a JSON array of achievement ids,
  kept only if they are in `achievements.json`. `useUnlocks()` → `{ have: ReadonlySet<number>, started:
  boolean, toggle(id: number): void, setAll(ids: number[]): void }`, one shared store
  (`useSyncExternalStore`), updated across tabs by the `storage` event. When storage is full or blocked,
  ticks still work for the visit, unsaved. `started` is true once any id is ticked. `isLocked(unlock: number | undefined, unlocks)` is false when nothing needs unlocking or nothing
  is started.
- React: `UnlocksPage` (`web/src/pages/UnlocksPage.tsx`): the progress count, filter (All, Still locked,
  Unlocked), groups Characters, Items, Trinkets, Everything else, Tick all, and Untick all behind the site's
  `Dialog`, and "Worth unlocking next" (`worthUnlocking(have, data)` in `web/src/engine/unlocks.ts`: up to
  ten locked items and trinkets, most curated synergies first, then name). `UnlockToggle` on item, trinket
  and character pages. A `Locked` badge (`Badges.tsx`) in the builder's search results, "one more pickup"
  suggestions and character picker, only when `started`.

## 3. Data
- `data/sources/game-facts.json` `achievements`: `{ source, achievements: { "<id>": { name, how? } } }`
  from Repentance's `achievements.xml`, and `plus.achievements` for ids only Repentance+ has (638 to 641).
  `name`: `steam_name`, else the first quoted name in `text`, else `text`. `how`: the comment just above the
  entry, minus a trailing "(old name = new name)" note. Section notes are not conditions and are dropped:
  "Afterbirth+", "Afterbirth+ Booster #1" to "#5", "Repentance", "it's a secret...". A condition the
  wiki's Achievements page contradicts is left out, not guessed (`HOW_UNCONFIRMED`, with the revision).
- `items.json`, `trinkets.json`: `unlock` becomes the achievement id (was `true`); `characters.json` gains
  `unlock` from `players.xml`. New generated `data/achievements.json`: `[{ id, name, how?, plus?: true,
  items?: [ids], trinkets?: [ids], characters?: [slugs] }]` by id. `validate` checks both directions agree.
- `data/tests/parity.json` gains `/unlocks`, and its item, trinket and character pages show the new line.

## 4. Files
`scripts/gamedata.py` (+ `api/tests/test_achievements.py`), `data/` as above, `data/README.md`,
`data/content/pages.json`; web: `engine/types.ts`, `engine/data.ts`, `engine/summary.ts`, `engine/unlocks.ts`,
`hooks/useUnlocks.ts`, `pages/UnlocksPage.tsx`, the item, trinket and character pages, `seo.ts`, `App.tsx`,
the builder's picker and suggestions, each with tests; API: `gamedata.py`, `pages.py`, `server_copy.py`,
`tests/`; `e2e/site.e2e.ts`; `dev plans/contracts/web-app-seams.md`.

## 5. Conventions this follows
`CLAUDE.md` rules 1 to 4; the pool pages (`dev plans/contracts/pool-and-transformation-pages.md`) for a new
page on both sides; `useCustomSynergies.ts` for sanitising what storage holds.

## 6. Non-goals
- The Steam import (#6's second half): it waits for the owner's answer on a key or the keyless page.
- Conditions for the 396 achievements shown without one (366 the game's files don't describe, 30 the wiki
  contradicts): where they come from is the owner's
  text-source question. Those rows say so; nothing is filled in from memory.
- "What to unlock next" per character: the files name the character for the first 13 characters only.
- Pages for what the site has no pages for (cards, runes, pills, challenges, babies, floors): named only.
- Any server storage: the checklist never leaves the browser.

## 7. Acceptance
- `api/tests/test_achievements.py`: names and conditions read from a sample file, section notes and the "(= )"
  note dropped, Plus-only ids marked; `validate` fails when an item's `unlock` and the achievement's list
  disagree.
- Web: `unlocks.test.ts` (ranking, `isLocked`), `useUnlocks.test.tsx` (sanitising, shared state, the
  `storage` event), `UnlocksPage` tests (tick, filter, Tick all, Untick all asks first, counts), badges only
  once started; parity for `/unlocks` and the new lines. API: `/unlocks` copy, sitemap, a real 404 nowhere.
- `e2e`: tick an achievement on `/unlocks`, see it on its item's page and as no longer locked in the builder.
- Live after the merge: `/unlocks` answers 200 with the list in its HTML; `SITE=https://isaac.toys npm run e2e`.

## 8. Open questions
None for this half. The owner's text-source answer decides whether the other conditions are filled in.

## Changes after approval
- 2026-12-11, while building: the tests are in `api/tests/test_achievements.py` (the API's suite already
  imports `scripts/gamedata.py`). Names: 34 the file gives as an old name or a sentence take the wiki's
  (`NAME_FROM_WIKI`, rev 276012). Conditions: today's names replace old ones (`HOW_RENAMES`), and notes that
  only name the unlock ("(Steven)", "unlocks Percs/Overdose") are dropped. 245 conditions agree with the
  wiki and are shown; 30 are left out. The Unlock line reads "Achievement 410 (the game's files don't say how
  to earn it)". The detail pages' link reads "Open the unlocks checklist", so it differs from the footer's.
  The page kind's values are `{achievements}`, `{achievementsBase}` and `{achievementsHow}`, site values on
  both sides, not `{n}`, `{base}`, `{how}`.
- 2026-12-12, Codex on PR #31: when storage refuses a write, the ticks stay in memory for the visit
  (storage replaces them only when it changes: another tab, a clear). Following a "Worth unlocking next"
  link under the Unlocked filter switches to All first, so the row it points at is there.
