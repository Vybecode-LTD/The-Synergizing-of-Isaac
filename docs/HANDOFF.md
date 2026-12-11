# Handoff — 2026-12-10 (eleventh session)

Earlier handoffs: `docs/archive/HANDOFF-ARCHIVE.md`. What each merged PR added: `docs/archive/STATE-HISTORY.md`.

## State (verified 2026-12-10, about 10:10 am EST / 15:10 UTC)

- **isaac.toys is live** from `main` at `48664b0`. That is the fold of run 48554893182, a manual start
  (the `/admin` button or GitHub) at 8:18 am EST today. Live health: AI on, 719 items, **478 synergies**, 0 Community. The
  scheduled Monday runs work: run 47789881949 on 2026-12-07 was green.
- The owner approved the assessment (`dev plans/assessment-2026-12-10-whats-next.md`) with "Yes, start
  there": its small fixes, #2 and #3. All three are built:
  - **PR #24** `feat/repentance-plus-facts` → `main`: item pages say what Repentance+ changes (quality,
    charge, devil price, pools) for 158 items, imported from both games' files. CI 3 of 3 green, Codex
    found nothing. Not merged.
  - **PR #25** `feat/pool-and-transformation-pages` → `feat/repentance-plus-facts` (stacked): `/pools`,
    `/pools/<slug>`, `/transformations`, `/transformations/<id>`, linked from item pages, the footer and the
    sitemap. Also the small fixes: `/favicon.ico` redirects to the SVG, and Isaac's page no longer reads like
    a gap. CI was running at close. This handoff is its last commit.
- Both PRs were proven against today's `main`: merged in a throwaway branch, parity was current and the page
  tests passed. They need no update before merging.

## Verified

- Each PR's local suites: API 443 passed (99%), web 308 passed, 16 of 16 browser checks against the built site,
  `validate` 0, parity current. Mutations: 7 of 7 killed (#24) and 12 of 12 (#25), each by its named test.
  The rendered-contrast gate passed on every new page, light and dark, at 1440 and 390.
- #24's facts against the game files (a positive control: the old import reproduced byte for byte) and the
  wiki (in Chrome, revisions in `data/README.md`). Mega Bean's charge is left out because the wiki
  contradicts the file.

## Not verified

- #25's CI (running at close), and neither PR live. After a merge, Railway deploys. Check with a probe only
  the change passes: `/pools/devil-room` answers 200, and `/items/dry-baby` says "In Repentance+".

## Next steps

1. The owner's OK to merge **#24, then #25**. When #24's branch is deleted, GitHub moves #25 onto `main`.
   CI does not rerun on that move: push nothing, read #25's own run, and check that it merges cleanly.
2. Then, from the assessment's order, two that need no decision: **#7 "Which should I take?"** and
   **#8 the offline app (PWA)**. Each gets a contract first.
3. Left out of #3: tag pages beyond transformations (food, batteries…). Books are covered by Bookworm.

## Waiting on the owner

The assessment's six questions: the text source for descriptions and character pages, a wiki-check budget,
a Steam key or keyless import, Pillow for share pictures, a Bag of Crafting spike, and Search Console. New: should
the site's base switch from Repentance to Repentance+? Older ones: Railway's "Wait for CI", renaming "1UP" and
"Number two", check 3's other-network half (paid), and Google signals in GA4.

## Warnings

- The fold copies descriptions exactly: read every checked synergy against its wiki pages first. "Run it
  now" merges into `main` and deploys, and it can land in the middle of a session, as it did today.
- Repentance+ data comes from `resources/` on the mirror's 1.9.7.15 branch. Its `resources-dlc3` is a stale
  copy. Never read Repentance+'s `players.xml`, which drops items the game now grants in code.
- The wiki answers 403 to scripted requests from this PC, so read it in Chrome. A script there that prints
  a URL-like string is blocked; read `innerText` and `mw.config` instead. Never list Railway variables.
- Text written through tool calls turns `\uXXXX` into the character. Build escapes with `chr(92)`.
- Restart the 8001 server after every `npm run build`. `tokens.css` writes the dark roles twice.
