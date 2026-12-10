# Starting prompt — isaac.toys (written 2026-12-10, end of the eleventh session)

Work in `C:\DEV\The-Synergizing-of-Isaac`. Read `CLAUDE.md`, then `docs/HANDOFF.md` (what exists).

## 1. What this is
`isaac.toys`: a free web companion for *The Binding of Isaac: Repentance*. React in `web/`, FastAPI in
`api/`, data in `data/`. **Live at <https://isaac.toys>** on Railway (deploys every push to `main`).
Public repo: CI is free and its full suite is the gate.

## 2. Rules beyond `CLAUDE.md`
- **Never merge, change Railway or GitHub settings, or spend on the AI without the owner's explicit OK.**
  A wiki check in `/admin` is a paid model call.
- Never list Railway variables (MCP or CLI): doing so prints the Anthropic key. Never handle `GITHUB_FOLD_TOKEN`.
- The wiki answers 403 to scripted requests from this PC. Read it in Chrome (`innerText`, `mw.config`), and
  never try other user agents. `@coderabbitai review` posts as the owner, so ask each time.

## 3. State when written (verify before trusting)
- `main` `48664b0`, today's manual fold (run 48554893182). Live: 478 synergies, 0 Community, AI on.
- **PR #24** `feat/repentance-plus-facts` → `main`: Repentance+ facts. CI 3 of 3 green, no review findings.
- **PR #25** `feat/pool-and-transformation-pages` → `feat/repentance-plus-facts` (stacked): pool and
  transformation pages, `/favicon.ico`, Isaac's wording, and this handoff. CI was running at close.
- Both, merged onto today's `main` in a throwaway branch, passed parity and the page tests.
- Keep `backup/community`. `community/fold-2026-12-10-48554893182-1` is merged.

## 4. First job, then the order
1. Check the state: `git fetch origin`, `git log -1 origin/main`, `gh pr list`, `/api/health`, and
   `gh pr checks 25`. If a fold landed since, merge it onto both PRs in a throwaway branch and run
   `python -m app.parity --check` (in `api/`).
2. Ask the owner to merge **#24, then #25**, and merge only on their word. After #24, GitHub moves #25 onto
   `main` without rerunning CI. Check that #25 still merges cleanly. Then check the deploy with probes only
   the change passes: `/pools/devil-room` answers 200, `/items/dry-baby` says "In Repentance+", and
   `/favicon.ico` answers 301.
3. Next from the assessment (`dev plans/assessment-2026-12-10-whats-next.md`), needing no decision:
   **#7 "Which should I take?"** and then **#8 the offline app (PWA)**, each a contract first, then its own PR.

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
  every `npm run build`.
- Repentance+ facts: `python scripts/gamedata.py import-game-files` (steps in `data/README.md`).

## 7. Where things are
Decisions `docs/decisions/0001`–`0009` (next `0010`). Evidence: `docs/TESTING.md`. Contracts:
`dev plans/contracts/`. Memory: `eleventh-session-promotion-candidates`. Next PR: 26.

## 8. Promotion candidates for `knowledge/` (owner approves)
1. A mirror's folder name can lie: its README says which folder the game reads.
2. A refresh must keep what it doesn't import: run it over the full file in a test.
3. A stacked PR's retarget reruns no CI: prove the merged result yourself.
4. A pipeline can land on `main` mid-session: merge it onto open branches before trusting them.
5. Tool-call text turns `\uXXXX` and `\\u` into characters: build backslashes with `chr(92)`.
