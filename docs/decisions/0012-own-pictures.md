# 0012 — Every card, pill, room, boss and challenge gets a picture the site drew

**Date:** 2026-12-30 · **Status: accepted** (the owner, 2026-12-30: "nah let's just draw some really nice original art", when offered
that or a letter to Nicalis asking for the real pictures).

**The ask.** The owner asked for the game's real pictures of the cards, pills and dice, and official pictures of
the bosses, rooms and challenges in the guides.

**Decision.**
1. **The game's art is not taken from its files.** It is Nicalis's and Edmund McMillen's, and the search for PR #44
   found no licence that lets the site publish it (`dev plans/contracts/cards-runes-pills-pages.md`, "Changes after
   approval"). Owning the game does not give one.
2. **Each page gets an original picture instead:** 97 cards, runes, soul stones and objects, 50 pills, 25 rooms and
   45 challenges, drawn from shapes by `dev plans/tools/draw_own_art.py`. They show the idea (a sun, a rune's letter,
   a ladder), not the game's drawing of it.
3. **A boss gets an emblem of how it fights** (22 of them: worm, leap, laser and so on), never a drawing of the boss.
   Which one is `emblem` in `data/guide-index.json`, read from the guide's own words.
4. **Every pill has the same capsule and its own symbol.** The game deals the colours anew each run, so a colour per
   pill would tell a visitor something false.

**If permission comes.** With Nicalis's written OK, real pictures go in as 64px PNGs under the same names in
`data/sprites/own/`. Bosses would need a picture each: today they share emblems.

**Not touched.** The item and trinket sprites and the portraits were on the site before this. They are the game's art
too, with the gap `data/README.md` describes.
