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
- `main` `60dc259`: PRs #24, #25, #27 and #28 (the installable offline app) merged 2026-12-11 and live.
  CI on `main` green. Live: 719 items, 478 synergies, 0 Community, AI on; `/sw.js` and the manifest
  answer `no-cache`; 19 of 19 browser checks passed live, the offline one included.
- **PR #29** `docs/merged-28` → `main`: docs only (handoff, this file, state, contracts marked done).
  Not merged. Keep `backup/community`.

## 4. First job, then the order
1. Check the state: `git fetch origin`, `git log -1 origin/main`, `gh pr list`, `gh pr checks 29`, and
   `/api/health`. If #29 is open and green, ask the owner to merge it.
2. From the assessment (`dev plans/assessment-2026-12-10-whats-next.md`), with no decision needed:
   **#6's checklist** (unlocks kept in the browser): a contract first (`C:\DEV\_templates\feature-CONTRACT.md`),
   then its own PR. The Steam import waits for the owner's answer on the key.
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
- The site has a service worker: a browser that visited a built site answers from its store until the next
  build's worker replaces it. Restart 8001 after every `npm run build` and wait for 200 before `npm run e2e`.
  `SITE=https://isaac.toys npm run e2e` checks live at no cost.
- Merge with `gh pr merge N --merge --match-head-commit <sha>` (merge commits, as before).

## 7. Where things are
Decisions `docs/decisions/0001`–`0009` (next `0010`). Evidence: `docs/TESTING.md`. Contracts:
`dev plans/contracts/`. Memory: `eleventh-session-promotion-candidates`. Next PR: 30.

## 8. Promotion candidates for `knowledge/` (owner approves)
1. A fake service-worker world must make cache writes take time and accept URL strings, or it can't
   see a write left outside `waitUntil`; three mutants survived until it did.
2. A worker's version must hash its own code, not just the files it stores.
3. A stacked PR's retarget reruns no CI: prove the merged result yourself.
4. A pipeline can land on `main` mid-session: merge it onto open branches before trusting them.
5. Tool-call text turns `\uXXXX` and `\\u` into characters: build backslashes with `chr(92)`.
