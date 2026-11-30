# Starting prompt — isaac.toys (written 2026-11-29, end of the tenth session)

Work in `C:\DEV\The-Synergizing-of-Isaac`. Read `CLAUDE.md`, then `docs/HANDOFF.md`. This file says what to
do next; those say what exists.

## 1. What this is
`isaac.toys`: a free web companion for *The Binding of Isaac: Repentance*. React in `web/`, FastAPI in
`api/`, data in `data/`. **Live at <https://isaac.toys>** on Railway (ids in `docs/DEPLOY.md`), which deploys
every push to `main`, including the fold's own merge.

## 2. Rules beyond `CLAUDE.md`
- **Never merge, change Railway or GitHub settings, or spend on the AI without the owner's explicit OK.**
  A wiki check in `/admin` is a paid model call.
- Never list Railway variables (MCP or CLI): it prints the Anthropic key. Never handle `GITHUB_FOLD_TOKEN`.
- The fold (Monday or "Run it now") copies words exactly: read checked synergies against the wiki first.
- The wiki answers 403 to scripted requests from this PC: read it in Chrome. Never try other user agents.
- Wait for a real CodeRabbit review before merging ("Review rate limited" is not one); `@coderabbitai
  review` posts as the owner, so ask each time.

## 3. State when written (verify before trusting)
- `main` `1d7907c`: the fold the button started (run 46328893168), deployed. Live: 465 synergies, 0 Community.
- Open: **PR #23** (branch `docs/handoff-2026-11-29`): this handoff, `CLAUDE.md` leaned. CI pending at close.
- Merged and live today: #18 to #22 (`docs/HANDOFF.md`). `GITHUB_FOLD_TOKEN` is set on Railway.
- Merged branches still on GitHub and local: `feat/search-keywords`, `feat/item-facts`,
  `fix/e2e-community-count`, `feat/manual-fold`, `fix/fold-proof-tests`. Keep `backup/community`.
- **Unproven:** the schedule itself; its first run is Monday 2026-11-30 4:17 am EST (backup only).

## 4. First job, then the order
1. Check the state (`git fetch origin`, `git log -1 origin/main`, `gh pr list`, `/api/health`), then
   `gh run list --workflow community-backup.yml`: Monday's scheduled run should be green, `ci` and `land`
   skipped. If the owner checked new Community synergies first, the fold ran too: check its merge and deploy.
2. PR #23: CI and reviews, then merge only on the owner's OK.
3. Ask section 5's first question; build fuller descriptions only from the source the owner picks.
4. Then the handoff's older candidates.

## 5. Waiting on the owner (ask, do not decide)
Fuller item and trinket descriptions: our own words from the wiki, the wiki's text under CC BY-SA with
credit, or AI drafts the owner checks? Delete the five merged branches? Railway's "Wait for CI"? Rename
"1UP" and "Number two"? Check 3's other-network half (up to 12 paid analyses)? Google signals off in GA4?

## 6. Environment and traps
- Start: `cd web; npm run check`, then `cd ../api; .venv\Scripts\python -m pytest --cov`; CI also runs
  `ruff format --check`.
- Commit messages and PR bodies: write a file with the Write tool, then `-F` / `--body-file`. A PowerShell
  here-string is not stdin. Patch scripts: the Write tool, never a heredoc.
- Signed-in `/admin` for the contrast gate: a throwaway server faking GitHub and the session (`docs/TESTING.md`).
- Railway's HTTP and app logs show what the owner did live (e.g. a 202 on `/api/admin/fold`).

## 7. Where things are
Decisions `docs/decisions/0001`–`0009`, next `0010`. Evidence: `docs/TESTING.md`. Contracts:
`dev plans/contracts/` (`manual-fold.md` done). Memory: `tenth-session-promotion-candidates`. Next PR: 24.

## 8. Promotion candidates for `knowledge/` (owner approves)
1. Tests must read counts a pipeline can change from its data; prove it by running the pipeline on live input.
2. Number overlapping refreshes; apply only newer answers, and count a failure as applied.
3. A mutation that stops the code compiling fails every test: name the failing test per mutation.
4. A PowerShell here-string is not stdin: `git commit -F -` fails and a chained push sends the old head.
5. A signed-in page can face the contrast gate via a demo-only wrapper injecting the cookie.
