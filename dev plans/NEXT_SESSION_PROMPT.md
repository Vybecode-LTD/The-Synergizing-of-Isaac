# Starting prompt — isaac.toys (written 2026-12-11, end of the eleventh session)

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

## 3. State when written (verify before trusting)
- `main` `51551ac`: PRs #24 (Repentance+ facts) and #25 (pool and transformation pages) merged 2026-12-11
  and live. CI on `main` green. Live: 719 items, 478 synergies, 0 Community, AI on; 16 of 16 browser checks
  passed against live.
- PR #26 (docs) merged at `56a34f7`. **PR #27** `feat/which-should-i-take` → `main`: "Which should I
  take?" in the builder (assessment #7), browser only, not merged. Keep `backup/community`.

## 4. First job, then the order
1. Check the state: `git fetch origin`, `git log -1 origin/main`, `gh pr list`, `gh pr checks 27`, and
   `/api/health`. If #27 is open, ask the owner to merge it; after the deploy, check the panel live
   (`/?i=118`, add two choices) and run `SITE=https://isaac.toys npm run e2e`.
2. From the assessment (`dev plans/assessment-2026-12-10-whats-next.md`), with no decision needed:
   **#8 the offline app (PWA)**: a contract (`_templates/feature-CONTRACT.md`) first, then its own PR.
   The cache must be versioned by build so a fold reaches it.
3. Later: tag pages beyond transformations (food, batteries…), which #3 left out.

## 5. Waiting on the owner (ask, do not decide)
The assessment's six questions: the text source, a wiki-check budget, a Steam key or keyless import, Pillow,
a Bag of Crafting spike, and Search Console. Should the base switch to Repentance+? Railway's "Wait for CI"?
Rename "1UP" and "Number two"? Check 3's paid half? Google signals in GA4?

## 6. Environment and traps
- Start with `cd web; npm run check`, then `cd ../api; .venv\Scripts\python -m pytest --cov`. `-q` prints no
  summary line here: read the exit code.
- Write commit messages and PR bodies to a file, then `-F` / `--body-file`. Write patch scripts with the
  Write tool, or as Python with `chr(92)` for backslashes: tool calls turn `\uXXXX` into the character.
- A hidden browser pane refuses navigation; the contrast gate runs its own Chrome. Restart 8001 after
  every `npm run build`. `SITE=https://isaac.toys npm run e2e` checks live at no cost.
- Merge with `gh pr merge N --merge --match-head-commit <sha>` (merge commits, as before).

## 7. Where things are
Decisions `docs/decisions/0001`–`0009` (next `0010`). Evidence: `docs/TESTING.md`. Contracts:
`dev plans/contracts/`. Memory: `eleventh-session-promotion-candidates`. Next PR: 28.

## 8. Promotion candidates for `knowledge/` (owner approves)
1. A mirror's folder name can lie: its README says which folder the game reads.
2. A refresh must keep what it doesn't import: run it over the full file in a test.
3. A stacked PR's retarget reruns no CI: prove the merged result yourself.
4. A pipeline can land on `main` mid-session: merge it onto open branches before trusting them.
5. Tool-call text turns `\uXXXX` and `\\u` into characters: build backslashes with `chr(92)`.
