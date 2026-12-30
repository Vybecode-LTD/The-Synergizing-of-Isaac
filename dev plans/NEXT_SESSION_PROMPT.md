# Starting prompt — isaac.toys (written 2026-12-29, eighteenth session)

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
- **New features are pages people only read** (the owner): nothing to tick, track, upload or install.
- PR #30 is another session's draft: don't push to it or close it without the owner. Keep `backup/community`.

## 3. State when written (verify before trusting)
- `main` `ab5bba0` (PR #47), live: 719 items, 507 synergies, 1,186 pages, AI on.
- **PR #48** (`feat/guides`): `/rooms`, `/bosses`, `/challenges`, 1,360 pages. Waits for the owner's OK to merge.
  Contract: `dev plans/contracts/guides.md`.

## 4. First job, then the order
1. `git fetch origin`, `git log -1 origin/main`, `gh pr list`, `/api/health`.
2. PR #48, if it is still open: checks green and comments answered, then ask the owner to merge.
3. After a merge (`gh pr merge N --merge --match-head-commit <sha>`): smoke test, then `SITE=https://isaac.toys npm run
   e2e -- --fully-parallel --workers=4` (62 tests, about a minute). Record it in `docs/TESTING.md`. Then ask about IndexNow.
4. Ask what's next. Don't guess: which page to polish, or which new page to read.
5. Did the Monday backup run (4 January, 4:17 am EST)? Has Bingbot read `/strategies`, `/cards`, `/pills`?
   RailQL `http{service=web client_ua=~*bingbot*}`.

## 5. Waiting on the owner (ask, do not decide)
The list in `docs/HANDOFF.md`: Request indexing in Search Console, a "could not load" line on the three older list pages.

## 6. Environment and traps
- Suites: `cd web; npm run check`, `cd ../api; .venv\Scripts\python -m pytest -q -o addopts= <files>`, `ruff check .`,
  `ruff format --check .`, `mypy`. The whole API suite takes minutes: run it in parts, side by side. No Prettier.
- Automated Chrome here can lose its network while curl works: try `github.com` first (`docs/TESTING.md`, PR #45).
- Commit messages and PR bodies go in a file (`-F`, `--body-file`). `CLAUDE.md` and most of `dev plans/` are CRLF.
- Restart 8001 after every `npm run build` and wait for 200 before `npm run e2e`.

## 7. Where things are
Decisions `docs/decisions/0001`–`0011` (next `0012`). Evidence: `docs/TESTING.md`. Memory:
`eighteenth-session-promotion-candidates`. Next PR: 49 (check `gh pr list --state all` first).

## 8. Promotion candidates for `knowledge/` (owner approves)
1. When automated browsers lose their network, hand each file over with Playwright's `route` and Node's `fetch`.
2. Run a new layout test against the old live site: a fail-before that costs nothing.
3. A measurement on a stale build reads "0 faults": have the probe print how many things it measured.
4. Two real records with near-identical names (a card and its reversed twin) pass every name check: test the pair by hand.
5. Read an item's own wiki page raw before advising it: the rendered page hides which version a line is for.
