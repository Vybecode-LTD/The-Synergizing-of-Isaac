# Handoff — 2026-12-11 (eleventh session)

Earlier handoffs: `docs/archive/HANDOFF-ARCHIVE.md`. What each merged PR added: `docs/archive/STATE-HISTORY.md`.

## State (verified 2026-12-11, 3:45 pm EST / 20:45 UTC)

- **isaac.toys is live from `main` `51551ac`**. The owner said "go ahead and merge them", so PR #24 and then
  PR #25 were merged with merge commits, each pinned to the head its CI passed on. Railway deployed both
  (deployment `34c5addc` is SUCCESS), and CI on `main` is green for both merges. Their branches are deleted.
- Live health: AI on, 719 items, **478 synergies**, 0 Community.
- PR #26 (this handoff's first version) merged at `56a34f7`.
- **PR #27** `feat/which-should-i-take` → `main`: "Which should I take?" in the builder, the assessment's #7
  (`dev plans/contracts/which-should-i-take.md`). Browser only: no server, data or parity change. Not merged.
- The assessment's approved work is done: its small fixes, #2 (Repentance+ facts) and #3 (pool and
  transformation pages). `dev plans/assessment-2026-12-10-whats-next.md` has the order for the rest.

## Verified on live, after the deploy

- `/pools`, `/pools/devil-room`, `/transformations` and `/transformations/stompy` answer 200.
  `/pools/not-a-pool` and `/transformations/Guppy` answer 404. `/favicon.ico` answers 301 to `/favicon.svg`.
- Stompy's page says "3 in all, from 2 and more". Dry Baby says "In Repentance+: Devil deal price 1 heart
  container…". Brimstone links to `/pools/devil-room`. The sitemap has 988 entries.
- `SITE=https://isaac.toys npm run e2e`: 16 of 16 passed, none skipped.

## PR #27, verified locally (2026-12-11)

- Web 343 passed, lint, types, design audit; browser checks 18 of 18 on the built site; mutations 17 of 17
  (engine) and 8 of 8 (wiring); the contrast gate with four choices seeded, 0 failing (`docs/TESTING.md`).
- Before merging #25, it was combined with `main` in a throwaway branch: parity current, browse and parity
  tests 83 of 83, and the page tests passed. #25's own CI never saw the 2026-12-10 fold.

## Next steps

1. Merge PR #27 with the owner's OK, then check it live: the panel on `/?i=118` with two choices.
2. From the assessment, with no decision needed: **#8 the offline app (PWA)**, a contract first, then its PR.
3. Left out of #3: tag pages beyond transformations (food, batteries…). Books are covered by Bookworm.

## Waiting on the owner

The assessment's six questions: the text source for descriptions and character pages, a wiki-check budget,
a Steam key or keyless import, Pillow for share pictures, a Bag of Crafting spike, and Search Console. Should
the site's base switch from Repentance to Repentance+? Older ones: Railway's "Wait for CI", renaming "1UP" and
"Number two", check 3's other-network half (paid), and Google signals in GA4.

## Warnings

- The fold copies descriptions exactly, so read every checked synergy against its wiki pages first.
  "Run it now" merges into `main` and deploys, and it can land in the middle of a session.
- Railway deploys a merge before CI on `main` finishes ("Wait for CI" is off). Prove a merge's result first.
- Repentance+ data comes from `resources/` on the mirror's 1.9.7.15 branch. Its `resources-dlc3` folder is
  a stale copy. Never read Repentance+'s `players.xml`: it drops items the game now grants in code.
- The wiki answers 403 to scripted requests from this PC, so read it in Chrome. Never list Railway variables.
- Text written through tool calls turns `\uXXXX` into the character. Build escapes with `chr(92)`.
- Restart the 8001 server after every `npm run build`. `tokens.css` writes the dark roles twice.
