---
feature: Web app seams (AI analysis API, build links, data files, public URLs)
status: draft        # goal approved by the owner's answers on 2026-11-24; the rest awaits review in the PR
approved: 2026-11-24 (platform = web app, AI = owner pays and rate-limited)
plan: dev plans/README.md
pr: Vybecode-LTD/The-Synergizing-of-Isaac#1 (predicted)
---

# Contract: web app seams

## 1. Goal
A visitor builds a loadout in the browser, sees every curated synergy that applies, shares it by link, and
can ask for an AI read that the site pays for within a hard daily budget.

## 2. Interfaces

**Build link (public, permanent).** `/?c=<character slug>&i=<item ids>&t=<trinket ids>`, ids are the game's
own, joined by `.` in pick order. Unknown values are ignored, never an error. Limits: 16 items, 6 trinkets.
Code: `web/src/engine/buildCodec.ts` (`decodeBuild`, `encodeBuild`, `MAX_ITEMS`, `MAX_TRINKETS`).

**`POST /api/analyze`** (no auth). Request `{"character": str | null, "items": int[], "trinkets": int[]}`.
The server builds the prompt from its own data; no free text is accepted from the browser.

| Status | Body | When |
|---|---|---|
| 200 | `{"text": str, "cached": bool, "remaining": int, "limit": int}` | answered (fresh or from cache). Identical builds in flight share one model call; the waiter gets `cached: true` |
| 422 | `{"detail": {"code": "invalid", "message": str}}` | unknown id, over the limits, or nothing selected |
| 429 | `{"detail": {"code": "rate_limited" \| "budget_exhausted", "message": str}}` | visitor's or site's daily cap reached |
| 503 | `{"detail": {"code": "not_configured", "message": str}}` | no `ANTHROPIC_API_KEY` |
| 502 | `{"detail": {"code": "failed", "message": str}}` | the model call failed, for any reason; the visitor's count is refunded. The site's count is refunded too, unless the model did answer (declined, empty, or cut off at `AI_MAX_TOKENS`): that call may have been paid for, so it stays on the spending cap |

**`GET /api/health`** → `{"status": "ok", "ai": bool, "items": int, "synergies": int}`.

**Public pages** (each answers with real HTML for crawlers; anything else is a true 404):
`/`, `/items`, `/items/<slug>`, `/trinkets`, `/trinkets/<slug>`, `/characters`, `/characters/<slug>`,
`/synergies`, `/pools`, `/pools/<slug>`, `/transformations`, `/transformations/<slug>` (PR #25,
`contracts/pool-and-transformation-pages.md`), `/unlocks` (PR #31, `contracts/unlock-checklist.md`; each row
has the anchor `#achievement-<id>`, and the visitor's ticks stay in the browser under `isaac-toys:unlocks:v1`,
a JSON array of achievement ids), `/abyss-locusts`, `/book-of-virtues-wisps`, `/birthright` (PR #41,
`contracts/game-lines-and-lookups.md`: every item's Abyss locust, every active item's wisp, Birthright for
every character), `/cards`, `/cards/<slug>`, `/pills`, `/pills/<slug>` (PR #44,
`contracts/cards-runes-pills-pages.md`: runes and soul stones are under `/cards`), `/strategies`,
`/strategies/<character or path>` (PR #46, `contracts/strategies.md`), `/about`, plus `/sitemap.xml`, `/robots.txt`, `/llms.txt`.
Every `GET` page and file also answers `HEAD`, the same without the body. Production also answers
`/<IndexNow key>.txt` with the key (`api/app/indexnow.py`). `/favicon.ico` answers 301 to `/favicon.svg`. The installable app's files (PR #28,
`contracts/offline-app.md`): `/manifest.webmanifest` and `/sw.js`, both sent `no-cache`, and `/icons/*.png`.
`/items` and `/trinkets` take
`?q=<search>` (browser only: the server answers the bare page and canonical; `contracts/search-keywords.md`).

**The page's own lines, in the head.** An item, trinket, character, card or pill page, and each of the five list
pages made of the game's lines, carries `<script type="application/json" id="page-details" data-path="<its path>">`: that page's part
of `data/details.json`, in the file's shape (`contracts/game-descriptions.md`; a list page's part is one key
of every item's entry, every card's or pill's `lines`, or the whole Birthright map; only the card and pill
pages' blocks have the keys `cards` and `pills`). The app paints it at once and reads it only where
`data-path` is the address it is on (`readPageDetails`), then loads the whole file in its own chunk when
something asks for it (`useDetails(wanted)`). A strategy page does the same with `id="page-strategies"` and its part of
`data/strategies.json` (`readPageStrategies`, `useStrategies`).

