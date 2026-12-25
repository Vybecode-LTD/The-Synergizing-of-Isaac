---
feature: The game's own descriptions, and how to earn every unlock
status: done         # built in PR #39; merged and live 2026-12-25 (`ea0eb37`), checked live
approved: 2026-12-24 # the owner asked for both in chat ("find a way to make the item descriptions more detailed", "find a way to include a description of how each unlockable is achieved"); the sources below are this session's choice, for the owner to confirm at the merge (decision 0010)
plan: this file (one PR); dev plans/assessment-2026-12-10-whats-next.md (#9, and #4's Birthright line)
pr: 39
---

# Contract: the game's own descriptions, and how to earn every unlock

## 1. Goal
Every item and trinket page says what the game itself says about the pickup: the description lines
Repentance+ shows in its item-info screen, the lines that change with another item, a character, a golden
trinket or Mom's Box, the locust Abyss makes of it and its Book of Virtues wisp. Character pages say what
Birthright does for that character. Every achievement says how to earn it (641 of 641, was 245), so every
Unlock line and every row of `/unlocks` does.

## 2. Interfaces
- Generated `data/details.json`: `{ source, version, items: { "<id>": Detail }, trinkets: { "<id>": Detail },
  birthright: { "<character slug>": [line] } }`. `Detail = { lines?: [text], notes?: [{ label, lines }],
  abyss?: [text], wisp?: [text] }`, each part only when it has lines. Labels are ready to print.
  A label joins what must all hold with "and" ("Golden and with Mom's Box"). Conditions that say the
  same lines share one label, joined with "or" ("Golden or with Mom's Box"), with ", or both" when the
  third is the first two together, and with "; or" once one of them has an "and" of its own.
- One rule per side, checked through parity: `detailTexts(detail, words)` in `web/src/engine/details.ts`
  and `GameData.detail_texts(kind, id)` in `api/app/gamedata.py`: the detail as plain lines, in order
  `lines`, then each note as "Label: line", then "Abyss locust: line", then "Book of Virtues wisp: line".
  `birthrightLines(slug)` / `GameData.birthright_lines(slug)` for characters.
- The browser loads `details.json` in a chunk of its own, on demand (`loadDetails()`, `useDetails()`): the
  data chunk stays under 500 kB. The offline worker stores the chunk with the rest. The server copy has the
  lines in the HTML.
- So that nothing moves when the chunk arrives, the server sends a page's own entry with it: `<script
  type="application/json" id="page-details">` in the head (`server_copy.details_tag`), in `details.json`'s
  own shape with only that page's item, trinket or character in it. `readPageDetails()` reads it for the
  first paint; anything not that shape is ignored. A page with no lines of its own gets no block.
- Words: the `details` block of `data/content/pages.json` (heading, source note, and the label words `build`
  writes into `details.json`; `validate` fails when the two disagree).
- `data/achievements.json`: every entry has `how`. Nothing else about it changes.

## 3. Data
- `data/sources/game-descriptions.json`: `{ source, items, trinkets, cards, pills }`, each `{ "<id>":
  [{ text, items?, notItems?, trinkets?, notTrinkets?, players?, notPlayers?, tag? }] }`, read by
  `python scripts/gamedata.py import-descriptions <info_display.xml> --label <mirror and version>` (and by
  `import-game-files`) from Repentance+'s `info_display.xml` (same mirror as `game-facts.json`, branch
  `1.9.7.15.J374`). Colour markup dropped; a line that is markup alone dropped. Cards and pills are stored
  for the pages they don't have yet, and not built.
- How a condition is said: `tag` 1 is golden (trinkets); an item list is all needed ("with A and B"), the
  item itself is "with another copy"; a character list is alternatives ("as A or B"), other forms counted as
  the character. A "not" condition and `tag` 2 are the ordinary case: their lines are the base. Abyss (706)
  and Book of Virtues (584) alone are the `abyss` and `wisp` parts. Anything else stops the build.
- `data/unlock-conditions.json`, edited by hand: `{ source, conditions: { "<achievement id>": words } }` for
  the 396 achievements the game's files don't describe (366) or describe wrongly (30, `HOW_UNCONFIRMED`):
  the facts on the wiki's Achievements page (rev 276563, read 2026-12-24) in the site's words, Repentance's
  condition where the page gives one per version. `build` stops if a number here already has the game's own.
- `validate`: every achievement has `how`; `details.json` equals a rebuild.

## 4. Files
`scripts/gamedata.py`, `data/` as above, `data/README.md`, `data/content/pages.json`; web:
`engine/details.ts`, `hooks/useDetails.ts`, `components/GameWords.tsx`, the item, trinket and character
pages, `vite.config.ts`, `scripts/check-bundle.mjs`, tests for each; API: `gamedata.py`, `server_copy.py`,
`main.py` (the block), `parity.py`, `tests/test_details.py`; `e2e/site.e2e.ts`; `docs/decisions/0010`;
`data/content/about.json` (where the lines and conditions come from).

## 5. Conventions this follows
`CLAUDE.md` rules 1 to 4; `contracts/item-facts.md` (the game's files as a source, both sides, parity);
`contracts/unlock-checklist.md` (the Unlock line).

## 6. Non-goals
- Pages for cards, runes and pills, and pocket items in the builder (the assessment's #12): their lines are
  imported and wait.
- Rewriting the game's lines, or marking which numbers differ in Repentance: the section says the lines are
  Repentance+'s.
- Translating the lines, or the game's other languages.
- Conditions per platform or per older version of the game, beyond what a row already says.

## 7. Acceptance
- `api/tests/test_details.py`: lines, notes, golden and Mom's Box labels, Abyss and wisp parts, Birthright,
  markup dropped, an unknown attribute and a golden item line stop the import or build; `validate` fails on
  a hand-edited `details.json` and on an achievement without `how`; a condition for an achievement the
  files already describe stops the build.
- Web: `details.test.ts`, `GameWords` on the item, trinket and character pages; `bundle:check` holds with
  the new chunk; parity for sample details and Birthright lines.
- API: the server copy of an item, a trinket and a character page has the lines.
- The block: an item, a trinket and a character page carry their own entry and no other; a page without
  lines carries none; text in a line cannot close the element; the app paints from it before the chunk
  arrives, and still when the chunk never does.
- `e2e`: an item page fetches the chunk and shows a line from the game and its Abyss locust, a trinket page
  its golden line, a character page its Birthright line; offline, the chunk comes from the worker's store.
- The older tests of "the game's files don't say" now take the words away to reach that fallback: no
  shipped achievement is without them.
