# 0010 — Fuller descriptions come from the game's own files; unlock conditions from the wiki, in our words

**Date:** 2026-12-24 · **Status: accepted** (owner, 2026-12-25: "Merge when green"; PR #39 is `ea0eb37`).
The owner asked for both results in chat ("find a way to make
the item descriptions more detailed", "find a way to include a description of how each unlockable is
achieved"). Which sources to use was Claude's choice, built in PR #39, whose description said that merging
it was the owner's yes to this decision. It answers the "text source" question the 2026-12-10
assessment and the 2026-12-16 SEO session left open.

**Decision.**

1. **Descriptions are the game's own lines.** Repentance+ ships `info_display.xml`: for every item, 181
   trinkets, every card and pill, the lines it shows the player, with the condition each line needs (another
   item, a character, a golden trinket, Mom's Box) and each item's Abyss locust and Book of Virtues wisp.
   `import-descriptions` reads it from the mirror the other game facts come from
   (`Derugon/TBoIR-resources`, branch `1.9.7.15.J374`); `build` turns it into `data/details.json`. The
   lines are shown as the game wrote them, under "What the game says", with the version they were read from.
2. **Unlock conditions the game's files don't give are the wiki's facts in this site's words.** The 396
   achievements with no usable note in `achievements.xml` take their condition from the wiki's Achievements
   page (revision 276563, read 2026-12-24), written in the form the checklist already used ("Beat Mother
   with Isaac"), Repentance's condition where the page gives one per version. They live in
   `data/unlock-conditions.json`, edited by hand, with the page and revision.
3. **Nothing is copied from the wiki or from the External Item Descriptions mod.** Wiki prose is CC BY-SA;
   a fact is not prose. The mod's repository has no licence, so its text is not used at all.

**Why.**
- The site already reads the game's files for quality, pools, charges and achievement names (decision 0004),
  so this adds no new kind of source and no new licence. The artwork was already the game's, shown as an
  unofficial fan reference; the description lines are the same kind of thing.
- It is every item at once, the same on both sides (rule 3), and refreshed by one command when the game
  updates. Writing 900 descriptions by hand, or checking 900 AI-written ones against the wiki, is neither.
- The wiki is the only complete record of the conditions, and the site already takes facts from it with the
  page and revision (decision 0006, the synergy checks).

**What the owner should know before saying yes.**
- **The lines are Repentance+'s (1.9.7.15), and the site's base is Repentance (decision 0006).** Where
  Repentance+ changed an item, its line describes the changed item. The section says so ("A number can
  differ in Repentance") and does not mark which lines differ. Switching the base to Repentance+ (the
  assessment's question 2) would remove the caveat.
- **The wording is Nicalis's.** It is short, factual UI text, shown with its source, on an unofficial fan
  site that already shows the game's sprites. If the owner would rather not show the game's wording, the
  fallback is to keep `details.json` out of the pages and use it only as the source to write from.
- **55 items have no general line** (stat-only items the game describes with numbers alone) and 7 trinkets
  have no entry at all. Their pages say what they said before.
- The wiki's conditions were read once. A wrong one is fixed by hand in `unlock-conditions.json`; the
  "This looks wrong" report does not cover unlock rows yet.

**Options that lost.**
- The wiki's descriptions: CC BY-SA text, which would put a share-alike licence on the site's own pages.
- External Item Descriptions' text: no licence in its repository.
- Descriptions written by the AI from the wiki: a paid call per item, and every one would need a check.
- Leaving the 396 rows as "the game's files don't say": honest, but the checklist's point is what to do next.

**Contract:** `dev plans/contracts/game-descriptions.md`.
