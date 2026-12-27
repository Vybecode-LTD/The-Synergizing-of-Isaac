---
feature: One layout for every page
status: done         # draft → approved → done, or superseded (link the replacement)
approved: 2026-12-27 # the owner set the ideas list aside and asked for the polish; the rules below are the build's
plan: the owner's words, 2026-12-27
pr: 45               # merged and live 2026-12-27
---

# Contract: one layout for every page

## 1. Goal
"There are a lot of places where there isn't clear and uniform spacing, defined sections, etc and I'd like
everything formatted nicely." The owner's example: an item page's Abyss locust, which "could have a little
icon of a locust to the left and overall just be formatted better". Every public page follows the rules
below. No page's words, title, address or data change, so the server's copy and `parity.json` don't either.

## 2. The rules
1. **Parts of a page.** `.page` spaces its parts by `--space-block`. What belongs together (the breadcrumb and
   the title; a search tray, its count and its list) sits in one `.page__group` and stays close.
2. **A section** is `Section` (`components/Section.tsx`): a heading, an optional line under it, an optional
   count or tally at its right. Each one after the first part of its page starts with a rule, with the same
   space above it as below. The builder's results follow the same rule. A painted panel (the AI read) has no rule.
3. **Facts are one panel**, a row to a fact, label left and value right, with a hairline between rows.
4. **What the game says is one panel**: the lines that always hold, then a card for each condition with its
   picture at the left, then where the lines come from.
5. **Rows of tiles fill their row**: related pickups 3 across on a phone and 6 on a desk, pools 2 and 6,
   transformations 2 and 5, "One pickup away" 2, 3 and 6.
6. **Cards in a row end level**: a synergy card's links sit at its foot.
7. **Search boxes and filters sit in the tray**; a box on its own fills it.
8. **The picture on a detail page** starts level with the name, and on a phone sits beside it.
9. **On a phone the menu shows all five pages** at 360 and 390 (it hid "Synergies" off the edge), and a name with
   a word longer than nine letters is set smaller, so no name of the 1,088 is cut mid-word.
10. **The footer links every list page**: pools, transformations, cards and runes, pills, the unlocks checklist, about.

## 3. Pictures
`notePicture` (`engine/note-picture.ts`) says which picture a condition gets: the character it names, the
item or trinket it names, the trinket itself on gold when golden, the pickup itself for another copy, the pill
for a horse pill, a coin for Greed Mode. A test holds it to every label in `data/details.json`. The locust,
the wisp and the coin are drawn for the site by `dev plans/tools/draw_pocket_art.py`, as decision 0010 and the
cards contract ask, and packed after the cards in the `pocket` sheet (`web/sprite-config.json`, `pictures`).
They are decorative: the words beside them say everything.

## 4. Proof
Unit tests for `notePicture` and the markup it feeds; four browser tests (`web/e2e/site.e2e.ts`: rule 2 on nine
pages at both widths, the two pictures, the phone menu), each seen failing on the old live layout; the
rendered-contrast gate, light and dark, at 1440 and 390; before and after pictures of every kind of page at both
widths. Results: `docs/TESTING.md`, the PR #45 entries. `/admin` was left as it is: only the owner sees it.
