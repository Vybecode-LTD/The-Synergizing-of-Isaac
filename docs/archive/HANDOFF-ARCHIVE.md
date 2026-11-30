# Handoff archive

Earlier handoffs, newest first, moved verbatim from `docs/HANDOFF.md` when a session replaced it.

---

# Handoff — 2026-11-28 (ninth session)

## State (verified 2026-11-28, about 9:50 am EST / 14:50 UTC)

- **isaac.toys is live** from `main` at `75f9650`, the first fold's merge (run 46155973486), deployed by
  Railway. Live health: AI on, 719 items, **449 synergies**, **0 Community**.
- Open: **PR #17** (this handoff): two missing full stops in the folded descriptions, and the docs now say
  the fold is proven. Not merged.
- This session: the owner checked all 4 Community synergies in `/admin` (the first real wiki checks from
  Railway; all came back "from each page's effects"). Each was read against the wiki revisions it cites:
  three held, and My Reflection + Number One had left out My Reflection's own 2x + 1.5 range (Repentance), so
  the owner rewrote it (rating C). Then Community backup was run by hand: `backup`, `fold`, `ci`, `land` all
  green, and Railway deployed the bot's merge.
- Merged branches still on GitHub: `data/first-community-synergies`, `feat/wiki-check-and-weekly-fold`,
  `feat/google-analytics`, `docs/handoff-2026-11-28`. `backup/community` is the weekly backup's home: keep it.

## Verified

- The wiki check from Railway: 4 checks saved, each with the page revisions it read.
- The fold end to end (run 46155973486): every CI step ran (the one skip saves traces on failure only); the
  merge `75f9650` reached `main`; Railway deployed it; `/api/community` is empty.
- The folded words against the cited revisions, read in Chrome as raw wikitext (keeps the Repentance
  markers). The Damage page confirms Polyphemus ×2 and Sacred Heart ×2.3 stack.
- PR #17 locally: `validate` 0 problems, parity snapshot unchanged, the API and web suites (`docs/TESTING.md`).

## Not verified

- **The schedule itself:** Monday 2026-11-30, 4:17 am EST. With 0 Community it backs up the now-empty list
  and stops; `ci` and `land` show as skipped.
- PR #17's CI and reviews (pending at the close).

## Next steps

1. PR #17: CI, Codex and CodeRabbit, then the owner's OK to merge.
2. After Monday: `gh run list --workflow community-backup.yml` should show a green scheduled run.
3. Older candidates, none started: rename the tracker's older item names on the owner's word; a browser
   test of the AI panel with AI off; Firefox or WebKit in the browser test.

## Waiting on the owner

Delete the four merged branches? Switch on Railway's "Wait for CI"? Rename "1UP" and "Number two"? Check
3's other-network half (up to 12 paid analyses)? Turn Google signals off in GA4 (no ads; only if wanted)?
Remove the stale local `foldtest` git remote (it points at a deleted scratchpad; local only)?

## Warnings

- **The wiki answers 403 to scripted requests from this PC.** Read it in Chrome (its check clears by
  itself); `index.php?title=<Page>&oldid=<rev>&action=raw` keeps the `{{dlc|r}}` markers that the rendered
  text drops. Do not try other user agents.
- The fold copies descriptions exactly. Read every checked one against its pages before running it.
- Never list Railway variables: it prints the Anthropic key. Every push to `main` deploys, and the fold
  pushes to `main` itself when CI passes. Actions cannot open pull requests here, so the fold merges.
- An AI-found synergy is a lead, not a fact. CodeRabbit's free tier rate-limits often; `@coderabbitai
  review` posts as the owner, so ask each time.
- `tokens.css` writes the dark roles twice; edit both. Restart the 8001 server after every `npm run build`.
