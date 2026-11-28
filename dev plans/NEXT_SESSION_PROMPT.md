# Starting prompt — isaac.toys (written 2026-11-28, end of the eighth session)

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
- An AI-found synergy is a lead, not a fact: check it against the wiki for Repentance first.
- Wait for a real CodeRabbit review before merging ("Review rate limited" is not one); `@coderabbitai
  review` posts as the owner, so ask each time.

## 3. State when written (verify before trusting)
- `main` `50714ac` (PR #15, merged 2026-11-28 9:02 am EST), live and verified in Chrome. Open: only the
  docs PR carrying this file and the handoff (PR #16), if not yet merged.
- Live: 445 synergies; **4 Community synergies, 0 checked** (published before the check existed).
- **Unproven:** a real wiki check from Railway (none run yet), and the weekly fold on GitHub (the backup
  workflow has never run; Monday 2026-11-30 4:17 am EST is its first scheduled run).
- Google Analytics: container `GTM-KQ7CJK9M`, GA4 `G-Q3KQT0CFY6` with Google signals on (sends nothing
  while ad consent is denied).
- Merged branches still on GitHub: `data/first-community-synergies`, `feat/wiki-check-and-weekly-fold`,
  `feat/google-analytics`.

## 4. First job, then the order
1. Check the state above (`git log -1 origin/main`, `gh pr list`, `/api/health`, `/api/community`), and
   whether Monday's `Community backup` run happened and what `fold`, `ci` and `land` did
   (`gh run list --workflow community-backup.yml`).
2. If the owner has checked a Community synergy, confirm the check reads well and, with their OK, run the
   workflow by hand to prove the fold end to end. If a check failed with `wiki_unreachable`, diagnose the
   wiki fetch from Railway (logs via the Railway MCP) before anything else.
3. Then section 5's questions; then the handoff's older candidates.

## 5. Waiting on the owner (ask, do not decide)
Delete the three merged branches? Railway's "Wait for CI"? Rename "1UP" and "Number two" at the source?
Check 3's other-network half (up to 12 paid analyses)? Turn Google signals off in GA4?

## 6. Environment and traps
- Start: `cd web; npm run check`, then `cd ../api; .venv\Scripts\python -m pytest --cov`; CI also runs
  `ruff format --check`.
- Patch scripts: the Write tool, never a heredoc (backslashes are lost), and open files with `newline="\n"`
  (`Path.write_text` writes CRLF here).
- The rendered-contrast gate measures right after a click; for states drawn after a fetch, use a copy
  that waits and logs which elements were on screen (`docs/TESTING.md`).
- Before removing a worktree that holds a junction, `cmd /c rmdir` the junction first.

## 7. Where things are
Decisions `docs/decisions/0001`–`0009`, next `0010`. Evidence: `docs/TESTING.md`. Contract:
`dev plans/contracts/synergy-submissions.md`. Memory: `2026-11-28-promotion-candidates`. Next PR: 17.

## 8. Promotion candidates for `knowledge/` (owner approves)
1. `Path.write_text` writes CRLF on Windows; patch scripts open with `newline="\n"`.
2. A `--settle` option and a per-state element log for the rendered-contrast gate.
3. Guard runtime requirements with a test: every package `app/` imports must come from `requirements.txt`.
4. A public GTM container (`gtm.js?id=`) shows its GA4 id and settings, such as Google signals.
5. Unlink junctions before `git worktree remove` on Windows.
