# Handoff — 2026-12-11 (eleventh session)

Earlier handoffs: `docs/archive/HANDOFF-ARCHIVE.md`. What each merged PR added: `docs/archive/STATE-HISTORY.md`.

## State (verified 2026-12-11, 3:45 pm EST / 20:45 UTC)

- **isaac.toys is live from `main` `b004563`**. With the owner's OK each time, PRs #24, #25 and #27 were
  merged with merge commits, each pinned to the head its CI passed on, and each checked live after Railway
  deployed it. CI on `main` is green. Their branches are deleted. PR #26 (docs) merged at `56a34f7`.
- Live health: AI on, 719 items, **478 synergies**, 0 Community.
- **PR #28** `feat/offline-app` → `main`: the installable offline app, the assessment's #8
  (`dev plans/contracts/offline-app.md`). Not merged.
- Done from the assessment: its small fixes, #2 (Repentance+ facts), #3 (pool and transformation pages)
  and #7 ("Which should I take?"). `dev plans/assessment-2026-12-10-whats-next.md` has the order for the rest.

## Verified on live, after the deploy

- `/pools`, `/pools/devil-room`, `/transformations` and `/transformations/stompy` answer 200.
  `/pools/not-a-pool` and `/transformations/Guppy` answer 404. `/favicon.ico` answers 301 to `/favicon.svg`.
- Stompy's page says "3 in all, from 2 and more". Dry Baby says "In Repentance+: Devil deal price 1 heart
  container…". Brimstone links to `/pools/devil-room`. The sitemap has 988 entries.
- `SITE=https://isaac.toys npm run e2e`: 16 of 16 passed, none skipped.
- After #27: the live bundle went from 0 to 1 match for "Which should I take?", and the live browser
  checks passed 18 of 18.

## PR #28, verified locally (2026-12-11)

- Web 365 passed, lint, types, design audit, bundle check; the API suite (`docs/TESTING.md`).
- Browser checks 19 of 19 on the built site (8001), and again on a production-mode copy with Google's tag
  (8002). With service workers blocked, the offline check fails. Mutations: 24 of 24 killed.
- Codex's P2 fixed: an online visit refreshes the stored copy of `/`, so offline Community synergies
  are as fresh as the last visit. Red first; mutations 34 of 34; real Chrome sees the refresh.
- The maskable icon was looked at: the mascot sits inside the safe zone, on the light canvas colour.

## Next steps

1. Merge PR #28 with the owner's OK. Then, live: `/sw.js` and `/manifest.webmanifest` answer `no-cache`,
   and `SITE=https://isaac.toys npm run e2e` passes 19 of 19, the offline check included.
2. From the assessment, with no decision needed: **#6's checklist** (unlocks kept in the browser), a
   contract first. Its Steam import waits for the owner's answer on the key.
3. Left out of #3: tag pages beyond transformations (food, batteries…). Books are covered by Bookworm.

## Waiting on the owner

The assessment's six questions: the text source for descriptions and character pages, a wiki-check budget,
a Steam key or keyless import, Pillow for share pictures, a Bag of Crafting spike, and Search Console. Should
the site's base switch from Repentance to Repentance+? Older ones: Railway's "Wait for CI", renaming "1UP" and
"Number two", check 3's other-network half (paid), and Google signals in GA4.

## Warnings

- The fold copies descriptions exactly, so read every checked synergy against its wiki pages first.
  "Run it now" merges into `main` and deploys, and it can land in the middle of a session.
- Railway deploys a merge before CI on `main` finishes ("Wait for CI" is off). Prove a merge's result first.
- Repentance+ data comes from `resources/` on the mirror's 1.9.7.15 branch. Its `resources-dlc3` folder is
  a stale copy. Never read Repentance+'s `players.xml`: it drops items the game now grants in code.
- The wiki answers 403 to scripted requests from this PC, so read it in Chrome. Never list Railway variables.
- Text written through tool calls turns `\uXXXX` into the character. Build escapes with `chr(92)`.
- Restart the 8001 server after every `npm run build`. `tokens.css` writes the dark roles twice.
- A production build registers a service worker: a browser that visited a built site answers from its
  store until the next build's worker replaces it. Wait for 200 from 8001 before `npm run e2e`.
