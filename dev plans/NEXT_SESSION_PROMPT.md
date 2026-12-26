# Starting prompt — isaac.toys (written 2026-12-25, end of the sixteenth session)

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
  licence the site can use.
- PR #30 is another session's draft: don't push to it or close it without the owner. Keep `backup/community`.

## 3. State when written (verify before trusting)
- `main` `0dd5b73` (PR #42, docs; the code is PR #41's), live: 719 items, 507 synergies, 0 Community, AI on,
  992 pages. IndexNow sent 25 December, 17:13 UTC.
- **PR #43** `docs/seo-remeasure` → `main`: docs only (the SEO re-measure, the contract below, the handoff,
  this prompt). Pushed once; the owner said to merge it when green, so expect it merged and `main` one merge
  commit past `0dd5b73`.
- **PR #30** `test/choices-card-gaps`: another session's draft.
- SEO measured again 25 December: `dev plans/seo-2026-12-16.md`, last section; the handoff has the short form.

## 4. First job, then the order
1. `git fetch origin`, `git log -1 origin/main`, `gh pr list`, `/api/health`. If #43 is still open and green,
   ask the owner to merge it (docs only; a merge redeploys the same code).
2. **Build `dev plans/contracts/cards-runes-pills-pages.md`** (approved 25 December; PR 44): a page for each
   of the 97 cards and runes and 50 pills, and two lists. **Pictures first** (its §2): look for the game's
   pocket-item art under a written licence the site can use. None found: stop and tell the owner before
   building text-only pages. Then the import, the build, and the pages on both sides, tests first.
3. If the owner has added `isaac.toys` to Search Console, ask to read it (crawl stats, page indexing).
4. Bing: has Bingbot read the three list pages of PR #41? RailQL `http{service=web client_ua=~*bingbot*}`.

## 5. Waiting on the owner (ask, do not decide)
The list in `docs/HANDOFF.md`: Search Console (the clicks are there), a "could not load" line for a list page,
which idea follows the cards pages, the SEO report's other steps.

## 6. Environment and traps
- Suites: `cd web; npm run check`, `cd ../api; .venv\Scripts\python -m pytest --cov`, `ruff format --check .`.
  `-q` prints no summary line: add `-o addopts=`. On a busy PC: `npx vitest run --maxWorkers=1`. No Prettier here.
- Data: `python scripts/gamedata.py build`, `validate`, then `python -m app.parity` in `api/`.
- Commit messages and PR bodies go in a file (`-F`, `--body-file`). `CLAUDE.md` is CRLF.
- Restart 8001 after every `npm run build` and wait for 200 before `npm run e2e`.
- The contrast gate cannot fill a filter and stalls on long lists: retry a load, never a failure (handoff).
- Railway ids: `docs/DEPLOY.md`. Its `http` log drops the query string (handoff, Warnings).
- Merge with `gh pr merge N --merge --match-head-commit <sha>` (merge commits, as before). GitHub's deployment
  status for the merge commit says when Railway has it.

## 7. Where things are
Decisions `docs/decisions/0001`–`0010` (next `0011`). Evidence: `docs/TESTING.md`. Contracts:
`dev plans/contracts/`. Memory: `fifteenth-` and `sixteenth-session-promotion-candidates`. Next PR: 44 (check
`gh pr list --state all` first).

## 8. Promotion candidates for `knowledge/` (owner approves)
1. Check a recommendation against the vendor's own guide before the owner is asked to choose.
2. Prove a log query on a number the earlier report holds before trusting what it says now.
3. An edge log's path may drop the query string: count parameters in the app's own access log.
4. A `site:` check means little alone: pair it with the crawler's last request for that page.
5. Before a contract names a page per thing, read the names from the source: clashes and odd slugs show at once.
