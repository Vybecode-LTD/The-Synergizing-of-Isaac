# Starting prompt — isaac.toys (written 2026-12-28, eighteenth session)

Work in `C:\DEV\The-Synergizing-of-Isaac`. Read `CLAUDE.md`, then `docs/HANDOFF.md` (what exists).

## 1. What this is
`isaac.toys`: a free web companion for *The Binding of Isaac: Repentance*. React in `web/`, FastAPI in
`api/`, data in `data/`. **Live at <https://isaac.toys>** on Railway (deploys every push to `main`, without
waiting for CI). Public repo: CI is free and its full suite is the gate.

## 2. Rules beyond `CLAUDE.md`
- **Never merge, change Railway or GitHub settings, spend on the AI, or send to IndexNow without the owner's
  explicit OK.** A wiki check in `/admin` is a paid model call.
- Never list Railway variables (MCP or CLI): doing so prints the Anthropic key. Never handle `GITHUB_FOLD_TOKEN`.
- The wiki answers 403 to scripts here: read it in Chrome, and never try other user agents. Never solve a
  browser challenge (Bing shows one). `@coderabbitai review` posts as the owner: ask each time.
- Page text comes from the game's own files, or is the site's own words for a sourced fact
  (`docs/decisions/0010-text-sources.md`). A picture needs a written licence the site can use, or is drawn for the site.
- PR #30 is another session's draft: don't push to it or close it without the owner. Keep `backup/community`.

## 3. State when written (verify before trusting)
- `main` `bf541cf` (PR #45: one layout for every page, the owner's ask of 27 December), live: 719 items, 507 synergies,
  1,141 pages, AI on. Live browser test 39 of 39. Contract: `dev plans/contracts/layout-polish.md`.
- PR #46 (`feat/strategies`): `/strategies`, 45 new pages (1,186), the owner's ask of 28 December. Open when this was written: check
  whether it is merged. Contract: `dev plans/contracts/strategies.md`; decision 0011.
- **The ideas list is on hold** (the owner: polish what exists first).

## 4. First job, then the order
1. `git fetch origin`, `git log -1 origin/main`, `gh pr list`, `/api/health`.
2. If PR #46 is open, ask the owner about it first. If it is merged, step 3, then mark decision 0011 accepted. Then ask
   which places on the site still need polish: which page, and what looks wrong. Don't guess, and don't
   start an idea unless they bring the list back. Before-and-after pictures go to them before a merge.
3. After a merge (`gh pr merge N --merge --match-head-commit <sha>`): smoke test, then `SITE=https://isaac.toys npm run
   e2e -- --fully-parallel --workers=4` (48 tests, about a minute).
4. Bing: has Bingbot read `/abyss-locusts`, `/cards`, `/pills` yet? RailQL `http{service=web client_ua=~*bingbot*}`.

## 5. Waiting on the owner (ask, do not decide)
The list in `docs/HANDOFF.md`: Request indexing in Search Console, a "could not load" line on the three older
list pages.

## 6. Environment and traps
- Suites: `cd web; npm run check`, `cd ../api; .venv\Scripts\python -m pytest -q -o addopts= <files>`, `ruff check .`,
  `ruff format --check .`, `mypy`. The whole API suite takes minutes: run it in parts, side by side. No Prettier.
- Automated Chrome here can lose its network while curl works: try `github.com` first (`docs/TESTING.md`, PR #45).
- Commit messages and PR bodies go in a file (`-F`, `--body-file`). `CLAUDE.md` and most of `dev plans/` are CRLF.
- Restart 8001 after every `npm run build` and wait for 200 before `npm run e2e`.
- Railway ids: `docs/DEPLOY.md`. Its `http` log drops the query string.

## 7. Where things are
Decisions `docs/decisions/0001`–`0011` (next `0012`). Evidence: `docs/TESTING.md`. Contracts:
`dev plans/contracts/`. Memory: `seventeenth-` and `eighteenth-session-promotion-candidates`. Next PR: 47 (check
`gh pr list --state all` first).

## 8. Promotion candidates for `knowledge/` (owner approves)
1. When automated browsers lose their network, hand each file over with Playwright's `route` and Node's `fetch`.
2. Test a spacing rule by collecting every page's value into one set and asserting it has one member.
3. Run a new layout test against the old live site: a fail-before that costs nothing.
4. An invalid CSS value (`safe space-between`) fails silently and the older rule wins: measure positions, not styles.
5. Look in every signed-in account before writing "not set up".
