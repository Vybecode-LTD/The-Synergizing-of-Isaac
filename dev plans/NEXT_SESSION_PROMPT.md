# Starting prompt — isaac.toys (written 2026-12-26, end of the seventeenth session)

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
- Page text comes from the game's own files, or is the site's own words for a sourced fact. Never copy wiki
  prose or External Item Descriptions (`docs/decisions/0010-text-sources.md`). A picture needs a written
  licence the site can use, or is drawn for the site (as the cards' and pills' are).
- PR #30 is another session's draft: don't push to it or close it without the owner. Keep `backup/community`.

## 3. State when written (verify before trusting)
- `main` `fdf56b7` (PR #44: a page for each of the 97 cards and runes and 50 pills), live: 719 items, 507 synergies,
  1,141 pages, AI on. All sent to IndexNow on 26 December (accepted); don't resend.
- Local branch `docs/pocket-pages-live`, not pushed: docs commits only, PR #44's live results. Branch from it.
- **PR #30** `test/choices-card-gaps`: another session's draft.

## 4. First job, then the order
1. `git fetch origin`, `git log -1 origin/main`, `gh pr list`, `/api/health`.
2. Done 2026-12-27: #44's live browser test, 35 of 35 in one run (`SITE=https://isaac.toys npm run e2e -- --fully-parallel
   --workers=4`, 52 s). If it hangs again: `docs/TESTING.md`, Known gaps, first.
3. Ask the owner which idea is next (`dev plans/ideas-2026-12-24.md`), and write its contract first.
4. If the owner has added `isaac.toys` to Search Console, ask to read it (crawl stats, page indexing).
5. Bing: by 27 December Bingbot had read none of PR #41's three list pages, nor `/cards` or `/pills`. Look again:
   RailQL `http{service=web client_ua=~*bingbot*}`.

## 5. Waiting on the owner (ask, do not decide)
The list in `docs/HANDOFF.md`: Search Console, the next idea, a "could not load" line on
the three older list pages.

## 6. Environment and traps
- Suites: `cd web; npm run check`, `cd ../api; .venv\Scripts\python -m pytest -q -o addopts= <files>`, `ruff check .`,
  `ruff format --check .`, `mypy`. The whole API suite takes minutes: run it in parts, side by side. No Prettier.
- Data: `python scripts/gamedata.py build`, `validate`, then `python -m app.parity` in `api/`.
- Commit messages and PR bodies go in a file (`-F`, `--body-file`). `CLAUDE.md` and `dev plans/` are CRLF.
- Restart 8001 after every `npm run build` and wait for 200 before `npm run e2e`.
- The data chunk is 442.8 kB of 500: the next big list needs a chunk of its own.
- Railway ids: `docs/DEPLOY.md`. Its `http` log drops the query string.
- Merge with `gh pr merge N --merge --match-head-commit <sha>` (merge commits, as before).

## 7. Where things are
Decisions `docs/decisions/0001`–`0010` (next `0011`). Evidence: `docs/TESTING.md`. Contracts:
`dev plans/contracts/`. Memory: `sixteenth-` and `seventeenth-session-promotion-candidates`. Next PR: 45 (check
`gh pr list --state all` first).

## 8. Promotion candidates for `knowledge/` (owner approves)
1. A repository's licence covers its author's work only: a mirror of a game's files cannot license the art.
2. Ask the "none found" question before the build starts, with the choices that are left.
3. A validator's message is an interface: tests that filter on its words break when a new check words it anew.
4. A smoke test that lists assets by name passes when a new one is missing: add the new one with it.
5. Neighbour links that run round the list are all returned; a window that stops at the ends is not.
