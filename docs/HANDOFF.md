# Handoff — 2026-12-12 (eleventh session, second part)

Earlier handoffs: `docs/archive/HANDOFF-ARCHIVE.md` (this session's first part, 2026-12-11, is the newest
there). What each merged PR added: `docs/archive/STATE-HISTORY.md`.

## State (verified 2026-12-12, about 8:30 am EST / 13:30 UTC)

- **isaac.toys is live from `main` `05a0047`**: PR #31, the unlock checklist (the assessment's #6,
  checklist half), merged with the owner's OK at 8:09 am EST, pinned to the head its CI passed on
  (`36c1972`). Railway deployed it, and CI on `main` for `05a0047` is green.
- Earlier the same session: PR #29 (docs) merged, and the weekly fold landed mid-session (`7648bc6`); the
  unpushed branch was rebased onto it. Live health: AI on, 719 items, **484 synergies**, 0 Community.
- Done from the assessment: its small fixes, #2, #3, #7, #8 and #6's checklist. #6's Steam import waits
  for the owner.
- Open: this docs PR (#32, `docs/merged-31`), not merged; and **PR #30** (`test/choices-card-gaps`), a
  draft from another session with tests for the "Which should I take?" card. Neither is merged.

## Verified on live, after #31's deploy

- Before the merge `/unlocks` was a real 404. At 13:09:47 UTC it answered 200 with all 641
  `achievement-<id>` rows in its HTML. The sitemap lists it (989 pages, from 988).
- `SITE=https://isaac.toys npm run e2e`: 21 of 21 passed, none skipped. That includes "a tick on the
  unlocks checklist shows on the item's page and clears its Locked mark in the builder", and no sideways
  scroll on `/unlocks` at phone width.

## How #31 was proven before the merge

Contract `dev plans/contracts/unlock-checklist.md` (done). The API test and both Codex fixes were red
first (ticks kept when storage refuses a write; a "Worth unlocking next" link under the Unlocked filter
switches to All). Also: mutations 7 of 7; rendered contrast 0 failing on `/unlocks`, The D6 and Magdalene;
e2e 21 of 21 locally; parity current; `validate` 0 problems. Details: `docs/TESTING.md`, "Unlock
checklist". CI's first run failed `ruff format --check`, which I hadn't run locally.

## Next steps

1. **#10, "This looks wrong" on every synergy**, into the `/admin` inbox. It's the next item that needs
   no owner decision. Write a contract first. No free text reaches the AI (rule 5).
2. Tag pages beyond transformations (food, batteries…), left out of #3.
3. Once the owner answers: the Steam import (#6), the text source (then #4 and #5), a wiki-check budget (#1).

## Waiting on the owner

- The assessment's six questions: the text source, a wiki-check budget, a Steam key or keyless import,
  Pillow for share pictures, a Bag of Crafting spike, and Search Console. The text source also decides
  the 396 achievements shown without a condition: the game's files don't describe 366, and the wiki
  contradicts 30.
- PR #30 (another session's draft): finish, merge or close it?
- Should the site's base switch from Repentance to Repentance+?
- Older: Railway's "Wait for CI", renaming "1UP" and "Number two", check 3's other-network half (paid),
  Google signals in GA4.

## Warnings

- CI's API job runs `ruff format --check` as well as `ruff check`. Run both locally.
- Ticks live only in the visitor's browser, under `isaac-toys:unlocks:v1`. Renaming the key loses everyone's.
  Conditions come from the game's comments and are kept only where the wiki agrees (`HOW_UNCONFIRMED`,
  `NAME_FROM_WIKI`, wiki rev 276012, in `scripts/gamedata.py`).
- Other sessions open PRs too: #30 was taken while #31 was built. Check `gh pr list --state all` before
  writing a PR number into docs, and grep for the old one afterwards.
- The fold copies descriptions exactly, so read every checked synergy against its wiki pages first.
  "Run it now" merges into `main` and deploys, and it can land in the middle of a session.
- Railway deploys a merge before CI on `main` finishes ("Wait for CI" is off). Prove a merge's result first.
- Repentance+ data comes from `resources/` on the mirror's 1.9.7.15 branch. Its `resources-dlc3` folder is
  a stale copy. Never read Repentance+'s `players.xml`: it drops items the game now grants in code.
- The wiki answers 403 to scripted requests from this PC, so read it in Chrome. Never list Railway variables.
- Text written through tool calls turns `\uXXXX` into the character. Build escapes with `chr(92)`.
  `dev plans/` has no line-ending rule, so its working copies are CRLF: patch scripts must normalise.
- Restart the 8001 server after every `npm run build`. `tokens.css` writes the dark roles twice.
- The site registers a service worker. A browser that visited a built site, live included, answers from
  its store until the next build's worker replaces it. Wait for 200 from 8001 before `npm run e2e`.
- A change to the worker's code changes its version (`web/scripts/offline.ts`). A new kind of built file
  needs a row in `BUILT_TYPES` and a decision on whether the worker stores it (`precacheList`).