**Environment (API).** `ANTHROPIC_API_KEY`, `AI_MODEL` (default `claude-opus-5-5`), `AI_EFFORT` (`low`),
`AI_MAX_TOKENS` (4000), `AI_PER_VISITOR_PER_DAY` (5), `AI_SITE_PER_DAY` (200), `CLIENT_IP_HEADER`
(`x-forwarded-for`; set `cf-connecting-ip` only when Cloudflare proxies the domain; an IPv6 visitor is
counted by /64, an IPv4 one by address), `SITE_URL` (`https://isaac.toys`),
`ENVIRONMENT` (`production` allows indexing), `DATA_DIR` (SQLite for cache and counters; a Railway volume),
`PORT`, `GITHUB_FOLD_TOKEN` and `GITHUB_REPO` (the `/admin` fold button, `contracts/manual-fold.md`). The
admin and submission variables, with every default, are in `docs/DEPLOY.md`.

## 3. Data
No database server. `DATA_DIR/isaac-toys.sqlite3`, created on start (`api/app/store.py`):

| Table | Column | Type | Null | Default / key |
|---|---|---|---|---|
| `analysis_cache` | `key` | TEXT | no | PK: sha256 of the model, the system prompt and the prompt text built for the sorted build, so a change to the data or the wording makes a new key |
| | `text` | TEXT | no | |
| | `created_at` | TEXT | no | ISO 8601 UTC |
| `usage` | `day` | TEXT | no | PK part: UTC date |
| | `visitor` | TEXT | no | PK part: salted hash of the IP, or `*` for the site total |
| | `count` | INTEGER | no | 0 |
| `meta` | `key`, `value` | TEXT | no | PK `key`; holds the random IP salt |

Game data: `data/*.json`, shapes in `web/src/engine/types.ts`; rules in `data/README.md`.

## 4. Files
`api/app/{main,settings,gamedata,analysis,store,inflight,pages,server_copy,parity}.py`, `api/tests/`, `web/src/api/analysis.ts`,
`web/src/components/builder/AiPanel.tsx`, `Dockerfile`, `railway.toml`.

## 5. Conventions this follows
Skills `railway-deploy-playbook` (bind `$PORT`, client IP behind the edge, never list variables),
`server-copy-for-crawlers`, `claude-api`, `verify-real-pass`; `C:\DEV\SEO_OPTIMIZATION.md`.

## 6. Non-goals
- No accounts, no server-side storage of builds or of visitors' own synergies.
- No free-text prompt to the model, and no streaming.
- No community submission of synergies to the shared list (still edited in `data/synergies.json`).
- The desktop app under `src/` is not changed.

## 7. Acceptance
- `api/tests/test_analyze.py`: limits, refund on failure (and none to the site for a paid one), cache hit
  costs nothing, a changed synergy is not answered from the cache, unknown ids rejected, the prompt contains
  only server data.
- `api/tests/test_pages.py`: one `h1`, canonical, valid JSON-LD and a real 404, per route type.
- `web/src/engine/*.test.ts`: link round-trip, matching, suggestions.
- Live: the builder at the dev URL shows synergies for `/?i=118.38` and the AI panel returns an answer once a
  key is set.

## 8. Open questions
- Which model pays its way: Opus 5.5 (about 2 cents an analysis), Sonnet 5.5 (about 1 cent) or Haiku 5.5
  (under a tenth of a cent)?
- Are 5 analyses per visitor and 200 per day for the whole site the right caps?
- Is the domain's spelling final (`isaac.toys`; `isaac.toys` was unregistered on 2026-11-24)?
- Will Cloudflare proxy the domain? It decides `CLIENT_IP_HEADER`.

## Changes after approval

- 2026-11-27: the non-goal "no community submission of synergies" is replaced by decision 0008
  (`contracts/synergy-submissions.md`); `/api/analyze` answers in sections (`read`, `found`), not `text`.
- 2026-12-12: `POST /api/reports` (no auth) takes a visitor's "This looks wrong" on a live synergy, and the
  database gains a `reports` table (`contracts/this-looks-wrong.md`, decision 0008 point 11).
- 2026-12-16 (PR #35): `HEAD` answers as `GET` does (it was 405), and production serves the IndexNow key
  file. The build link is unchanged, but the crawler copy no longer links to builds and the app marks its
  own links to them `nofollow`: each is a copy of `/` (`dev plans/seo-2026-12-16.md`).
