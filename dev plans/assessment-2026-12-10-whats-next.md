# What would make isaac.toys a better Isaac resource — assessment, 2026-12-10

Written at the start of the eleventh session, from `main` `e7bd5a4` (live: 719 items, 188 trinkets,
34 characters, 472 curated synergies, 6 Community). Nothing here is built yet. Each item that touches a
seam needs its contract first (`C:\DEV\_templates\feature-CONTRACT.md`).

## The short version

Nobody else checks a whole build for synergies. The survey below found only a two-item lookup. That
is isaac.toys' core, and it is still unclaimed. The site's weak spots are **depth**: most pages have
nothing beyond a one-line effect. It is also **dated**: its facts are from game version 1.7.9b, while
Repentance+ is at 1.9.7.20. And it has little **reach**: almost all its traffic is crawlers. Repentance+
reached PS5, Xbox Series and Switch 2 on 2026-11-19, so new players have arrived, and console players
have none of the PC mods that explain items in the game.

The best next moves, in order:

1. **Fill the synergy gaps** that leave 71% of item pages, nearly every trinket page and half the
   character pages empty.
2. **Bring the facts up to Repentance+.** The same mirror we import from has the 1.9.7.x files.
3. **Category, item-pool and transformation pages** ("books" alone is about 8,100 searches a month),
   mostly from data already in the repo.
4. **Character pages done properly** (base stats, Birthright, unlock). They lead to
5. **a stat calculator** in the builder: final damage and tears, not "+0.7 damage".
6. **An unlock tracker**, the need players have built the most tools for. Tie it to the builder.

## What the evidence says

### Coverage (counted from `data/` today)

| Measure | Value | What it means |
|---|---|---|
| Items in at least one synergy | 206 of 719 (29%) | 513 item pages show no synergies at all |
| Quality 4 items with none | 8 of 40 | Abyss, Spindown Dice, Flip, D infinity, The Wafer, Mom's Shovel, both Broken Shovel pieces |
| Quality 3 items with none | 115 of 184 | The Sad Onion, Transcendence, Pentagram, The Mark, Skeleton Key, Steven, … |
| Trinkets in at least one synergy | 7 of 188 | Trinket pages are effectively a name and a line |
| Characters with a character-only synergy | 16 of 34 | 18 character pages show none |
| Items with an empty effect line | 46 | Pure stat items: the page says nothing in words |
| Synergy shape | 432 pairs, 18 triples, 2 larger | Rated S 44, A 206, B 174, C 31, D 17 |
| Character facts | Starting items only | No base stats, Birthright, unlock, or code-granted items. Isaac's page opens with "No items listed in the game's character table" |
| Game version of the facts | 1.7.9b (Repentance) | Repentance+ changed charges, pools and items since (below) |

### Traffic (Railway HTTP logs, 2026-12-03 to 12-10)

- About 5,400 requests to `/items/*`, 300 to `/characters/*`, 4,150 to `/`. The list pages get far
  fewer: `/items` 177, `/trinkets` 52, `/characters` 34, `/synergies` 17. Item pages get thirty times
  the traffic of the list that links to them, so most of those hits are crawlers reading the server
  copy, not people browsing.
- **25 AI analyses in the week.** Real use is small; the site has not found its audience yet.
- The only 404 worth fixing is `/favicon.ico`. The site serves `favicon.svg`, but browsers and crawlers
  still ask for the `.ico`. The rest are bots probing for WordPress, app-links and `ads.txt`.
- Page titles already match the top searches ("All 719 Binding of Isaac Repentance Items").

### What players use elsewhere

A research pass on 2026-12-10 (web search; Reddit was out of reach, so demand is inferred from Steam
threads, app listings and the tools players built). Sources are listed at the end of this section.

| Resource | What players value | Weak spots |
|---|---|---|
| tboi.com (platinumgod.co.uk redirects there) | One cheat sheet per version: ID, quality, pool, recharge, unlock; Bag of Crafting and transformation pages | No synergies; one huge page; no sign of Repentance+ |
| bindingofisaacrebirth.wiki.gg | The deepest source: synergies on each item's page, a page per patch | No synergy list across items; the old Fandom wiki still ranks |
| isaacguru.com | Game-file data with filters by pool, quality, tag, transformation; consumables, machines, challenges, curses, mods; targets 1.9.7.19 | Says outright that it lists no regular synergies |
| thebindingofisaacrebirth.wiki (new, 2026) | A two-item "Synergy Lookup", a completion tracker | Thin and possibly templated; the tool page 404'd |
| bamboogaming.net, xPheRe tracker (itch.io) | Completion trackers for all 34 characters and the 637 achievements | Progress entered by hand; nothing reads a save or Steam |
| External Item Descriptions mod; the game's own descriptions | Item text inside the game. The built-in option unlocks after beating Mom and only covers items seen once | PC only (the mod) |
| Guide+ (iOS, $9.99, 5.0 from 1.3K ratings); Android apps | Offline, Repentance+ toggle, camera recognition, collection tracking, Steam sync | Paid or Android-only; synergies handed off to the wiki |

