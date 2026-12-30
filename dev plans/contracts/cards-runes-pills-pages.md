---
feature: A page for every card, rune and pill
status: done         # draft → approved → done, or superseded (link the replacement)
approved: 2026-12-25 # the owner chose the idea, then "Pictures first": §8's picks, and 4 the other way
plan: dev plans/ideas-2026-12-24.md ("Cheap wins from what PR #39 added": cards, runes and pills)
pr: 44               # merged 2026-12-26 as fdf56b7; proven on the live site (docs/TESTING.md)
---

# Contract: a page for every card, rune and pill

## 1. Goal
A visitor can look up any of the game's 97 cards and runes and its 50 pills: what it does in the game's own
lines, what changes with Tarot Cloth, Blank Card, Clear Rune, Placebo or PhD, and how it is unlocked. Two list
pages hold them. Today the lines are imported (PR #39) and shown nowhere. 149 new pages: 992 become 1,141.

## 2. Interfaces
**Import** (`scripts/gamedata.py`, `import-game-files`): also reads `pocketitems.xml` and `stringtable.sta`
from the mirror that gives the lines (`Derugon/TBoIR-resources`, branch `1.9.7.15.J374`, folder `resources`)
into `sources/game-facts.json`, new key `pocket`: `{source, cards: {id: {name, quote, type, unlock?}},
pills: {id: {name, quote?, unlock?}}}`. `name` and `quote` are the English strings of the file's `name` and
`description` keys (`#THE_FOOL_NAME` is "0 - The Fool", `#THE_FOOL_DESCRIPTION` "Where journey begins");
`type` is the file's own; `unlock` is its `achievement`. Only those facts are stored, not the files.
Measured on the mirror on 2026-12-25 (`pocket_probe.py`, not kept): the ids equal the imported lines' ids
(97 and 50); no name is missing; types tarot 22, `tarot_reverse` 22, suit 10, special 12, object 3, rune 28
(11 `rune` elements, Hagalaz to Rune Shard, and 17 `card` elements, Soul of Isaac to Soul of Jacob and
Esau); every card has a quote and one pill has; 56 `card` elements, 10 `rune` elements and 8 pills have an
achievement.

**Pictures come first** (§8, 4). Before any page is built, the build looks for the game's pocket-item art
under a licence the site can use, as `data/sources/TRACKER-LICENSE.txt` covers the item sprites: the
tracker's repository, then the mirror, then the wiki's file pages read in Chrome for their licence line.
A source is usable only if its licence is written down and allows it; the game's own art taken from the
files with no licence is not one. Found: the sprites join `data/sprites/cards` and `data/sprites/pills`
with their licence beside the tracker's, `npm run sprites` packs them, and every row and page shows one.
Not found: the build stops and tells the owner what it looked at, before it builds text-only pages.

**Build** (generated, rule 1): `data/cards.json` `[{id, name, slug, type, quote, unlock?}]` and
`data/pills.json` `[{id, name, slug, quote?, unlock?}]`, in id order. `data/details.json` gains `cards` and
`pills`, `{id: {lines, notes?}}`, made by `build_details` with the words it has: "With Tarot Cloth",
"With Blank Card" (its "Recharge 2"), "With Tarot Cloth and The Left Hand", "As Keeper or Tainted Keeper".
One new word, `details.horse` = "horse pill", for a pill line with `tag` 1; a `tag` 2 line is the ordinary
case and goes in `lines`.
- **Slugs:** `slugify(name)` after dropping a tarot numeral ("0 - ", "XXI - "), so `/cards/the-fool`. The 22
  reversed tarot cards slug like their upright ones: they end `-reversed`. Three pills by hand: "Infested!"
  is `infested`, "Infested?" `infested-question`, and "???" `question-marks` (`slugify` gives `blue-baby`,
  the character). Any other clash or an empty slug stops the build.
- **One card's two lines carry `tag` 1** (id 15, "Spawns a devil beggar"), which the file uses for golden
  trinkets and horse pills. The build reads that card's wiki page in Chrome: if it names the case, the lines
  get the site's own label for it; if not, they are left out and `data/README.md` says so (rule 2).

**Pages, both sides, checked through parity** (rule 3):
- URLs `/cards`, `/cards/<slug>` (97, runes and soul stones included), `/pills`, `/pills/<slug>` (50). A
  near-miss (`/Cards`, `/cards/the-fool/x`, `/runes`) is a real 404.
- `data/content/pages.json`: kinds `cards`, `card`, `pills`, `pill` (`titles`, `description`, `h1`, `lede`;
  each first title fits 60 characters; counts `{cards}` and `{pills}` come from the data chunk, so both
  sides have them before the details arrive). `cardTypes`, the site's words for the file's types: tarot
  "Tarot card", `tarot_reverse` "Reversed tarot card", suit "Playing card", special "Special card", rune
  "Rune", object "Object". `copy.cardsLink` "Cards and runes", `copy.pillsLink` "Pills".
- A card or pill page: the name as the game writes it (a reversed card's title adds "(reversed)"), its
  type, the quote, "What the game says" (`GameWords`, with the source note), how to unlock it (`unlock_line`
  and `unlockLine`, as item pages), a link to each item its notes name, and "More tarot cards" (and so on):
  six neighbours by `related`, every link returned.
- A list page: the count, a `SearchField` that narrows by name or line (browser only), `/cards` in sections
  by type in the order above, each row the name linked to its page and its lines.
- `GameData.cards`, `.pills`, `.card_groups()` and the same in `web/src/engine/data.ts` and `browse.ts`.
- Server: `LISTS`, `all_paths`, `render_copy`, `_trail` (Builder › Cards and runes › 0 - The Fool),
  `site_values`, `llms_txt` and the home copy's list of links learn the four kinds. `details_tag` sends a
  page its own entry, and a list page every entry's `lines`, each with its `data-path`.
- The way in: the footer in `App.tsx` beside "Item pools", the home copy's list, and a "Cards and runes" or
  "Pills" link on the page of every item a card's or pill's notes name (found from the data, not listed by
  hand: today Blank Card, Tarot Cloth, Clear Rune, Placebo, PhD, False PHD, Midas Touch).

## 3. Data
New generated files `data/cards.json` and `data/pills.json`; `details.json` and `sources/game-facts.json`
grow; `data/tests/parity.json` gains the four kinds. `validate` fails if the pocket ids and the lines' ids
differ, on a slug clash, or on an `unlock` that `achievements.json` lacks. No table, no API shape.

## 4. Files
`scripts/gamedata.py`, `data/README.md`, `data/content/pages.json`. API: `gamedata.py`, `pages.py`,
`server_copy.py`, `parity.py`, `tests/test_pocket_pages.py` (new), `tests/test_details.py`. Web:
`engine/data.ts`, `engine/details.ts`, `engine/browse.ts`, `seo.ts`, `pages/PocketPages.tsx` (new, with its
test), `pages/ItemPages.tsx`, `App.tsx`, `styles/components/browse.css`, `e2e/site.e2e.ts`. Docs:
`contracts/web-app-seams.md` (URLs), `docs/TESTING.md`, `CLAUDE.md` (rule 1's list), `docs/HANDOFF.md`.

## 5. Conventions this follows
`CLAUDE.md` rules 1 to 4; decision 0010 (the game's own text, shown as written with its version);
`contracts/game-descriptions.md` (conditions, the chunk, the block); `contracts/game-lines-and-lookups.md`
(list pages, `.game-lines`, `.name-link`, `data-path`); `contracts/pool-and-transformation-pages.md`;
`dev plans/seo-2026-12-16.md` (titles, links that are returned, no page with a single link to it); the
`verify-real-pass` skill (the rendered-contrast gate, both themes, with a narrowed filter on the lists).

## 6. Non-goals
- Pocket items in the builder, synergies that name a card or pill, and the AI prompt.
- Pictures from a source with no written licence, and pill colours as pictures (below).
- Pill colours (the game deals them anew each run) and the file's `class` of a pill ("1+", "3-"): nothing
  the site holds says what the values mean.
- What differs in Repentance without the plus, and names in the string table's other languages.
- A link from an `/unlocks` row to the card or pill it unlocks; "This looks wrong" on an unlock row;
  "Locked? Here is the run". Each is small and comes next with its own lines in a contract.
- Cards and pills in the `/items` search or the builder's box.

## 7. Acceptance
- `scripts`: the import reproduces today's `game-facts.json` byte for byte apart from `pocket`; `validate`
  catches each fault in §3 (a control for each).
- `api/tests/test_pocket_pages.py`: each kind has one `h1`, a canonical URL, valid JSON-LD and breadcrumbs;
  the sitemap has 1,141 addresses and `llms.txt` lists the two lists; the copy of `/cards` has 97 rows and
  `/pills` 50, counted from the data; a card page says its notes under their labels; the block carries that
  page's part only; near-misses are 404; every neighbour link is returned.
- Web: `PocketPages.test.tsx` (heading, sections, rows, filter, a horse-pill note, the unlock line, the
  item links), `details.test.ts`, `parity.test.ts`. `npm run bundle:check`: the data chunk stays under
  500 kB (425.1 kB today) and the lines stay in the details chunk.
- `e2e`: `/cards` paints its rows before the chunk arrives and the filter narrows them; a card page reached
  by a link inside the app shows its lines.
- Design: `design:audit` and `check_roles.py` clean; the contrast gate on both lists and one page of each.
- Live: `app.smoke`; `seo_crawl.py` shows 1,141 pages at 200, no duplicate title or description, none with
  a single link to it. Sending the new addresses to IndexNow needs the owner's OK.

## 8. Open questions
Answered 2026-12-25 ("Pictures first"): picks 1, 2, 3 and 5 stand as written; 4 went the other way.
1. **One family of addresses, `/cards/<slug>`, for all 97**, as the game's file has them, with "Rune" in the
   title and a Runes section on the list. The other way: `/runes` and `/runes/<slug>` for the 28 (a player
   types "rune"; it costs a third list page and a fifth and sixth kind).
2. **Names as the game writes them** ("0 - The Fool", "0 - The Fool?"), addresses without the numeral, a
   reversed card ending `-reversed`. The other way: the numeral in the address too (`/cards/0-the-fool`).
3. **Show the pickup quote** ("Where journey begins"). It is the game's own text from the same file set, so
   decision 0010 covers it. The other way: lines only.
4. **Pictures first** (the owner's answer; my pick was none in the first version). The build looks for the
   game's pocket-item art under a licence the site can use before it builds a page, and asks again if
   there is none (§2).
5. **The footer and the item pages are the way in**, not the top menu.

## Changes after approval

### 2026-12-25: the picture search (§2) found no licence that covers the art

Asked of the owner before anything else was built; the answer is in the next section.

- **The tracker's repository** (`Rchardon/RebirthItemTracker`, BSD-2-Clause): no card, rune or pill picture
  among its 2,852 paths.
- **The mirror** (`Derugon/TBoIR-resources`, branch `1.9.7.15.J374`): has the art (`gfx/ui/ui_cardfronts.png`,
  `gfx/ui/ui_cardspills.png`, `gfx/items/pick ups/pickup_soulstones.png`) and an Unlicense file on `master`.
  The Unlicense gives up its author's own copyright, and the README says the files are the game's
  resources, so it does not license Nicalis's art.
- **The wiki** (read in Chrome): the file pages of Holy Card, 0 - The Fool, Black Rune and Soul of Isaac carry
  the "game" notice: Nicalis or Edmund McMillen hold the copyright. It grants nothing. The wiki's copyright
  page was not read (a Cloudflare check came up).
- One web search found no Nicalis fan-content policy; GitHub searches found no other licensed set.
- **No source can give a pill its own picture:** the art is per colour, and the game deals the colours anew
  each run (§6). "Every row and page shows one" (§2) cannot hold for the 50 pills with the game's art.
- The tracker's BSD licence has the same gap for the item sprites: `data/README.md` already says the artwork
  is the game's, used as an unofficial fan reference.

### 2026-12-26: "Draw our own", and what changed while building

1. **The owner chose our own pictures** ("Draw our own", over the mirror's art or none): eight, one per type of
   card and one for the pill, drawn by `dev plans/tools/draw_pocket_art.py` into `data/sprites/pocket/`. They
   are not copies of the game's art. `npm run sprites` packs them as `pocket.webp`, in the order `cardTypes`
   names the types, the pill last.
2. **Soul stones are a type of their own** (`soul`): `/cards` has 11 runes and 17 soul stones, not 28 runes.
   `cardTypes` entries are `{one, many, title}`.
3. **Card 15's two `tag` 1 lines are "In Greed Mode"**: Temperance's wiki page, read in Chrome 2026-12-26. That
   mark on any other card stops the build.
4. **`cards.json` and `pills.json` also carry `items` and `trinkets`**, the pickups their lines name, so both
   sides have the links and the descriptions without the details chunk. The label is "Works with", and two
   trinkets have it too: The Left Hand (cards) and Safety Scissors (pills).
5. **Experimental Pill's "With PhD"** is worked out: the file only says which of its lines an item takes away.
6. Two conditions read "With Tarot Cloth and with The Left Hand", the words the site already had.
7. "? Card" is `/cards/question-mark-card`: its name leaves `slugify` nothing to tell it by.
8. Neighbours run round the list (`around`, both sides), so every link is returned at the ends too. The three
   objects have two each.
9. A list row stands without its lines: if the chunk never arrives, `/cards` still links all 97.

### 2026-12-30: a picture for each (decision 0012)

The eight pictures by type became one per card, rune, soul stone and pill, still drawn for the site:
`dev plans/tools/draw_own_art.py` into `data/sprites/own/`, packed as `own.webp` (point 1 above names the old files).
Every pill keeps one capsule and has a symbol for what it does, because its colours change with every run.
