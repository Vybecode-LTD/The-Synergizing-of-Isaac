# 0013 — The site hands out our own mods

**Date:** 2026-12-30 · **Status: accepted** (the owner asked for "a way to distribute these mods directly from the
site" on 2026-12-29, 10:18 pm EST, and put the pictures first. Asked on 2026-12-30 whether to put it live, with Loan Shark and
Mute Button shown as "In testing" until they had played them, they said "go for it").

**Decision.**
1. **A page per mod, with a direct download.** `/mods` lists them; `/mods/<slug>` says what one does, its known quirks, how to
   install it, and has the button. The zip is at `/downloads/<slug>.zip`, an address that never changes.
2. **Steam's Workshop is the second button, once a mod is there.** It updates by itself and installs in one click, so it is
   the better way for most players; the zip stays for the rest (the Epic version, or no Steam login). The page warns against both at once.
3. **Nothing is offered that hasn't run in the real game.** Such a mod is shown as "In testing", with no download, and its zip
   stays out of this public repository. At the start: Pawn Shop 0.7 is ready (the owner played it); Loan Shark 0.1 and Mute
   Button 0.1.0 are in testing. This point was Claude's pick; the owner said go with it in front of them.
4. **The page says what is known about a mod**, AI help included, in the owner's words where they gave them.
5. **Only mods made here.** The site does not host other people's.

**Why.** It needs no account, no extra program and no new running cost: a zip is a file the server already knows how to send.
It also works today, while the Workshop upload still waits for screenshots.

**What this changes.** On 2026-12-29 the owner's rule was that new features are pages people only read, with nothing to
install. This is their own later ask, and the mods stay out of the way of it: a footer link, a line on the home and About
pages, and nothing on the main menu.

**Options that lost.** *Workshop only*: not "directly from the site", and nothing is uploaded yet. *GitHub Releases*: sends a
player to a developer's page, and needs a repository per mod. *A mod manager to download first*: the owner paused it on
2026-12-12, and it asks a visitor to run a program to get a 28 kB zip; the fixed addresses here are what one would read later.

**Contract:** `dev plans/contracts/mods.md`.
