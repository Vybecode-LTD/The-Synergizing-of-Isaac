# Starting prompt — isaac.toys (written 2026-12-16, end of the thirteenth session)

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
- `main` `5239f7b`, live: 719 items, 490 synergies, 0 Community, AI on. It holds PR #35, the SEO session,
  merged and checked live on 16 December.
- **Sent to IndexNow (Bing) on 16 December**, 989 pages, accepted.
- **PR #36** `docs/merged-35` → `main`: docs, and the IndexNow tool prints why it was refused. Open. The checkout is on its branch.
- **PR #30** `test/choices-card-gaps`: the other session's draft.

## 4. First job, then the order
1. `git fetch origin`, `git log -1 origin/main`, `gh pr list`, `/api/health`. If #36 is open and green, ask the
   owner to merge it.
2. See whether Bingbot crawls pages now (`docs/HANDOFF.md`, next step 1). It comes first because it had not
   come once from 26 November until the send.
3. Ask what came of the owner's steps in `dev plans/seo-2026-12-16.md` (Bing, `issac.toys`, `www`, links).
4. About the end of December, measure again: the report's last section.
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
`dev plans/contracts/`. Memory: `thirteenth-session-promotion-candidates`. Next PR: 37 (check `gh pr list
--state all` first).

## 8. Promotion candidates for `knowledge/` (owner approves)
1. The host's request log says which crawlers really come; "submitted to Bing" does not.
2. Crawl the whole sitemap before and after with one script; spot checks miss the weak pages.
3. A title or description filled with a count needs a version for none.
4. FastAPI `GET` routes answer 405 to `HEAD`, and `TestClient` hides a `HEAD` answer's body.
