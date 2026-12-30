---
feature: Strategies, for every character on every path
status: done         # merged and live 2026-12-29; §8's picks stand until the owner turns one round
approved: 2026-12-29 (the owner: "Merge when green")
plan: the owner's message of 2026-12-28; decision 0011
pr: 46
---

# Contract: strategies for every character on every path

## 1. Goal
A visitor picks a character and sees how to play them and a way to beat each of the ten paths; or picks a path
and sees how to open it, how its bosses fight, and what each of the 34 characters should do there. 45 new
pages: 1,141 become 1,186.

## 2. Interfaces
**Paths** (the 12 completion marks, by the route that earns them): `moms-heart`, `boss-rush`, `hush`,
`cathedral-and-chest`, `sheol-and-dark-room`, `mega-satan`, `delirium`, `mother`, `the-beast`, `greed-mode`.

**Pages, both sides, checked through parity** (rule 3): `/strategies` (kind `strategies`),
`/strategies/<character>` (kind `strategy`), `/strategies/<path>` (kind `path`). One family: `validate` stops a
path from taking a character's slug. A near-miss (`/Strategies`, `/strategies/azazel/mother`) is a real 404.
- **Hub:** the ten paths, then the characters, then the tainted ones.
- **Character:** in short; what they do well and what to watch; two to four named approaches, each with its
  pickups linked; then all ten paths, each with this character's way through it, its unlocks from
  `achievements.json`, and "Good match" or "Hard going" where the source backs it; the wiki page read.
- **Path:** in short, where it is and its marks; getting there; the fight; what helps, with pickups linked, and what to leave; then a row
  per character with their note, tags and unlocks; the wiki pages read.
- The way in: "Strategies" in the main menu, the home copy's list, `llms.txt`, a link on every character's page.

**Code.** Server: `GameData.paths`, `.strategies`, `.path_by_slug(slug)`, `.path_rewards(character, path)`
→ `[(label, achievement)]`; `strategies_tag(page, data)`. Web: `engine/strategies.ts` (`loadStrategies`,
`readPageStrategies`, `pathRewards`), `hooks/useStrategies.ts`, `pages/StrategyPages.tsx`. The on-demand
pattern of `useDetails` moves to `hooks/onDemand.ts` and both use it.

## 3. Data
- `data/paths.json`, by hand, in the data chunk (titles need it at once): `[{slug, name, place, beat, items,
  trinkets, marks, taintedMark?}]`. `items` and `trinkets` are the path's pictures on the hub. `marks` names what each
  reward is for; a tainted character has one reward for Isaac, ???, Satan and The Lamb together (`taintedMark`), and
  one for Boss Rush and Hush.
- `data/strategies.json`, by hand, loaded on demand in a chunk of its own:
  `{paths: {<slug>: {short, reach[], fight[], tips[], items?, trinkets?, cards?, pills?, avoid?,
  sources[]}}, characters: {<slug>: {short, strengths[], dangers[], approaches: [{name, text, items?, trinkets?,
  cards?, pills?}], paths: {<slug>: text}, suits?, hard?, sources[]}}}`; a source is `{page, revision}`; pickups by
  name, `avoid` by item name; an empty list is left out.
- `data/characters.json` (generated) gains `marks: {<path>: [achievement]}`, read by `build` from each
  achievement's `how`; `build` stops if a base character lacks one of 13 or a tainted one lacks one of 7.
- `validate`: every path and character is there with every field, no pickup is unknown, no text is empty or
  given twice, `suits` and `hard` are paths and do not overlap, every source has a page and revision.

## 4. Files
Above, plus `scripts/gamedata.py`, `data/README.md`, `data/content/pages.json`, `api/app/{gamedata,pages,
server_copy,parity,smoke}.py`, `api/tests/test_strategies.py`, `web/src/{seo.ts,App.tsx}`,
`web/src/styles/components/strategy.css`, `web/{vite.config.ts,scripts/check-bundle.mjs,e2e/site.e2e.ts}`.

## 5. Conventions this follows
Rules 1 to 4; decision 0006 (Repentance; a Repentance+ difference says so); decision 0011 (what may be written);
`layout-polish.md` (`.page`, `Section`, `Entity`); `game-descriptions.md` (on-demand chunk, the page's own block).

**The header, on every page** (seven links since 2026-12-30, with new breakpoints: `mods.md`, "The way in")**.** Six links no longer fit beside the wordmark on a tablet. Below 60rem the menu has a row
of its own, below 42rem two rows of three. While the page scrolls only the menu stays; the wordmark's row scrolls away
and comes back at the top, or when it or the theme switch takes keyboard focus.

## 6. Non-goals
- Strategies sent in by visitors, votes, or reports on them. - The AI. - The numbered challenges, and seeds.
- Win rates or a tier list of characters: no source has them. - Pictures of bosses: no licence (decision 0010).

## 7. Acceptance
- `validate` catches each fault in §3 (a control for each). `build` reproduces the other generated files unchanged.
- API: 45 pages at 200 with one `h1`, a canonical address and breadcrumbs; 1,186 addresses in the sitemap; the copy
  of a character's page holds all ten notes, a path's all 34; the block carries that page's part only.
- Web: the three pages render from the block and from the chunk; parity; `bundle:check` (data under 500 kB,
  strategies alone in its chunk). e2e: a cold open, a move inside the app, the layout test covers the pages.
- The rendered-contrast gate, both themes, 1440 and 390. Live: `app.smoke`.

## 8. Open questions
None. Each is a pick the owner can turn round at the merge:
1. **"Strategies" goes in the main menu**, not only the footer.
2. **"Good match" and "Hard going" are the site's view**, shown only where the wiki's facts back it.
3. **The advice is written for the site from the wiki's facts** (decision 0011), checked against the pages listed, and since
   PR #47 against each pickup's own page. A new pickup is read there, in raw source, before it is listed.
4. **The header's new shape** on phones and tablets (§5).
