# Handoff — 2026-11-28 (eighth session, closed)

## State at the close (verified 2026-11-28, about 9:10 am EST / 14:10 UTC)

- **isaac.toys is live** from `main` at `50714ac` (PR #15). No PR is open apart from this handoff's.
  Live health: AI on, 719 items, **445 synergies**, **4 Community synergies, none checked yet**.
- Merged and live this session, each on green CI after Codex and CodeRabbit:
  - **#12** synergy submissions, the `/admin` inbox (publish = live from SQLite, marked Community), the
    weekly backup to `backup/community`, the AI read as JSON in sections (decision 0008).
  - **#13** the first three Community synergies folded into `data/synergies.json`, each checked against
    the wiki by hand: all three had a claim the wiki contradicts (`data/synergy-checks.md`).
  - **#14** the **wiki check in `/admin`** (`api/app/wiki.py`: the model writes from the members' wiki
    pages, never the submitted words; quotes looked up in what it saw), the **weekly fold** (Mondays 4:17
    am EST: checked live ones → branch → full CI → merge to `main`), a **"New synergy found" card** per
    AI find. Decision 0008 points 7–9; contract amendment of 2026-11-28.
  - **#15** **Google Analytics** through Tag Manager `GTM-KQ7CJK9M` (GA4 `G-Q3KQT0CFY6`): production pages
    only, never `/admin`; Consent Mode denies everything in the EEA, UK and Switzerland and ads everywhere;
    CSP allows only Google's documented tag hosts (decision 0009).
- The owner set `ADMIN_USERNAME` and `ADMIN_PASSWORD_HASH` on Railway (2026-11-28); `/admin` works.
- Merged branches still on GitHub: `data/first-community-synergies`, `feat/wiki-check-and-weekly-fold`,
  `feat/google-analytics` (the eight older ones were deleted with the owner's yes). Desktop app untouched.

## Verified

- Live: the 12-check smoke test; `/api/community`, `/api/admin/session`, `/admin` noindex; one paid
  analysis in the new JSON shape (a fresh answer with a verdict, sections and one find).
- Live in Chrome after #15: consent first, Tag Manager fired, the GA4 hit accepted (`g/collect` 204), no
  CSP refusal, no console error, no ad-host request (Google signals is on in GA4 but sends nothing).
- Local before each merge: API 290 tests (99.44%), web 211, every design gate, rendered contrast 0 failing
  on the new card and check panel (light and dark, 1440 and 390, a waiting copy of the gate), a dry run of
  `community-fold.sh` against a local copy of the site. Evidence: `docs/TESTING.md`.

## Not verified

- **The wiki check reading the wiki from Railway.** No real check has run: the owner's first click is the
  proof (about 1–2 cents each).
- **The weekly fold on GitHub** (`ci` → `land`, and Railway deploying a merge pushed by `GITHUB_TOKEN`). The
  backup workflow has never run. With nothing checked, Monday's run is backup only.

## Next steps

1. The owner checks the 4 live Community synergies in `/admin` (Live tab → Check against the wiki → Use
   this wording → Save). Polyphemus + Sacred Heart (S, "the multipliers stack") first.
2. Once one is checked: Actions → Community backup → Run workflow, and watch `fold`, `ci`, `land`.
3. Older candidates, none started: rename the tracker's older item names on the owner's word; a browser
   test of the AI panel with AI off; Firefox or WebKit in the browser test.

## Waiting on the owner

Delete the three merged branches? Switch on Railway's "Wait for CI"? Rename "1UP" and "Number two"? Check
3's other-network half (up to 12 paid analyses)? Turn Google signals off in GA4 (no ads; only if wanted)?

## Warnings

- Never list Railway variables: it prints the Anthropic key. Every push to `main` deploys, and the weekly
  fold pushes to `main` itself when CI passes.
- The repository does not let Actions open pull requests (`can_approve_pull_request_reviews: false`); the
  fold merges directly. Tests read the synergy count from the data, so a fold never edits a test.
- An AI-found synergy is a lead, not a fact: check it against the wiki before trusting it.
- CodeRabbit's free tier rate-limits often ("Review rate limited"); `@coderabbitai review` posts as the
  owner, so ask each time.
- `httpx` is a runtime requirement now (anthropic 2.x brings `httpx2`); `test_requirements.py` guards it.
- `tokens.css` writes the dark roles twice; edit both. Restart the 8001 server after every `npm run build`.
