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
