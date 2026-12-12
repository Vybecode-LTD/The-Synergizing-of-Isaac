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
