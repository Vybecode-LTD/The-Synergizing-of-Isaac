# Starting prompt — isaac.toys (written 2026-12-12, end of the twelfth session)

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
- `main` `7db8823`, live and green: 719 items, 484 synergies, 0 Community, AI on.
- **PR #33** `feat/this-looks-wrong` → `main`: "This looks wrong" on every synergy and a Reports tab at
  `/admin`. Not merged when this was written. **PR #30** `test/choices-card-gaps`: a draft from another
  session. Keep `backup/community`.

## 4. First job, then the order
1. Check the state: `git fetch origin`, `git log -1 origin/main`, `gh pr list`, `gh pr checks 33`, and
   `/api/health`. If #33 is open and green with its review comments answered, ask the owner to merge it.
2. After the merge, prove it live (commands in `docs/HANDOFF.md`, "Next steps" 1), ask the owner to send and
   close one real report, then mark `dev plans/contracts/this-looks-wrong.md` done and add #33 to
   `docs/archive/STATE-HISTORY.md`.
3. Next from the assessment with no decision needed: tag pages beyond transformations (food, batteries…),
   which #3 left out. A contract first (`C:\DEV\_templates\feature-CONTRACT.md`), the owner's OK, then its PR.

## 5. Waiting on the owner (ask, do not decide)
The assessment's six questions (`dev plans/assessment-2026-12-10-whats-next.md`): the text source, a wiki-check
budget, a Steam key or keyless import, Pillow, a Bag of Crafting spike, and Search Console. PR #30: finish,
merge or close? Should the base switch to Repentance+? Railway's "Wait for CI"? Rename "1UP" and "Number two"?
Check 3's paid half? Google signals in GA4?

## 6. Environment and traps
- Suites: `cd web; npm run check`, `cd ../api; .venv\Scripts\python -m pytest --cov`, `ruff format --check .`.
  `-q` prints no summary line: add `-o addopts=`. On a busy PC use `npx vitest run --maxWorkers=1`.
- Write commit messages and PR bodies to a file, then `-F` / `--body-file`. Write patch scripts with the
  Write tool: `dev plans/` working copies and `CLAUDE.md` are CRLF.
- Restart 8001 after every `npm run build` and wait for 200 before `npm run e2e`.
- Merge with `gh pr merge N --merge --match-head-commit <sha>` (merge commits, as before).

## 7. Where things are
Decisions `docs/decisions/0001`–`0009` (next `0010`). Evidence: `docs/TESTING.md`. Contracts:
`dev plans/contracts/`. Memory: `twelfth-session-promotion-candidates`. Next PR: 34 (check `gh pr list
--state all` first).

## 8. Promotion candidates for `knowledge/` (owner approves)
1. A mutation run must prove the unbroken tests pass first, and keep one harmless break as a control.
2. An allowance test needs the site-wide cap as well as the visitor's, or a shared counter goes unseen.
3. The rendered-contrast gate needs steps (open, error, sent), each proving its state was on screen.
4. Vitest's "Failed to start forks worker" is a busy machine, not a failing test: retry with one worker.
