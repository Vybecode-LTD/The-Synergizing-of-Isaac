# Handoff — 2026-12-16 (thirteenth session: SEO)

Earlier handoffs: `docs/archive/HANDOFF-ARCHIVE.md`. What each merged PR added: `docs/archive/STATE-HISTORY.md`.

## State (verified 2026-12-16, about 11 am EST / 16:00 UTC)

- **isaac.toys is live from `main` `6894062`**, the weekly fold of 14 December (484 to 490 synergies). Live
  health: AI on, 719 items, 490 synergies, 0 Community.
- **PR #35** (`feat/seo-session`): the owner asked for a complete SEO session. Open, **waits for the owner's OK
  to merge**; nothing of it is live. Findings, evidence, changes and the owner's steps:
  `dev plans/seo-2026-12-16.md`.
- **PR #30** (`test/choices-card-gaps`): another session's draft. Waits for the owner.

## What PR #35 changes

Pages with no known synergies stop saying so in Google (701 of 941 did); pages say more of what the data holds
and link six neighbours; crawlers are not sent to `/?i=…` copies of the builder; `HEAD` answers; the canonical
follows the page inside the app; the fold stamps the data's date; `python -m app.indexnow` can tell Bing. No
new facts, no new dependency, no setting to change on Railway.

Proven on the built site: crawl 989 of 989 at 200, browser 23 of 23, smoke 13 of 13, contrast 0 failing on seven
pages, mutations 22 of 22. Lighthouse was not run (the tool was refused), so there is no performance score.

## Next steps

1. After the owner merges #35: wait for the deploy, then `app.smoke https://isaac.toys --ai skip --indexable`,
   `SITE=https://isaac.toys npm run e2e`, `curl -I` on a page (200, it was 405), and the key file
   (`/<KEY>.txt`, `api/app/indexnow.py`). Then ask for the OK to run `app.indexnow … --send`.
2. About the end of December: measure again, as the report's last section says.
3. Once the owner has sent and closed a real report, mark `dev plans/contracts/this-looks-wrong.md` done.
4. Tag pages beyond transformations (books, food, batteries…) and quality pages: the report says why. A
   contract and the owner's OK first.

## Waiting on the owner

- From the SEO report: Bing Webmaster Tools (**Bingbot has never come since 26 November**), the `issac.toys`
  redirect (it shows a parking page), `www`, links from other sites, the GitHub repository's website,
  description and topics, and whether a session may read Search Console.
- The assessment's questions: the text source (401 items are still under 100 words without it), a wiki-check
  budget, a Steam key or keyless import, Pillow for share pictures, a Bag of Crafting spike.
- PR #30: finish, merge or close it? Should the base switch from Repentance to Repentance+?
- Older: Railway's "Wait for CI", renaming "1UP" and "Number two", check 3's other-network half (paid),
  Google signals in GA4.

## Warnings

- The IndexNow key is in the repository on purpose: the protocol publishes it. It is not a secret.
- Titles and descriptions have a second template for pages with no synergies (`titlesNone`, `descriptionNone` in
  `data/content/pages.json`), on both sides. A new page type with a count needs one too.
- `TestClient` drops a `HEAD` answer's body, so a test through it cannot prove there is none.
- Nothing tells the owner a report has arrived: the count is on `/admin`'s Reports tab. Reports are in the live
  SQLite file only; the weekly backup leaves them out on purpose (it is public).
- `npm run e2e` must never press Send with a reason the form accepts: the same test runs against live. An empty
  `SITE=` is not the same as unset: every check fails.
- On a busy PC Vitest workers time out before a test starts: `--maxWorkers=1 --testTimeout=60000`. A mutation
  script must tell that apart from a failed test, and prove the unbroken tests pass first.
- CI's API job runs `ruff format --check` as well as `ruff check`. Check `gh pr list --state all` before writing
  a PR number into docs.
- The fold copies descriptions exactly, so read every checked synergy against its wiki pages first. "Run it now"
  merges into `main` and deploys, and it can land in the middle of a session.
- Railway deploys a merge before CI on `main` finishes ("Wait for CI" is off). Prove a merge's result first.
- Unlock ticks live only in the visitor's browser, under `isaac-toys:unlocks:v1`: never rename the key.
- The wiki answers 403 to scripted requests from this PC, so read it in Chrome. Never list Railway variables.
- `dev plans/` working copies and `CLAUDE.md` are CRLF: patch scripts must normalise.
- Restart the 8001 server after every `npm run build`, and wait for 200 before `npm run e2e`.
