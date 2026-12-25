# Starting prompt — isaac.toys (written 2026-12-24, end of the fourteenth session)

Work in `C:\DEV\The-Synergizing-of-Isaac`. Read `CLAUDE.md`, then `docs/HANDOFF.md` (what exists).

## 1. What this is
`isaac.toys`: a free web companion for *The Binding of Isaac: Repentance*. React in `web/`, FastAPI in
`api/`, data in `data/`. **Live at <https://isaac.toys>** on Railway (deploys every push to `main`, without
waiting for CI). Public repo: CI is free and its full suite is the gate.

## 2. Rules beyond `CLAUDE.md`
- **Never merge, change Railway or GitHub settings, spend on the AI, or send to IndexNow without the owner's
  explicit OK.** A wiki check in `/admin` is a paid model call.
- Never list Railway variables (MCP or CLI): doing so prints the Anthropic key. Never handle `GITHUB_FOLD_TOKEN`.
- The wiki answers 403 to scripted requests from this PC. Read it in Chrome (`innerText`, `mw.config`), and
  never try other user agents. `@coderabbitai review` posts as the owner, so ask each time.
- PR #30 is another session's draft: don't push to it or close it without the owner. Keep `backup/community`.

## 3. State when written (verify before trusting)
- `main` `d9029ce`, live: 719 items, 507 synergies, 0 Community, AI on. It holds PR #37 (tests that broke three
  folds on 22 December) and the fold of 10 synergies that then worked.
- **PR #38** `docs/close-fold-fix` → `main`: the handoff docs. Open. The checkout is on its branch.
- **PR #30** `test/choices-card-gaps`: another session's draft, CI green.

## 4. First job, then the order
1. `git fetch origin`, `git log -1 origin/main`, `gh pr list`, `/api/health`. If #38 is open and green, ask the
   owner to merge it.
2. See whether Bingbot crawls pages since the 16 December IndexNow send (`docs/HANDOFF.md`, next step 1). It comes
   first because it had not come once from 26 November until then.
3. Measure the SEO work again (due about the end of December): the last section of `dev plans/seo-2026-12-16.md`.
   Ask what came of the owner's steps there (Bing, `issac.toys`, `www`, links).
4. Small: make the tests that add The Sad Onion + The Inner Eye, Spoon Bender or Cricket's Head pick unused pairs,
   before a fold holds one (`docs/HANDOFF.md`, Warnings).
5. Next feature: tag pages (books, food, batteries…) or quality pages. A contract first
   (`C:\DEV\_templates\feature-CONTRACT.md`), the owner's OK, then its PR.

## 5. Waiting on the owner (ask, do not decide)
The list in `docs/HANDOFF.md`. The one that matters most for search is the text source: 401 item pages stay
under 100 words without it.

## 6. Environment and traps
- Suites: `cd web; npm run check`, `cd ../api; .venv\Scripts\python -m pytest --cov`, `ruff format --check .`.
  `-q` prints no summary line: add `-o addopts=`. On a busy PC: `npx vitest run --maxWorkers=1`.
- Write commit messages and PR bodies to a file, then `-F` / `--body-file`. Write patch scripts with the
  Write tool: `dev plans/` working copies and `CLAUDE.md` are CRLF.
- Restart 8001 after every `npm run build` and wait for 200 before `npm run e2e`.
- Merge with `gh pr merge N --merge --match-head-commit <sha>` (merge commits, as before).

## 7. Where things are
Decisions `docs/decisions/0001`–`0009` (next `0010`). Evidence: `docs/TESTING.md`. Contracts:
`dev plans/contracts/`. Memory: `thirteenth-` and `fourteenth-session-promotion-candidates`. Next PR: 39 (check `gh pr list
--state all` first).

## 8. Promotion candidates for `knowledge/` (owner approves)
1. The host's request log says which crawlers really come; "submitted to Bing" does not.
2. Crawl the whole sitemap before and after with one script; spot checks miss the weak pages.
3. A title or description filled with a count needs a version for none.
4. FastAPI `GET` routes answer 405 to `HEAD`, and `TestClient` hides a `HEAD` answer's body.
5. A test must not name a record as empty when an automated job can fill it: pick one from the data.
