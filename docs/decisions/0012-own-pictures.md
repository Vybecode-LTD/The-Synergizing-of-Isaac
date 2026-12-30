# 0012 — Every card, pill, room and challenge gets a picture the site drew; the bosses share a badge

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
3. **The bosses share one round badge** that says, in the owner's words, "yeah, we don't have images because Edmund and
   Nicalis haven't shared them yet lol" (the owner, later the same day). It is `data/sprites/own/boss-badge.svg`, drawn by
   `dev plans/tools/draw_boss_badge.py`. Keep the words as they are. PR #49 first gave each boss one of 22 emblems of how
   it fights; those are gone, and in the history at `44f778b`.
4. **Every pill has the same capsule and its own symbol.** The game deals the colours anew each run, so a colour per
   pill would tell a visitor something false.

**If permission comes.** With Nicalis's written OK, real pictures go in as 64px PNGs under the same names in
`data/sprites/own/`. Bosses would need a picture each, and the badge goes.

**Not touched.** The item and trinket sprites and the portraits were on the site before this. They are the game's art
too, with the gap `data/README.md` describes.
