# Handoff — 2026-12-11 (eleventh session)

Earlier handoffs: `docs/archive/HANDOFF-ARCHIVE.md`. What each merged PR added: `docs/archive/STATE-HISTORY.md`.

## State (verified 2026-12-11, 8:30 pm EST / 2026-12-12 01:30 UTC)

- **isaac.toys is live from `main` `60dc259`**. With the owner's OK each time, PRs #24, #25, #27 and #28
  were merged with merge commits, each pinned to the head its CI passed on, and each checked live after
  Railway deployed it. CI on `main` is green. PR #26 (docs) merged at `56a34f7`.
- Live health: AI on, 719 items, **478 synergies**, 0 Community.
- Done from the assessment: its small fixes, #2 (Repentance+ facts), #3 (pool and transformation pages),
  #7 ("Which should I take?") and #8 (the installable offline app). The order for the rest is in
  `dev plans/assessment-2026-12-10-whats-next.md`.
- This session's docs PR (#29, `docs/merged-28`) records #28's merge. Not merged.

## Verified on live, after #28's deploy

- Before the merge, `/sw.js`, `/manifest.webmanifest` and `/icons/icon-192.png` answered 404. After it,
  all three answer 200: the worker and the manifest `no-cache`, the manifest as `application/manifest+json`,
  and the icons and `theme.js` `max-age=3600`.
- `SITE=https://isaac.toys npm run e2e`: 19 of 19 passed, none skipped. That includes "installs as an app,
  and with the network cut still opens a build, an item and a pool".
- Earlier the same day: #25's pages and the 988-entry sitemap, and #27's chooser (18 of 18 browser checks).

## How #28 was proven before the merge

Red first, mutations 34 of 34, real Chrome on 8001 and on a production-mode copy with Google's tag (8002),
and Codex's P2 fixed (an online visit refreshes the stored `/`). Details: `docs/TESTING.md`, "Offline app".

## Next steps

1. From the assessment, with no decision needed: **#6's checklist** (unlocks kept in the browser). Write
   a contract first. Its Steam import waits for the owner's answer on the key.
2. Left out of #3: tag pages beyond transformations (food, batteries…). Books are covered by Bookworm.

## Waiting on the owner

- The assessment's six questions: the text source for descriptions and character pages, a wiki-check
  budget, a Steam key or keyless import, Pillow for share pictures, a Bag of Crafting spike, and Search
  Console.
- Should the site's base switch from Repentance to Repentance+?
- Older ones: Railway's "Wait for CI", renaming "1UP" and "Number two", check 3's other-network half (paid),
  and Google signals in GA4.

## Warnings

- The fold copies descriptions exactly, so read every checked synergy against its wiki pages first.
  "Run it now" merges into `main` and deploys, and it can land in the middle of a session.
- Railway deploys a merge before CI on `main` finishes ("Wait for CI" is off). Prove a merge's result first.
- Repentance+ data comes from `resources/` on the mirror's 1.9.7.15 branch. Its `resources-dlc3` folder is
  a stale copy. Never read Repentance+'s `players.xml`: it drops items the game now grants in code.
- The wiki answers 403 to scripted requests from this PC, so read it in Chrome. Never list Railway variables.
- Text written through tool calls turns `\uXXXX` into the character. Build escapes with `chr(92)`.
- Restart the 8001 server after every `npm run build`. `tokens.css` writes the dark roles twice.
- The site now registers a service worker. A browser that visited a built site, live included, answers
  from its store until the next build's worker replaces it. Wait for 200 from 8001 before `npm run e2e`.
- A change to the worker's code changes its version (`web/scripts/offline.ts`). A new kind of built file
  needs a row in `BUILT_TYPES` and a decision on whether the worker stores it (`precacheList`).
