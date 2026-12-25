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
- The wiki answers 403 to scripts here: read it in Chrome, and never try other user agents.
  `@coderabbitai review` posts as the owner, so ask each time.
- Page text comes from the game's own files, or is the site's own words for a sourced fact. Never copy wiki
  prose or External Item Descriptions (`docs/decisions/0010-text-sources.md`).
- PR #30 is another session's draft: don't push to it or close it without the owner. Keep `backup/community`.

## 3. State when written (verify before trusting)
- `main` `59a2941` (PR #40, docs only, on PR #39's code), deployed and healthy: 719 items, 507 synergies,
  0 Community, AI on.
- **PR #41** `feat/game-lines-and-lookups` → `main`: open, pushed once, the checkout is on its branch. The
  game's lines in the builder, search by them, and `/abyss-locusts`, `/book-of-virtues-wisps`, `/birthright`.
  **Not merged, not live**: the live `/abyss-locusts` answered 404 when this was written. Local results: web 545
  tests, API 605, browser test 31 of 31, smoke 14 of 14, 16 of 16 mutations caught. Its CI ran after this.
- **PR #30** `test/choices-card-gaps`: another session's draft.

## 4. First job, then the order
1. `git fetch origin`, `git log -1 origin/main`, `gh pr view 41`, `gh pr checks 41`, the Codex review on it.
   Red CI or a real finding: fix with a test, one push. Green: ask the owner to merge.
2. If #41 is merged: prove it live (`docs/HANDOFF.md`, Next steps 2), then ask whether IndexNow may send the
   three addresses. Mark the contract done, add #41 to `STATE-HISTORY.md` and fix `CLAUDE.md`'s #41 line in the
   next PR, not one of their own.
3. Bing: does Bingbot crawl since the 16 December send? Then measure the SEO work again (both in the handoff).
4. Ask which idea is next (the owner accepted Chrome and Edge only for the run tracker). Contract first
   (`C:\DEV\_templates\feature-CONTRACT.md`), the owner's OK, then its PR.

## 5. Waiting on the owner (ask, do not decide)
The list in `docs/HANDOFF.md`: the merge of #41 first, then IndexNow, the "could not load" line for a list page,
pages for cards and pills, which idea is next.

## 6. Environment and traps
- Suites: `cd web; npm run check`, `cd ../api; .venv\Scripts\python -m pytest --cov`, `ruff format --check .`.
  `-q` prints no summary line: add `-o addopts=`. On a busy PC: `npx vitest run --maxWorkers=1`. No Prettier here.
- Data: `python scripts/gamedata.py build`, `validate`, then `python -m app.parity` in `api/`.
- Commit messages and PR bodies go in a file (`-F`, `--body-file`). `CLAUDE.md` is CRLF.
- Restart 8001 after every `npm run build` and wait for 200 before `npm run e2e`.
- The contrast gate cannot fill a filter and stalls on long lists; a load that times out may be the PC, so
  retry the load, never a failure (handoff, Warnings).
- Merge with `gh pr merge N --merge --match-head-commit <sha>` (merge commits, as before).

## 7. Where things are
Decisions `docs/decisions/0001`–`0010` (next `0011`). Evidence: `docs/TESTING.md`. Contracts:
`dev plans/contracts/`. Memory: `fifteenth-` and `sixteenth-session-promotion-candidates`. Next PR: 42 (check
`gh pr list --state all` first).

## 8. Promotion candidates for `knowledge/` (owner approves)
1. Under `MemoryRouter`, jsdom's address stays `/`: code that reads `location` itself needs `history.replaceState`.
2. To hold a lazy chunk back in Playwright, block the service worker for that test, then route the chunk.
3. A mutation script finds every anchor before it writes one, and calls the venv's Python by absolute path.
4. A gate option `selector=value` splits at the last `=`; print how many elements were measured.
5. Print which browser a gate launched; retry a load timeout, never a contrast failure.
