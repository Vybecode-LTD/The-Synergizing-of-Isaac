# Starting prompt — isaac.toys (written 2026-12-12, end of the eleventh session)

Work in `C:\DEV\The-Synergizing-of-Isaac`. Read `CLAUDE.md`, then `docs/HANDOFF.md` (what exists).

## 1. What this is
`isaac.toys`: a free web companion for *The Binding of Isaac: Repentance*. React in `web/`, FastAPI in
`api/`, data in `data/`. **Live at <https://isaac.toys>** on Railway (deploys every push to `main`, without
waiting for CI). Public repo: CI is free and its full suite is the gate.

## 2. Rules beyond `CLAUDE.md`
- **Never merge, change Railway or GitHub settings, or spend on the AI without the owner's explicit OK.**
  A wiki check in `/admin` is a paid model call.
- Never list Railway variables (MCP or CLI): doing so prints the Anthropic key. Never handle `GITHUB_FOLD_TOKEN`.
- The wiki answers 403 to scripted requests from this PC. Read it in Chrome (`innerText`, `mw.config`), and
  never try other user agents. `@coderabbitai review` posts as the owner, so ask each time.
- PR #30 is another session's draft: don't push to it or close it without the owner.

## 3. State when written (verify before trusting)
- `main` `05a0047`: PR #31 (the unlock checklist, `/unlocks`) merged 2026-12-12 and live; CI on `main`
  green. Live: 719 items, 484 synergies, 0 Community, AI on; 21 of 21 browser checks passed live.
- **PR #32** `docs/merged-31` → `main`: docs only (handoff, this file, state, the contract marked done).
  Not merged. **PR #30** `test/choices-card-gaps`: a draft from another session. Keep `backup/community`.

## 4. First job, then the order
1. Check the state: `git fetch origin`, `git log -1 origin/main`, `gh pr list`, `gh pr checks 32`, and
   `/api/health`. If #32 is open and green, ask the owner to merge it.
2. From the assessment (`dev plans/assessment-2026-12-10-whats-next.md`), with no decision needed:
   **#10, "This looks wrong" on every synergy**, into the `/admin` inbox. A contract first
   (`C:\DEV\_templates\feature-CONTRACT.md`), then its own PR. No free text reaches the AI (rule 5).
3. Later: tag pages beyond transformations (food, batteries…), which #3 left out.

## 5. Waiting on the owner (ask, do not decide)
The assessment's six questions: the text source (it also decides the 396 achievements shown without a
condition), a wiki-check budget, a Steam key or keyless import (#6's second half), Pillow, a Bag of Crafting
spike, and Search Console. PR #30: finish, merge or close? Should the base switch to Repentance+? Railway's
"Wait for CI"? Rename "1UP" and "Number two"? Check 3's paid half? Google signals in GA4?

## 6. Environment and traps
- Start with `cd web; npm run check`, then `cd ../api; .venv\Scripts\python -m pytest --cov`. `-q` prints no
  summary line here: read the exit code. Run `ruff format --check .` too: CI does.
- Write commit messages and PR bodies to a file, then `-F` / `--body-file`. Write patch scripts with the
  Write tool, with `chr(92)` for backslashes and `chr(13)` for CR: `dev plans/` working copies are CRLF.
- Restart 8001 after every `npm run build` and wait for 200 before `npm run e2e`.
  `SITE=https://isaac.toys npm run e2e` checks live at no cost.
- Merge with `gh pr merge N --merge --match-head-commit <sha>` (merge commits, as before).

## 7. Where things are
Decisions `docs/decisions/0001`–`0009` (next `0010`). Evidence: `docs/TESTING.md`. Contracts:
`dev plans/contracts/`. Memory: `eleventh-session-promotion-candidates`. Next PR: 33 (check `gh pr list
--state all` first).

## 8. Promotion candidates for `knowledge/` (owner approves)
1. Run every command CI runs, read from the workflow: `ruff check` passed locally, `ruff format --check`
   failed in CI.
2. A store over `localStorage` must keep its state when a write throws (quota, blocked storage), or the
   feature dies for those visitors; cache by the raw string last seen.
3. A link to a row a filter hides must clear the filter before it scrolls.
4. Check `gh pr list --state all` right before writing a PR number into docs; grep for it afterwards.
