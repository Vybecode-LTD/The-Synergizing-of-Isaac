# Handoff archive

Earlier handoffs, newest first, moved verbatim from `docs/HANDOFF.md` when a session replaced it.

---

# Handoff — 2026-12-12 (twelfth session)

Earlier handoffs: `docs/archive/HANDOFF-ARCHIVE.md`. What each merged PR added: `docs/archive/STATE-HISTORY.md`.

## State (verified 2026-12-12, about 12:55 pm EST / 17:55 UTC)

- **isaac.toys is live from `main` `5003fac`**: PR #33, the assessment's #10, "This looks wrong", merged with
  the owner's OK at 12:47 pm EST, pinned to the head its CI passed on (`52759a1`; Codex found nothing). CI on
  `main` is green. Live health: AI on, 719 items, 484 synergies, 0 Community.
- What it does (the owner approved its goal and limits, `dev plans/contracts/this-looks-wrong.md`): every curated and
  Community synergy has the button; a visitor picks one of five reasons, with a few words and a link if they
  like. `/admin` has a **Reports** tab: each report beside what the site says now, closed as Fixed or Right as
  it is. A report changes nothing by itself, and its words are shown to the signed-in owner only.
- **PR #30** (`test/choices-card-gaps`): another session's draft, CI green. Waits for the owner.
- Open: this docs PR (#34, `docs/merged-33`).
- Done from the assessment: its small fixes, #2, #3, #7, #8, #6's checklist, and #10.

## Verified on live, after #33's deploy

- Before the merge `POST /api/reports` answered "No such endpoint"; at 17:49:01 UTC it answered 404
  `not_listed` for a made-up id. `app.smoke` 13 of 13 (the paid AI check is skipped with AI on), and
  `SITE=https://isaac.toys npm run e2e` 23 of 23, none skipped. Signed out, the three admin report routes
  answer 401. None of this stored a report.
- **Not yet done:** a real report sent on live and closed at `/admin`. That is the owner's, and the
  contract's last acceptance line; it stays `approved`, not `done`, until then.

## How #33 was proven before the merge

API 512 passed, web 418, browser 23 of 23 and smoke 14 of 14 on the built site, parity current, `validate` 0
problems, contrast 0 failing in both themes and widths, no sideways scroll at 390. Mutations: API 24 of 24,
web 25 of 25. A report was sent through the form and read in the Reports tab on a local signed-in demo.
Details: `docs/TESTING.md`, "This looks wrong".

## Next steps

1. Once the owner has sent and closed a real report, mark `dev plans/contracts/this-looks-wrong.md` done.
2. Tag pages beyond transformations (food, batteries…), left out of #3.
3. Once the owner answers: the Steam import (#6), the text source (then #4 and #5), a wiki-check budget (#1).

## Waiting on the owner

- The assessment's six questions: the text source, a wiki-check budget, a Steam key or keyless import,
  Pillow for share pictures, a Bag of Crafting spike, and Search Console.
- PR #30: finish, merge or close it?
- Should the site's base switch from Repentance to Repentance+?
- Older: Railway's "Wait for CI", renaming "1UP" and "Number two", check 3's other-network half (paid),
  Google signals in GA4.

## Warnings

- Nothing tells the owner a report has arrived: the count is on `/admin`'s Reports tab.
- Reports are in the live SQLite file only. The weekly backup leaves them out on purpose (it is public).
- `npm run e2e` must never press Send with a reason the form accepts: the same test runs against live.
- With other projects' sessions running, this PC is slow enough that Vitest workers time out before a test
  starts. Use `--maxWorkers=1 --testTimeout=30000`, and read "Failed to start forks worker" as the machine.
- A mutation script must first prove the unbroken tests pass, or an already red test makes every break look
  caught. The rendered-contrast gate un-clips scrolling boxes, so measure sideways scroll without it.
- CI's API job runs `ruff format --check` as well as `ruff check`. Check `gh pr list --state all` before
  writing a PR number into docs.
- The fold copies descriptions exactly, so read every checked synergy against its wiki pages first.
  "Run it now" merges into `main` and deploys, and it can land in the middle of a session.
- Railway deploys a merge before CI on `main` finishes ("Wait for CI" is off). Prove a merge's result first.
- Unlock ticks live only in the visitor's browser, under `isaac-toys:unlocks:v1`: never rename the key.
- Repentance+ data comes from `resources/` on the mirror's 1.9.7.15 branch, never `resources-dlc3` there or
  Repentance+'s `players.xml`.
- The wiki answers 403 to scripted requests from this PC, so read it in Chrome. Never list Railway variables.
- `dev plans/` working copies and `CLAUDE.md` are CRLF: patch scripts must normalise. Backslash escapes in
  tool calls can turn into the character.
- Restart the 8001 server after every `npm run build`, and wait for 200 before `npm run e2e`. The service
  worker answers from its store until the next build's worker replaces it.

---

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

---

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

---

# Handoff — 2026-11-29 (tenth session)

Earlier handoffs: `docs/archive/HANDOFF-ARCHIVE.md`. What each merged PR added: `docs/archive/STATE-HISTORY.md`.

## State (verified 2026-11-29, about 7:35 pm EST / 00:35 UTC 11-30)

- **isaac.toys is live** from `main` at `1d7907c`, the first fold started from the `/admin` button (run
  46328893168), deployed by Railway. Live health: AI on, 719 items, **465 synergies**, **0 Community**;
  Brimstone's page says 64.
- Open: **PR #23** (this handoff): `CLAUDE.md` leaned, this page, the next session's prompt. Not merged.
- Merged and live this session: **#18** search by room, quality, type and effect; **#19** the game's own
  facts on item and trinket pages (`items.xml`); **#20** the browser test counts live Community synergies;
  **#21** the Weekly fold card in `/admin` (decision 0008, point 10); **#22** two tests read Brimstone's
  count from the data. The owner set `GITHUB_FOLD_TOKEN` on Railway (2026-11-29).
- The button, live: the first press (run 46327073935) backed up and folded all 16 checked synergies, then CI
  failed on two hard-coded Brimstone counts and nothing merged (its branch is deleted). After #22, the second
  press (run 46328893168) went green end to end, merged into `main` itself and deployed.
- Merged branches still on GitHub and here: `feat/search-keywords`, `feat/item-facts`,
  `fix/e2e-community-count`, `feat/manual-fold`, `fix/fold-proof-tests`. Keep `backup/community`.

## Verified

- Every PR: the local suites (API 374 at 99.49%, web 265 at 99.04% of lines), mutation runs, CI green and a
  real CodeRabbit review before merging, and the deploy checked with a probe only the change could pass.
- The button against the real GitHub: Railway's logs show the card's read (nothing refused), the 202 start
  and GitHub's runners reading `/api/community`; both runs are `workflow_dispatch` on GitHub.

## Not verified

- **The schedule itself:** Monday 2026-11-30, 4:17 am EST. With nothing checked waiting it saves the backup
  and stops; `ci` and `land` show as skipped.
- The card when GitHub refuses an expired token: faked in tests only.

## Next steps

1. After Monday: `gh run list --workflow community-backup.yml` should show a green scheduled run.
2. PR #23: CI and reviews, then the owner's OK to merge.
3. Fuller item and trinket descriptions: the owner chooses the source first (below).
4. Older candidates, none started: rename older item names on the owner's word; a browser test of the AI
   panel with AI off; Firefox or WebKit in the browser test.

## Waiting on the owner

Where fuller descriptions come from: our own words from the wiki (recommended), the wiki's text under
CC BY-SA with credit, or AI drafts the owner checks? Delete the five merged branches? Switch on Railway's
"Wait for CI"? Rename "1UP" and "Number two"? Check 3's other-network half (up to 12 paid analyses)? Turn
Google signals off in GA4?

## Warnings

- The fold copies descriptions exactly, from the button or on Monday: read every checked one against its
  wiki pages first. "Run it now" merges into `main` and deploys.
- `GITHUB_FOLD_TOKEN` is a fine-grained token (Actions read and write on this repository). When it expires
  the card says GitHub refused it: make a new one (`docs/DEPLOY.md`, the synergy inbox, step 5).
- Tests read counts from the data; never state one a fold can change.
- **The wiki answers 403 to scripted requests from this PC.** Read it in Chrome. Never list Railway
  variables. CodeRabbit's free tier rate-limits; `@coderabbitai review` posts as the owner, so ask each time.
- `tokens.css` writes the dark roles twice; edit both. Restart the 8001 server after every `npm run build`.

---

# Handoff — 2026-11-28 (ninth session)

## State (verified 2026-11-28, about 9:50 am EST / 14:50 UTC)

- **isaac.toys is live** from `main` at `75f9650`, the first fold's merge (run 46155973486), deployed by
  Railway. Live health: AI on, 719 items, **449 synergies**, **0 Community**.
- Open: **PR #17** (this handoff): two missing full stops in the folded descriptions, and the docs now say
  the fold is proven. Not merged.
- This session: the owner checked all 4 Community synergies in `/admin` (the first real wiki checks from
  Railway; all came back "from each page's effects"). Each was read against the wiki revisions it cites:
  three held, and My Reflection + Number One had left out My Reflection's own 2x + 1.5 range (Repentance), so
  the owner rewrote it (rating C). Then Community backup was run by hand: `backup`, `fold`, `ci`, `land` all
  green, and Railway deployed the bot's merge.
- Merged branches still on GitHub: `data/first-community-synergies`, `feat/wiki-check-and-weekly-fold`,
  `feat/google-analytics`, `docs/handoff-2026-11-28`. `backup/community` is the weekly backup's home: keep it.

## Verified

- The wiki check from Railway: 4 checks saved, each with the page revisions it read.
- The fold end to end (run 46155973486): every CI step ran (the one skip saves traces on failure only); the
  merge `75f9650` reached `main`; Railway deployed it; `/api/community` is empty.
- The folded words against the cited revisions, read in Chrome as raw wikitext (keeps the Repentance
  markers). The Damage page confirms Polyphemus ×2 and Sacred Heart ×2.3 stack.
- PR #17 locally: `validate` 0 problems, parity snapshot unchanged, the API and web suites (`docs/TESTING.md`).

## Not verified

- **The schedule itself:** Monday 2026-11-30, 4:17 am EST. With 0 Community it backs up the now-empty list
  and stops; `ci` and `land` show as skipped.
- PR #17's CI and reviews (pending at the close).

## Next steps

1. PR #17: CI, Codex and CodeRabbit, then the owner's OK to merge.
2. After Monday: `gh run list --workflow community-backup.yml` should show a green scheduled run.
3. Older candidates, none started: rename the tracker's older item names on the owner's word; a browser
   test of the AI panel with AI off; Firefox or WebKit in the browser test.

## Waiting on the owner

Delete the four merged branches? Switch on Railway's "Wait for CI"? Rename "1UP" and "Number two"? Check
3's other-network half (up to 12 paid analyses)? Turn Google signals off in GA4 (no ads; only if wanted)?
Remove the stale local `foldtest` git remote (it points at a deleted scratchpad; local only)?

## Warnings

- **The wiki answers 403 to scripted requests from this PC.** Read it in Chrome (its check clears by
  itself); `index.php?title=<Page>&oldid=<rev>&action=raw` keeps the `{{dlc|r}}` markers that the rendered
  text drops. Do not try other user agents.
- The fold copies descriptions exactly. Read every checked one against its pages before running it.
- Never list Railway variables: it prints the Anthropic key. Every push to `main` deploys, and the fold
  pushes to `main` itself when CI passes. Actions cannot open pull requests here, so the fold merges.
- An AI-found synergy is a lead, not a fact. CodeRabbit's free tier rate-limits often; `@coderabbitai
  review` posts as the owner, so ask each time.
- `tokens.css` writes the dark roles twice; edit both. Restart the 8001 server after every `npm run build`.
