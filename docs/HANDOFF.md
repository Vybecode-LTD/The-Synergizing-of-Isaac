# Handoff — 2026-12-24 (fifteenth session: what the game says, how unlocks are earned, ideas)

Earlier handoffs: `docs/archive/HANDOFF-ARCHIVE.md`. What each merged PR added: `docs/archive/STATE-HISTORY.md`.

## State (verified 2026-12-24, late evening EST)

- **isaac.toys is live from `main` `d500791`** (PR #38's docs merge; code and data are those of `d9029ce`): AI on,
  719 items, 507 synergies, 0 Community waiting (`/api/health`). It does not have PR #39: its item pages hold no
  "What the game says" (checked: 0 matches on `/items/the-inner-eye`).
- **PR #39** (`feat/game-words-and-unlocks` → `main`): this session's work, pushed once at its end. **Waits for the
  owner.** Merging it deploys it and is the owner's yes to decision 0010 (where page text may come from). Read its
  CI with `gh pr checks 39` before asking.
- **PR #30** (`test/choices-card-gaps`): another session's draft. Waits for the owner.

## What PR #39 adds

The owner asked for three things (2026-12-24): fuller item descriptions, how each unlockable is earned, and ideas.

1. **"What the game says"** on every item page and 181 of 188 trinket pages: Repentance+'s own description lines
   (`info_display.xml`, version 1.9.7.15), the lines that need another copy, another item, a character or a golden
   trinket, the Abyss locust (718 items) and the Book of Virtues wisp (166). **Birthright** on all 34 character
   pages. The same lines are in the crawler copy. Data: `data/details.json`, built from
   `data/sources/game-descriptions.json`; the app loads it on demand in its own chunk, and the server sends each
   page its own entry so nothing shifts.
2. **How every achievement is earned**: 641 of 641 (245 before). The 396 the game's files do not explain are in
   `data/unlock-conditions.json`: the wiki's facts, in the site's words. Every Unlock line and `/unlocks` row has one.
3. **Ideas**: `dev plans/ideas-2026-12-24.md`. First pick: follow a run live by reading the game's `log.txt` in
   the browser, which no Isaac site does. Nothing in it is built.

Contract: `dev plans/contracts/game-descriptions.md`. Decision: `docs/decisions/0010-text-sources.md` (proposed).
No new dependency, no Railway setting, no paid call. What was proven: `docs/TESTING.md`.

## Next steps

1. When the owner merges #39: wait for Railway, then prove it. `curl https://isaac.toys/items/the-inner-eye`
   must hold "What the game says" (it does not today), then `SITE=https://isaac.toys npm run e2e` and
   `app.smoke https://isaac.toys --ai skip --indexable`. Then move its entry into `STATE-HISTORY.md`, set decision
   0010 to accepted, and update `CLAUDE.md`'s state, in the next feature's PR.
2. Ask the owner which idea to build. Write its contract first.
3. See whether Bing crawls now: RailQL `http{service=web client_ua=~*bingbot*}`, a day at a time. It must find
   the key-file request of 16 December, 20:57 UTC; if it does not, the query is wrong.
4. Measure the SEO work again (due now): the last section of `dev plans/seo-2026-12-16.md`. With #39 an item page
   gains 25 words at the median and a trinket page 40, and words are what the report said those pages lacked.
5. Small: the tests that add The Sad Onion + The Inner Eye, Spoon Bender or Cricket's Head should pick unused pairs.
6. Once the owner has sent and closed a real report, mark `dev plans/contracts/this-looks-wrong.md` done.

## Waiting on the owner

- **PR #39**: merge it, or say what to change. Decision 0010 with it: the game's own lines and wiki facts in the
  site's words are fine; wiki prose (CC BY-SA) and External Item Descriptions (no licence) are not copied.
- Which of the ideas to build, and for the run tracker whether Chrome and Edge only is acceptable.
- Cards, runes and pills: their lines are imported (97 and 50) and shown nowhere. Pages for them?
- From the SEO report: Bing Webmaster Tools, the `issac.toys` redirect, `www`, links from other sites, the GitHub
  repository's website, description and topics, whether a session may read Search Console.
- From the assessment: a wiki-check budget, a Steam key or keyless import, Pillow for share pictures, a Bag of
  Crafting spike. (Its text-source question is what decision 0010 answers.)
- Reword the 4 live descriptions that say "the excerpts"? (`grep -n excerpts data/synergies.json`)
- Delete the three branches the failed folds left (`community/fold-2026-12-22-…-1`)?
- PR #30: finish, merge or close it? Should the base switch from Repentance to Repentance+?
- Older: Railway's "Wait for CI", renaming "1UP" and "Number two", check 3's other-network half (paid), GA4.

## Warnings

- **The description lines are Repentance+ 1.9.7.15's.** Repentance 1.7.9b has no such file, and a number can
  differ there: the page says so. The wording is Nicalis's own, short, and sometimes terse.
- `details.json` and `achievements.json` are generated. A reworded label word in `pages.json`'s `details` block
  needs `build`, or `validate` fails. A new achievement fails `validate` until `unlock-conditions.json` has it.
- The 396 conditions were read from the wiki once (Achievements, revision 276563). Nothing re-checks them.
- A test that copies `data/` must keep `sources/`: `validate` reads it.
- Stopping a mutation run mid-mutation leaves the source mutated (it happened to `scripts/gamedata.py`): restore
  from the run's backup in `%TEMP%\tmp*`, then `validate`.
- `rendered_contrast.mjs --hover-every-state` on `/unlocks` (641 rows) does not finish. `/unlocks` was not measured.
- The IndexNow key is in the repository on purpose. `get-logs` with `@clientUa:bingbot` finds nothing: use RailQL.
- `npm run e2e` must never press Send with a reason the form accepts: the same test runs against live.
- On a busy PC Vitest workers time out before a test starts: `--maxWorkers=1 --testTimeout=60000`.
- CI's API job runs `ruff format --check` as well as `ruff check`. Check `gh pr list --state all` before writing
  a PR number into docs.
- A test must not name an item as having no synergies: a fold can give it one.
- "Run it now" on `/admin` merges into `main` and deploys, and can land in the middle of a session. Railway
  deploys a merge before CI on `main` finishes.
- Unlock ticks live only in the visitor's browser, under `isaac-toys:unlocks:v1`: never rename the key.
- The wiki answers 403 to scripted requests from this PC, so read it in Chrome. Never list Railway variables.
- `dev plans/` working copies and `CLAUDE.md` are CRLF: patch scripts must normalise.
- Restart the 8001 server after every `npm run build`, and wait for 200 before `npm run e2e`.
