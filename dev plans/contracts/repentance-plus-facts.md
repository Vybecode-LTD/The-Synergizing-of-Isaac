---
feature: What Repentance+ changed, on item pages
status: done         # built in PR #24; merged and live 2026-12-11 (`1a36da2`), checked live
approved: 2026-12-10 # the owner said "Yes, start there" to the small fixes, Repentance+ facts and category pages
plan: dev plans/assessment-2026-12-10-whats-next.md (#2)
pr: 24
---

# Contract: what Repentance+ changed, on item pages

## 1. Goal
An item whose quality, item pools, charge or devil deal price is different in Repentance+ says so on its
page: "In Repentance+: Quality 2; also found in Key Master". Repentance stays the base the site shows,
as decision 0006 has it for transformations ("Repentance, flag the + difference"). The facts behind both come
from the game's own files through one repeatable command, instead of the one-off extraction made in the
first session.

## 2. Interfaces
- `python scripts/gamedata.py import-game-files --repentance <dir> --repentance-label <text> --plus <dir>
  --plus-label <text>`: reads `items_metadata.xml`, `itempools.xml`, `players.xml` and `items.xml` from
  Repentance's folder and all but `players.xml` from Repentance+'s, and writes `game-facts.json` (§3).
  New readers, each `(path: Path) -> dict`: `extract_quality`, `extract_pools`, `extract_players`, beside
  `extract_item_facts`; `read_game_xml(path) -> Element` is shared. Nothing in the files is executed.
- `build` writes `plus` onto each item that differs (§3). It **stops** if Repentance+ changes a fact it has
  no words for (pickups, familiar, unlock), rather than dropping it silently.
- `validate` names a `plus` of the wrong shape, an empty one, and a pool name it does not know.
- `factLines(record, words)` in `web/src/engine/summary.ts` and `GameData.fact_lines(record)` in
  `api/app/gamedata.py` end with one more line when `plus` is set: label `facts.plus` ("In Repentance+"),
  the value the differences in this order, joined by "; ": quality, charge, devil deal price, pools added,
  pools removed.
- Pool names move to one copy, `poolNames` in `data/content/pages.json`. `POOL_NAMES` in `summary.ts`
  reads it, and so does the server.
- `data/tests/parity.json` gains Dry Baby, Void, Ocular Rift, Portable Slot and The Bean in `facts`; Brother
  Bobby and Skeleton Key, already there, gain the line.

## 3. Data
`data/sources/game-facts.json` gains `plus: {source, quality: {items, trinkets}, pools, itemFacts: {items,
trinkets}}`. `quality`, `pools`, `players` and `itemFacts` keep their shape and, from the same 1.7.9b files,
their exact content (the import was checked against them byte for byte).

`data/items.json`, on items that differ only: `plus?: { quality?: 0-4; charge?: number | "timed" |
"special" | "varies"; devilPrice?: 1 | 2; poolsAdded?: string[]; poolsRemoved?: string[] }`. `devilPrice`
follows the rule `build` already applies (set for Devil Room items only), using Repentance+'s pools. It is
written only when Repentance+ has a price that differs from Repentance's. Greed Mode pools stay out, as now.

`data/meta.json` `gameVersion`: "Repentance 1.7.9b; Repentance+ 1.9.7.15".

## 4. Files
`scripts/gamedata.py`; `data/sources/game-facts.json`, `data/items.json`, `data/meta.json`;
`data/content/pages.json` (`facts.plus*` words, `poolNames`), `data/content/about.json` (sources line);
`web/src/engine/types.ts`, `summary.ts`; `api/app/gamedata.py`, `api/app/parity.py`,
`data/tests/parity.json`; `data/README.md`; tests in `api/tests/test_item_facts.py`,
`web/src/engine/summary.test.ts`.

## 5. Conventions this follows
`CLAUDE.md` rules 1 to 3; `dev plans/contracts/item-facts.md` (the same pipeline, the same fact lines);
decision 0004 (facts from the game's files, no text copied); decision 0006 (Repentance base, Repentance+
flagged).

## 6. Non-goals
- Starting items from Repentance+'s `players.xml`. It drops Cain's, Eve's and Samson's items, which the game
  now grants in code, so the file is not the game there. Starting items stay on 1.7.9b.
- Changing the site's base to Repentance+ (quality filters, "q4" search, "Found in" all stay Repentance).
- Tags, and trinkets (Repentance+ changes no trinket fact or quality).
- A Repentance+ fact the wiki contradicts: left out (`PLUS_UNCONFIRMED`), as Mega Bean's charge is.
- Changes made in code rather than in the files (Jar of Wisps' fixed charge, Abyss's locusts, stat
  changes): these need the wiki and words, the open description-source question.

## 7. Acceptance
- `api/tests/test_item_facts.py`: each extractor on a small file; `import_game_files` writes both games and
  keeps nothing stale; `build` writes `plus` only where something differs, puts the devil price on
  Repentance+'s Devil Room items only, and stops on a difference it cannot show; `validate` names each bad
  `plus`.
- `web/src/engine/summary.test.ts`: the line's order and words, and no line without `plus`.
- `parity.test.ts` and `test_pages`: both sides write the same line for the items in §2, which between them
  use every part of it.
- Positive control, recorded in the PR: the import on the 1.7.9b files reproduces today's `quality`,
  `pools`, `players` and `itemFacts` exactly.
- The wiki's patch pages after 1.9.7.15 (1.9.7.16 to 1.9.7.20), read in Chrome, change no quality, pool,
  charge or price; otherwise this says which.
- Live: `/items/dry-baby` says it joins the Devil Room in Repentance+, in the browser and in the server's
  copy.

## 8. Open questions
None blocking. For later: now that Repentance+ is the full release and the only console version, should
the site's base switch to it?

## Changes after approval
