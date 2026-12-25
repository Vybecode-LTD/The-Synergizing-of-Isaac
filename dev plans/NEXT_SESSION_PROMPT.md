# Starting prompt — isaac.toys (written 2026-12-24, end of the fifteenth session)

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
  prose or External Item Descriptions (`docs/decisions/0010-text-sources.md`, proposed).
- PR #30 is another session's draft: don't push to it or close it without the owner. Keep `backup/community`.

## 3. State when written (verify before trusting)
- `main` `d500791`, live: 719 items, 507 synergies, 0 Community, AI on. It does not have PR #39.
- **PR #39** `feat/game-words-and-unlocks` → `main`: "What the game says" on item and trinket pages, Birthright
  for characters, how all 641 achievements are earned, the ideas document. Open, pushed once; the checkout is
  on its branch. Its CI ran after this was written.
- **PR #30** `test/choices-card-gaps`: another session's draft.

## 4. First job, then the order
1. `git fetch origin`, `git log -1 origin/main`, `gh pr list`, `gh pr checks 39`, `/api/health`. If #39 is open
   and green, ask the owner to merge it; if CI is red, fix it first, in one push.
2. After the merge, prove the deploy (`docs/HANDOFF.md`, next step 1): the live Inner Eye page must hold "What
   the game says", which it did not on 24 December. Then live `npm run e2e` and `app.smoke`.
3. Ask the owner which idea from `dev plans/ideas-2026-12-24.md` to build (first pick: follow a run live from
   the game's `log.txt`). Contract first (`C:\DEV\_templates\feature-CONTRACT.md`), the owner's OK, then its PR.
   Fold #39's "merged" doc updates into that PR.
4. Bing: does Bingbot crawl since the 16 December send? Then measure the SEO work again (both in the handoff).

## 5. Waiting on the owner (ask, do not decide)
The list in `docs/HANDOFF.md`: PR #39 and decision 0010 first, then which idea, then pages for cards and pills.

## 6. Environment and traps
- Suites: `cd web; npm run check`, `cd ../api; .venv\Scripts\python -m pytest --cov`, `ruff format --check .`.
  `-q` prints no summary line: add `-o addopts=`. On a busy PC: `npx vitest run --maxWorkers=1`.
- Data: `python scripts/gamedata.py build`, `validate`, then `python -m app.parity` in `api/`. `details.json` and
  `achievements.json` are generated; `unlock-conditions.json` is by hand.
- Commit messages and PR bodies go in a file (`-F`, `--body-file`). `CLAUDE.md` and `dev plans/` are CRLF.
- Restart 8001 after every `npm run build` and wait for 200 before `npm run e2e`.
- Never stop a mutation run mid-mutation without restoring the file it holds (handoff, Warnings).
- Merge with `gh pr merge N --merge --match-head-commit <sha>` (merge commits, as before).

## 7. Where things are
Decisions `docs/decisions/0001`–`0010` (next `0011`). Evidence: `docs/TESTING.md`. Contracts:
`dev plans/contracts/`. Memory: `fourteenth-` and `fifteenth-session-promotion-candidates`. Next PR: 40 (check
`gh pr list --state all` first).

## 8. Promotion candidates for `knowledge/` (owner approves)
1. Data a page loads on demand shifts the layout unless the server sends that page's slice with it.
2. Stopping a mutation run mid-mutation leaves the source mutated: restore from its backup, then validate.
3. A probe must count what it measured: one selected a heading by id and reported "no overflow" for a section.
4. A made-up fixture that borrows a real name becomes a "fact" in a docstring: use the real name or a fake one.
5. The contrast gate's `--hover-every-state` does not finish on a page with hundreds of controls.