**What players keep asking for** (frequency inferred from how many tools and threads exist):

1. Unlock and completion tracking, and "what to unlock next" (high: at least five separate trackers).
2. Bag of Crafting recipes (high: many calculators, with repeated complaints they are wrong on Repentance+).
3. "What does this item do?" during a run (high; partly met in the game since 1.9.7.13, not on console mods).
4. Synergies without digging item by item (medium: "mostly incomplete or outdated" lists, per a Steam thread).
5. Rankings that reflect Repentance+ (medium: the ones that rank are from 2021 or fan-made tier lists).
6. Machines and consumables ("isaac confessional" is one of isaacguru's top five search terms).

No evidence of demand for co-op tools.

**Repentance+ since 1.7.9b** (the wiki's patch pages): 1.9.7.9 (Feb 2025) capped Eden's Blessing, reworked
Berkano, gave Abyss new synergies. 1.9.7.11 (May 2025) fixed Delirious and Jar of Wisps at 12 charges and
nerfed some Abyss locusts. 1.9.7.13 (Sep 2025) added the Necromancer transformation (already in
`transformations.json` as Repentance+). It also buffed 2Spooky, Mega Blast and Blood Rights, nerfed
Revelation, and put Dry Baby in the Devil pool. 1.9.7.16 and later are online play, cross-play and fixes.
1.9.7.19 (2026-11-19) was the full release, with consoles the same day; the press release claims 150,000
daily PC players in 2026. No new DLC has been announced.

**Search demand** (third-party estimates that disagree by about three times): tboi.com's top searches are
"binding of isaac items" (~12,100 a month), "books tboi" (~8,100) and its own brand names. Visitors to
tboi.com and isaacguru come largely from outside the US and UK: Germany 13%, Poland 10%, Spain, Korea,
Mexico, Brazil. No volume data was found for "synergies", "tier list", "unlocks" or "transformations".

**Data source for Repentance+:** `Derugon/TBoIR-resources` (Unlicense), the mirror `game-facts.json`
already comes from, has branches up to **1.9.7.15.J374**. Per the patch notes above, the patches after it
changed no balance, but check that before relying on it.

**Sources** (read 2026-12-10): [tboi.com](https://tboi.com/) ·
[isaacguru about](https://isaacguru.com/about) ·
[thebindingofisaacrebirth.wiki](https://thebindingofisaacrebirth.wiki/) ·
[bamboogaming tracker](https://www.bamboogaming.net/the-binding-of-isaac/completion-tracker) ·
[xPheRe tracker](https://xphere.itch.io/tboi-tracker) ·
[Guide+ on the App Store](https://apps.apple.com/app/id955289220) ·
[EID changelog](https://steamcommunity.com/sharedfiles/filedetails/changelog/836319872) ·
[Steam thread on synergy lists](https://steamcommunity.com/app/250900/discussions/0/4030221636415065362) ·
[wiki: Repentance+](https://bindingofisaacrebirth.wiki.gg/wiki/Repentance%2B),
[V1.9.7.9](https://bindingofisaacrebirth.wiki.gg/wiki/V1.9.7.9),
[V1.9.7.11](https://bindingofisaacrebirth.wiki.gg/wiki/V1.9.7.11),
[V1.9.7.13](https://bindingofisaacrebirth.wiki.gg/wiki/V1.9.7.13),
[V1.9.7.19](https://bindingofisaacrebirth.wiki.gg/wiki/V1.9.7.19) ·
[console launch (Gematsu)](https://www.gematsu.com/2026/08/the-binding-of-isaac-repentance-online-launches-november-19-for-ps5-xbox-series-and-switch-2) ·
[Semrush: tboi.com](https://www.semrush.com/website/tboi.com/overview/) ·
[Similarweb: tboi.com](https://www.similarweb.com/website/tboi.com/),
[isaacguru.com](https://www.similarweb.com/website/isaacguru.com/).
The patch facts were read by the research pass, not checked line by line: check each against its patch
page before it becomes data.

## Recommendations, ranked

Effort: **S** one PR; **M** a contract and one or two PRs; **L** several sessions or a new data source.

| # | What | Why it matters | Effort | Needs from the owner |
|---|---|---|---|---|
| 1 | **Synergy coverage drive**, in batches: the Q4 and Q3 items above first (Abyss, which Repentance+ changed, among them). Then trinkets, then a Birthright synergy for every character | The one thing no other site does. Every batch also deepens pages crawlers already visit | M per batch of ~50, ongoing | A wiki-check budget per batch |
| 2 | **Repentance+ facts**: re-import quality, pools, charges and item facts from the mirror's 1.9.7.15 branch. Mark what differs from Repentance, as transformations already do (decision 0006) | Players, now including console players, are on Repentance+. Stale charges and pools cost trust | M | None; same source and licence as today |
| 3 | **Category, item-pool and transformation pages**: books and other tags from `items.xml`, the 24 pools, the 15 transformations | New crawlable pages for proven searches, from data in the repo (tags are a small import) | S–M | None (new public URLs: update `contracts/web-app-seams.md`) |
| 4 | **Character pages done properly**: base stats, Birthright effect, unlock (and the tainted one), starting health, the items the game grants in code | The thinnest pages on the site; base stats are what #5 needs | M | The text-source decision |
| 5 | **Stat calculator** in the builder: final damage, tears per second, range, speed, shot speed, luck from base stats and every item's flat and multiplier changes, with the tears cap and the game's formulas | The most practical answer a build planner can give, and no competitor's is build-aware | M–L, after #4 | None beyond #4 |
| 6 | **Unlock tracker**: a checklist kept in the browser first, then an import from a public Steam profile. The builder marks locked items, and suggests "what to unlock next" for a character | The need players have built the most tools for; none reads Steam or ties unlocks to builds | M, then M | For the import: a Steam Web API key as a Railway variable, or the keyless public page; a visitor's Steam ID handled in memory, never stored |
| 7 | **"Which should I take?"**: pick two to four candidate pickups (a devil deal, a choice pedestal) and see, against the current build, the synergies each adds, the transformation progress, the stat change | The moment a player actually opens a companion mid-run. Runs on the existing engine | S–M | None |
| 8 | **Installable offline app** (PWA). The data is already bundled, so a service worker can run the site on a phone beside the TV with no signal | Console players have no mods; this is their item lookup | S–M | None. Cache versioned by build so a fold reaches it |
| 9 | **Fuller item and trinket descriptions**, and words for the 46 stat-only items | "What does X do?" is a top need, and the console audience can't install EID | L | Still open: our own words from the wiki, the wiki's text under CC BY-SA with credit, or AI drafts you check |
| 10 | **"This looks wrong" on every synergy**, into the `/admin` inbox (no free text reaches the AI, rule 5) | Accuracy is the edge; players are the best checkers | S–M | None |
| 11 | **Share picture per build**: a build link shows its character and items in Discord and Reddit previews | Builds are what players share; every link shows the same card today | M | Pillow as a new server dependency |
| 12 | **Cards, runes, soul stones, pills and machines** as pages, and pocket items in the builder | The other half of what a player holds; proven searches ("confessional") | L | The text-source decision, extended to them |
| 13 | **Bag of Crafting calculator that is right on Repentance+** | High demand, and the existing calculators are distrusted | L, spike first | OK for a feasibility spike: the recipe logic and its licence |
| 14 | **Item names in other languages**, from the game's own localisation | A large share of Isaac's audience reads German, Polish, Spanish, Korean or Portuguese | L | Later |

### Small fixes found along the way (S, fold into the next PR)

- Serve `/favicon.ico` (404s from browsers and crawlers every day).
- Isaac's character page opens with "No items listed in the game's character table": reword, or list the
  code-granted items (D6 after its unlock) as part of #4.
- Two items carry DLC "Unknown".
- Google Search Console: if the site is not verified there, verify it and submit the sitemap. Its query
  report is the best evidence of what to write next. **Owner's account.**

## Not recommended

- **Modded items** (Fiend Folio, Epiphany and the like): no stable source, and a different audience.
- **Co-op tools:** no evidence anyone wants them.
- **Accounts or comments:** moderation the site has no one for. Feedback (#10) goes to the inbox instead.
- **Free text to the AI** in any feature above: rule 5 holds.
- **Bosses and challenges** for now: the wiki and isaacguru cover them, and they don't feed the builder.

## Suggested order

1. The small fixes, **#2** and **#3**: data and pages, no new decisions. Each is a PR.
2. **#7** and **#8** together: the experience during a run, for the new console players.
3. **#6** (the checklist first, the Steam import once you approve the key).
4. You pick the text source; then **#4**, then **#5**. **#1** runs one batch alongside every session from
   the start.
5. **#10**, **#11**, then the large bets **#12**, **#13**, **#14**, once the above shows whether people stay.

## Decisions for the owner

1. Where fuller text comes from (descriptions, character pages, consumables): our own words from the wiki,
   the wiki's text under CC BY-SA with credit, or AI drafts you check?
2. A budget for wiki checks in the coverage drive (each check is a paid model call).
3. Steam import for the unlock tracker: a Steam Web API key on Railway, or the keyless public page?
4. Pillow as a server dependency for share pictures?
5. A feasibility spike for a Repentance+ Bag of Crafting calculator?
6. Is isaac.toys verified in Google Search Console, and can a session read its query report?
