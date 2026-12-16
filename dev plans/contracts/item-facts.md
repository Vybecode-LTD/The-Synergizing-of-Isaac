---
feature: The game's own facts on item and trinket pages
status: approved     # draft → approved → done, or superseded (link the replacement)
approved: 2026-11-29 # the owner said "Yes, start it" to "the game-file facts and item page layout next"
plan: this file (one PR)
pr: 19
---

# Contract: the game's own facts on item and trinket pages

## 1. Goal
An item page says what the game's files say about the item beyond its effect: how many charges an active
needs (or that it recharges over time), what it costs as a devil deal, the pickups it gives, whether it is a
familiar, and whether it has to be unlocked. A trinket page says whether it has to be unlocked. The effect
line reads "damage", not the tracker's "dmg".

## 2. Interfaces
- `python scripts/gamedata.py import-item-facts <items.xml>`: reads the game's `items.xml` (Repentance
  1.7.9b, the mirror in `data/README.md`) and writes `itemFacts` into `data/sources/game-facts.json`, leaving
  its other keys alone. `extract_item_facts(path: Path) -> dict` does the reading; nothing is executed.
- `build` copies them onto the roster (§3). `validate` names a field of the wrong shape, a devil price on
  an item outside the Devil Room pool, and a Devil Room item without one.
- Shared words: a `facts` block in `data/content/pages.json` (labels and value templates).
- `factLines(record: Item | Trinket, words: FactWords): FactLine[]` in `web/src/engine/summary.ts`
  (`FactLine = { label: string; value: string }`), and `GameData.fact_lines(record) -> list[tuple[str, str]]`
  in `api/app/gamedata.py`: Charge, Devil deal price, Gives, Unlock, in that order, each only when it applies.
- `data/tests/parity.json` gains `facts: [{kind, id, lines: [[label, value], …]}]` for a fixed list in
  `api/app/parity.py`; `web/src/parity.test.ts` checks `factLines` against it.
- `ItemPage` shows the lines in its facts grid before "Counts toward" and "Found in" ("Found in" spans the
  row), and a "Familiar" tag beside "Passive item". `TrinketPage` shows its lines. The server's copy
  (`api/app/server_copy.py`) writes the same lines as sentences.

## 3. Data
| File | Field | Type | Present when | From |
|---|---|---|---|---|
| `items.json` | `charge` | integer ≥ 1, `"timed"`, `"special"` or `"varies"` | an active with `maxcharges` ≥ 1, or `chargetype` timed or special. Charge 0 is left out: the file uses it for single-use items and for items usable at will alike. `"varies"` ("Changes with each use") for the four actives whose wiki infobox says `recharge = … variable`: D infinity, Blank Card, Placebo, Clear Rune (revisions in `scripts/gamedata.py`) | `items.xml`; the wiki for the four |
| `items.json` | `devilPrice` | 1 or 2 | the item is in the Devil Room pool: `devilprice`, else 1 | `items.xml`; the default checked against the wiki's Devil Room (Item Pool), rev 271300: the same 20 items cost 2, the other 74 cost 1 |
| `items.json` | `pickups` | `{bombs?, keys?, coins?}`, integers ≥ 1 | `items.xml` has them | `items.xml` |
| `items.json` | `familiar` | `true` | the entry is a `<familiar>` | `items.xml` |
| `items.json`, `trinkets.json` | `unlock` | `true` | the entry has an `achievement` | `items.xml` |
| `items.json`, `trinkets.json` | `effect` | string | as now, with "dmg"/"Dmg" written out | tracker |

## 4. Files
`scripts/gamedata.py`; `data/sources/game-facts.json`, `data/items.json`, `data/trinkets.json`, `data/meta.json`;
`data/content/pages.json`; `data/README.md`; `api/app/gamedata.py`, `server_copy.py`, `parity.py`;
`api/tests/test_item_facts.py`, `test_pages.py`; `data/tests/parity.json`; `web/src/engine/types.ts`,
`summary.ts` and its test; `web/src/components/Browse.tsx` (`FactRow`); `web/src/pages/ItemPages.tsx`, `TrinketPages.tsx`;
`web/src/styles/components/detail.css`; `web/src/app.test.tsx`, `parity.test.ts`; `web/public/og.png` only if
the counts change (they don't).

## 5. Conventions this follows
`CLAUDE.md` rules 1 to 4 (generated data, a source per fact, both sides the same, tokens only); the
`transformationNames` / `transformation_names` pair and its parity cases; `data/README.md`'s source table.

## 6. Non-goals
1. No shop prices: the file sets one for 14 actives and the default is not documented.
2. No seconds for timed charges: `maxcharges` is a cooldown in frames, and the documentation gives no rate.
3. No meaning for charge 0, no "how to unlock" (not in the files), no item tags (Tainted Lost, Greed Mode).
4. No new wording for effects beyond "dmg": written descriptions from the wiki are a separate decision.
5. Pools stay out of the server's copy, as now.

## 7. Acceptance
- `api/tests/test_item_facts.py`: extraction from a small `items.xml` (each charge kind, devil price set and
  unset, pickups, familiar, achievement, a trinket); `build` gives devil prices to Devil Room items only;
  `validate` names each bad shape; "dmg" becomes "damage" and "Dmg" "Damage", nothing else.
- Parity: The D6 (6 charges), The Candle (timed), Isaac's Tears (special), Brimstone (2 hearts), a 1-heart
  devil item, Mr. Mega (5 bombs, unlock), Skeleton Key (99 keys), a familiar, Swallowed Penny (unlock), and a
  pickup with no facts.
- `app.test.tsx`: The D6's page reads "Charge 6 charges"; Brimstone's "Devil deal price 2 heart containers";
  a familiar shows its tag; a trinket shows "Unlock".
- `test_pages.py`: Brimstone's server copy has "Devil deal price: 2 heart containers."
- Rendered contrast on `/items/the-d6`, `/items/brimstone`, a familiar and `/trinkets/swallowed-penny`, light
  and dark, 1440 and 390. Live: The D6's page shows its charge.

## 8. Open questions
None.

## Changes after approval
- 2026-11-29 (CodeRabbit on PR #19): D infinity, Blank Card, Placebo and Clear Rune say "Changes with each
  use" instead of the file's 2 or 4, since their recharge changes with what they last used (the wiki's
  infoboxes; a search of all item infoboxes found exactly these four). `validate` also rejects an explicit
  null and a devil price of `true` or `1.0`.
- 2026-12-16 (PR #35): item and trinket pages also give their ID ("Item ID: 118."), on both sides, and a page
  with no known synergies is titled and described by these facts (`dev plans/seo-2026-12-16.md`).
