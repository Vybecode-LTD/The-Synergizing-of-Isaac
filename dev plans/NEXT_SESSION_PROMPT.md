# Starting prompt — isaac.toys (written 2026-11-28, end of the ninth session)

Work in `C:\DEV\The-Synergizing-of-Isaac`. Read `CLAUDE.md`, then `docs/HANDOFF.md`. This file says what to
do next; those say what exists.

## 1. What this is
`isaac.toys`: a free web companion for *The Binding of Isaac: Repentance*. React in `web/`, FastAPI in
`api/`, data in `data/`. **Live at <https://isaac.toys>** on Railway (ids in `docs/DEPLOY.md`), which deploys
every push to `main`, including the weekly fold's own merge.

## 2. Rules beyond `CLAUDE.md`
- **Never merge, change Railway or GitHub settings, or spend on the AI without the owner's explicit OK.**
  A wiki check in `/admin` is a paid model call; so is `dev plans/tools/limit_check.py`.
- Never list Railway variables (MCP or CLI): it prints the Anthropic key.
- An AI-found or wiki-checked synergy is a lead, not a fact: read it against the wiki for Repentance before
  it is folded. The fold copies the words exactly.
- The wiki answers 403 to scripted requests from this PC: read it in Chrome (`action=raw` keeps the
  Repentance markers). Never try other user agents to get round it.
- Wait for a real CodeRabbit review before merging ("Review rate limited" is not one); `@coderabbitai
  review` posts as the owner, so ask each time.

## 3. State when written (verify before trusting)
- `main` `75f9650`: the first fold's merge (run 46155973486, by hand), deployed. Live: 449 synergies,
  0 Community.
- Open: **PR #17** (branch `data/fold-proven`): two full stops in folded descriptions, docs say the fold
  is proven. Awaiting CI, reviews and the owner's OK.
- Proven 2026-11-28: the wiki check from Railway, and the fold end to end. **Unproven:** the schedule itself;
  its first run is Monday 2026-11-30 4:17 am EST (backup only, since nothing is Community).
- Merged branches still on GitHub: `data/first-community-synergies`, `feat/wiki-check-and-weekly-fold`,
  `feat/google-analytics`, `docs/handoff-2026-11-28`. Keep `backup/community`.
- Local only: a stale `foldtest` git remote pointing at a deleted scratchpad.

## 4. First job, then the order
1. Check the state above (`git log -1 origin/main`, `gh pr list`, `/api/health`), and whether Monday's
   scheduled `Community backup` ran green (`gh run list --workflow community-backup.yml`).
2. PR #17: read its CI and reviews; merge only on the owner's OK.
3. If the owner has published and checked new Community synergies, read each against the wiki revisions its
   check cites (`/api/community` lists them) before the next Monday, and tell the owner what does not hold.
4. Then section 5's questions; then the handoff's older candidates.

## 5. Waiting on the owner (ask, do not decide)
Delete the four merged branches? Railway's "Wait for CI"? Rename "1UP" and "Number two" at the source?
Check 3's other-network half (up to 12 paid analyses)? Turn Google signals off in GA4? Remove the local
`foldtest` remote?

## 6. Environment and traps
- Start: `cd web; npm run check`, then `cd ../api; .venv\Scripts\python -m pytest --cov`; CI also runs
  `ruff format --check`.
- Patch scripts: the Write tool, never a heredoc (backslashes are lost), and open files with `newline="\n"`
  (`Path.write_text` writes CRLF here).
- Chrome on wiki.gg: the "Just a moment" page clears by itself in a few seconds; `get_page_text` drops the
  `{{dlc|...}}` markers, so read `index.php?title=<Page>&oldid=<rev>&action=raw`, or `fetch()` it from the
  wiki tab with `javascript_tool` and filter lines.
- A `GITHUB_TOKEN` push to `main` starts no CI there; the fold's CI runs on its branch first.

## 7. Where things are
Decisions `docs/decisions/0001`–`0009`, next `0010`. Evidence: `docs/TESTING.md`. Contract:
`dev plans/contracts/synergy-submissions.md`. Memory: `ninth-session-promotion-candidates`. Next PR: 18.

## 8. Promotion candidates for `knowledge/` (owner approves)
1. wiki.gg refuses scripted reads from this PC; read raw wikitext in Chrome, which keeps the DLC markers.
2. A wiki-checked description can still contradict the wiki; read it against the cited pages before a fold.
3. `Path.write_text` writes CRLF on Windows; patch scripts open with `newline="\n"`.
4. Guard runtime requirements with a test: every package `app/` imports must come from `requirements.txt`.
5. Unlink junctions before `git worktree remove` on Windows.
