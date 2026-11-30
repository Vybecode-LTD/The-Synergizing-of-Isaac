---
feature: Run the weekly fold from /admin
status: done         # built in PR #21; proven live 2026-11-29 (run 46328893168, after PR #22's test fix)
approved: 2026-11-29 # the owner chose a real button using a GitHub token, then said "Approved" to this page
plan: this file (one PR)
pr: 21
---

# Contract: run the weekly fold from /admin

## 1. Goal
Signed in at `/admin`, the owner can start the weekly Community backup and fold (decision 0008, points 6 and
9) with one button instead of waiting for Monday, and sees the last run's state with a link to it on GitHub.

## 2. Interfaces
- `GET /api/admin/fold` (signed in) → 200
  `{"configured": bool, "checked": int, "run": Run | null, "problem": null | "token_refused" | "github_unreachable"}`.
  `checked` is how many live Community synergies have a wiki check, which is what the fold would take.
  `Run` = `{"state": "queued" | "running" | "passed" | "failed" | "cancelled" | "other",
  "trigger": "schedule" | "manual" | "other", "startedAt": ISO 8601, "url": "https://github.com/..."}`,
  the newest run of `community-backup.yml`, whatever started it.
- `POST /api/admin/fold` (signed in, the same Origin check as every admin write, no body) → 202
  `{"started": true}`; 503 `not_configured` (no token); 409 `running` (the newest run is queued or running);
  409 `just_started` (this server started one under 60 seconds ago and GitHub may not list it yet);
  502 `token_refused` (GitHub answered 401, 403 or 404) or `github_unreachable`.
- `app/fold.py`: `class Runs(Protocol)` with `async def latest(self) -> Run | None` and
  `async def start(self) -> None` (raises `FoldError(code)`); `class GitHubRuns(Runs)` calls GitHub's REST
  API: `GET /repos/{repo}/actions/workflows/community-backup.yml/runs?per_page=1` and
  `POST .../dispatches` with `{"ref": "main"}`, the token as `Authorization: Bearer`.
- `create_app(..., runs: fold.Runs | None = None)`; `admin.routes(..., runs, checked: Callable[[], int])`.
- Settings: `GITHUB_FOLD_TOKEN` (secret, `repr=False`; unset = not configured), `GITHUB_REPO` (default
  `Vybecode-LTD/The-Synergizing-of-Isaac`).
- Web: `getFold()` and `startFold()` in `web/src/api/admin.ts`; a `FoldPanel` card in `AdminPage.tsx`, shown
  to the signed-in owner above the tabs. "Run it now" asks once ("This merges into main and deploys
  isaac.toys.", Yes, run it / Cancel). While a run is queued or running the button waits and the card
  refreshes every 10 seconds; it stops when the run ends or the owner leaves the page.

## 3. Data
None: no table changes. The 60-second guard is kept in the server's memory.

## 4. Files
`api/app/fold.py` (new), `api/app/admin.py`, `api/app/main.py`, `api/app/settings.py`,
`api/tests/test_fold.py` (new); `web/src/api/admin.ts`, `web/src/pages/AdminPage.tsx`,
`web/src/pages/AdminPage.test.tsx`, the admin card's CSS if it needs a new piece; docs: `docs/DEPLOY.md`
(making the token, setting it), `docs/decisions/0008-synergy-submissions.md` (point 10),
`dev plans/contracts/web-app-seams.md` (the variable), `docs/TESTING.md`, `CLAUDE.md`.

## 5. Conventions this follows
`CLAUDE.md` rules 4, 5 and 8; the auth checks at the top of `api/app/admin.py`; the wiki client's pattern
(`api/app/wiki.py`: a Protocol, an httpx client, a fake in tests); the `verify-real-pass` skill (never assert
a secret; the rendered-contrast gate on the new card).

## 6. Non-goals
- No other workflow, branch or input: the ref is always `main`, and the browser sends nothing but the click.
- No change to the workflow, its schedule, or what the fold takes.
- No cancel or re-run buttons, and no Railway deploy status (the run's last step merges; Railway deploys).
- The token never reaches the browser, a log line or the repository. No GitHub App, no OAuth.

## 7. Acceptance
- `api/tests/test_fold.py`: signed out → 401; no token → `configured: false` and POST 503; GET maps each
  GitHub status and conclusion to `state`; POST dispatches `main` with the bearer token (checked by a fake
  transport, with a dummy token); 409 while running and within 60 seconds of a start; 401/403/404 →
  `token_refused`; a network error → `github_unreachable`; a cross-site POST → 403; a run URL that isn't
  `https://github.com/` is dropped.
- `AdminPage.test.tsx`: the card shows the checked count and the last run; "Run it now" asks first and starts
  only on "Yes"; the button waits while a run is going; not configured and token-refused say what to do.
- Live: once the owner sets the token, the card shows Monday's or the latest run; pressing it starts a
  run that GitHub lists as `workflow_dispatch`.

## 8. Open questions
None. Approved with the goal and non-goals: the confirm step, the 10-second refresh, the card shown even with
nothing checked (a run then only saves the backup), and the name `GITHUB_FOLD_TOKEN`.

## Changes after approval
- 2026-11-29, CodeRabbit on PR #21: a start that failed in transit (`github_unreachable`) holds the 60-second
  guard as if GitHub had taken it; a refused start (`token_refused`) and a failed look before the start don't.
  The card numbers its looks and applies an answer only when it is newer than the last applied; a failed
  look counts as applied too, so an older answer can't clear a newer failure. Tests first.
- 2026-11-29, Codex on PR #21: when GitHub can't be read for a look (`run: null` with a `problem`), the card
  keeps the run it last saw going and keeps looking, so it still sees the run end; and it looks again after
  every change in the inbox, so the waiting count matches what a run would fold. Tests first.
- 2026-11-29, while building: the inbox's lede (`data/content/pages.json`, and the parity snapshot) no longer
  calls moving live ones "optional, by export and pull request", stale since the weekly fold; the card says
  "Latest run" (it may still be going); a refresh that fails is cleared by the next one that answers, while a
  refused start keeps its reason (found in the browser, test first). The 503 says `not_configured` with
  the fold's own sentence.
