# CLAUDE.md — isaac.toys (repo: The-Synergizing-of-Isaac)

Project context for any Claude Code session here. The workspace rules in `C:\DEV\CLAUDE.md` load first;
this file adds only what is specific to this project.

## What this is

**isaac.toys** is a free web companion for *The Binding of Isaac: Repentance*. A visitor picks a character,
items and trinkets and sees every curated synergy that applies, which single pickup would complete another,
raw stat changes, transformation progress, and (on request) an AI read on the build. Every item, trinket and
character also has its own page. Unofficial fan project.

It replaced a desktop app (Avalonia, .NET 9) that still lives under `src/` and still builds, but is frozen:
it reads its own old data and gets no new work unless the owner asks.

## Current state (2026-12-29)

- **Live at `isaac.toys`** with AI on (Railway deploys every push to `main`), from `main` `ab5bba0`: 719
  items, 507 curated synergies, a page per item pool (24) and per transformation (15), what Repentance+
  changes on each item page, an unlock checklist kept in the browser (`/unlocks`), and it installs as an
  app that opens offline. Visitors send synergies; the owner publishes them at `/admin` as Community,
  checks them against the wiki, and the fold (Mondays 4:17 am EST, or **Run it now** on `/admin`'s Weekly
  fold card) moves the checked ones into `data/synergies.json` after the full CI (decision 0008).
- Any curated or Community synergy can be reported ("This looks wrong", PR #33, 2026-12-12); the owner reads
  reports at `/admin`'s Reports tab (decision 0008, point 11). PR #30 is another session's draft. What each
  merged PR added: `docs/archive/STATE-HISTORY.md`.
- PR #35 (live 2026-12-16) is the SEO session. Read `dev plans/seo-2026-12-16.md` before changing a title, description or
  public page: what search and AI engines see, what was fixed, and the owner's steps.
- PRs #39 and #41 (live 2026-12-25, decision 0010): the game's own lines on item, trinket and character pages and in the
  builder and search, how each achievement is earned, `/abyss-locusts`, `/book-of-virtues-wisps` and `/birthright`.
  Contracts: `dev plans/contracts/game-descriptions.md`, `game-lines-and-lookups.md`.
- PR #44 (live 2026-12-26): a page for each of the 97 cards and runes and 50 pills, and `/cards` and `/pills` (1,141
  pages in all), with pictures the site drew itself. Contract: `dev plans/contracts/cards-runes-pills-pages.md`.
- PR #45 (live 2026-12-27, the owner's ask): one layout for every page. Before changing a page's markup or spacing read
  `dev plans/contracts/layout-polish.md`: `.page`, `Section` and `Entity` set it, not the page.
- PRs #46, #47 (live 2026-12-29, decision 0011): `/strategies`, a page per character (34) and path (ten). `dev plans/contracts/strategies.md`.
- PR #49 (live 2026-12-30, decision 0012): a picture the site drew for every card, pill, room and challenge, from
  `dev plans/tools/draw_own_art.py`. Never the game's art. The bosses share a round badge with the owner's words on it.
- PR #48 (live 2026-12-29): `/rooms`, `/bosses` and `/challenges`, a page per
  room (25), boss (101) and challenge (45): 1,360 pages. Read-only by the owner's choice. Contract: `dev plans/contracts/guides.md`.
- PR #50 (live 2026-12-30, the owner's ask, decision 0013): `/mods`, a page per mod and its zip at
  `/downloads/<slug>.zip`. A mod that hasn't run in the real game is "In testing" and has no zip here. Contract: `dev plans/contracts/mods.md`.
- `www.isaac.toys`, `issac.toys` and `www.issac.toys` only send people to `isaac.toys` (a 301 from the app: `Settings.aliases`).
- Next steps, blockers, and warnings live in `docs/HANDOFF.md`.

## Project Map

| Path | What, and when to read it |
|---|---|
| `data/` | The one copy of the game data (JSON, sprites, shared page text). Rules: `data/README.md` |
| `scripts/gamedata.py` | Builds and validates `data/`. `scripts/design/` holds the design-system audit |
| `web/` | React 19 + TypeScript + Vite single-page app. `src/engine/` is the pure logic |
| `api/` | FastAPI: `/api/analyze`, `/api/submissions`, `/api/reports`, `/api/admin/*`, `/api/community`, crawler-ready HTML for every page (with the live Community list inline), sitemap, robots, serves `web/dist` |
| `Dockerfile`, `railway.toml` | One image for Railway: builds `web/`, runs `api/` |
| `.github/workflows/` | `ci.yml` (every PR and push to `main`, and called by the fold); `community-backup.yml` (weekly: backup to `backup/community`, then the fold) |
| `docs/HANDOFF.md` | The last session: state, next steps, warnings. Read when starting a session |
| `docs/DEPLOY.md` | Railway ids, every variable (with `GITHUB_FOLD_TOKEN`), the inbox steps. Read before a deploy or a variable |
| `docs/TESTING.md` | What each suite proves and the last results. Read when writing or running tests |
| `docs/decisions/` | The owner's decisions (0001 to 0013). Read before re-deciding anything |
| `docs/archive/` | `STATE-HISTORY.md` (what each merged PR added), `HANDOFF-ARCHIVE.md`, `desktop-app/` |
| `dev plans/` | Contracts, the 2026-12-10 assessment and the next session's starting prompt (`README.md` lists them) |
| `src/`, `*.sln`, `build_mosaic.py` | The frozen desktop app |

## Stack

| Layer | Technology |
|---|---|
| Web | React 19, React Router 8, TypeScript 6 (strict), Vite 8, plain CSS with design tokens |
| Fonts | Bricolage Grotesque and Figtree, self-hosted from `@fontsource-variable` |
| Web tests | Vitest 5, React Testing Library, jsdom; Playwright 1.65 for the browser end-to-end test |
| API | Python 3.12, FastAPI, Uvicorn, Anthropic SDK 2.x, httpx (the wiki check's reads), SQLite (standard library) |
| API tests | pytest, pytest-asyncio, pytest-cov, ruff, mypy (strict) |
| Data tooling | Python standard library only; sharp (Node) packs the sprite sheets |
| Hosting | Railway, one service, one volume for the SQLite file |

## Commands

Run web commands in `web/`, API commands in `api/` with its own environment (`api\.venv`, Python 3.12:
the machine's global Python 3.14 lacks wheels for some packages).

| Do | Command |
|---|---|
| Web dev server (port 5273, proxies `/api` to 8001) | `npm run dev` |
| Web checks | `npm run lint`, `npm run typecheck`, `npm run test`, `npm run design:audit` |
| Role-pair contrast (repo root) | `python scripts/design/check_roles.py web/src/styles/tokens.css`, again with `--pairs scripts/design/toy-box-pairs.json` |
| Share image (needs Chrome) | `npm run og -- isaac.toys` |
| Web production build | `npm run build` |
| API tests, lint, types | `.venv\Scripts\python -m pytest --cov`, `-m ruff check .`, `-m mypy` |
| Run the built site locally | `.venv\Scripts\python -m uvicorn app.server:app --port 8001` (after `npm run build`) |
| Rebuild data from sources | `python scripts/gamedata.py build` then `validate` (repo root); `import-game-files` re-reads both games' XML facts and Repentance+'s description lines (steps in `data/README.md`) |
| Refresh the browser/server snapshot | `.venv\Scripts\python -m app.parity` (in `api/`) |
| Bundle layout (data in its own chunk, nothing over 500 kB) | `npm run bundle:check` (after `npm run build`) |
| Browser end-to-end test (installed Chrome here; site running) | `npm run e2e` (in `web/`; `SITE=<url>` for another site, e.g. live, at no cost) |
| Admin password hash for Railway (asks twice, prints one line) | `.venv\Scripts\python -m app.admin_password` (in `api/`) |
| Put a mod, or a new version of one, on the site | `python scripts/gamedata.py add-mod <its install zip>` (repo root), then `validate`, `python -m app.parity`, a PR |
| Move live Community synergies into the curated file | The weekly Action does it for checked ones. By hand: `python scripts/gamedata.py add-submissions <file> [--checked-only]` (repo root), then a PR |
| Tell Bing about new pages (IndexNow; **sending needs the owner's OK**) | `.venv\Scripts\python -m app.indexnow https://isaac.toys` (in `api/`): shows what it would send, sends with `--send` |
| Crawl every page as a search engine does (free) | `python -I "dev plans/tools/seo_crawl.py" <site> <out.json>` (repo root) |
| Smoke-test a running site (local, CI's image, live) | `.venv\Scripts\python -m app.smoke <url> --ai on\|off\|skip` (in `api/`; `--indexable` for production) |

## Rules that are specific to this project

1. **Game data has one home.** `data/items.json`, `trinkets.json`, `characters.json`, `achievements.json`,
   `cards.json`, `pills.json`, `details.json` and `meta.json` are generated: change `data/sources/` or `scripts/gamedata.py`, never the
   output. `data/synergies.json`, `transformations.json`, `unlock-conditions.json`, `paths.json`, `strategies.json`, `guide-index.json`, `guides.json`, `mod-index.json`, `mods.json` and
   `data/content/*.json` are edited by hand (a reworded label in `pages.json`, or a change to `paths.json`, needs `build`). Community synergies live in
   SQLite on top of it (decision 0008) and join it only through `add-submissions`: the weekly fold (checked
   ones, after CI) or by hand and a PR. After a change to
   `transformations.json`, run `build`; run `validate` after any change.
2. **A fact needs a source.** Item facts come from the sources listed in `data/README.md`. Do not add
   numbers, effects or quotes from memory; an honest gap beats a confident guess.
3. **The browser and the server must say the same thing.** Page titles, descriptions, headings and the
   synergy rules exist in TypeScript (`web/src/seo.ts`, `web/src/engine/synergy.ts`) and Python
   (`api/app/pages.py`, `api/app/gamedata.py`). Both fill templates in `data/content/` and both are tested
   against `data/tests/parity.json`. Change one side, change the other, then run `python -m app.parity`.
4. **Design tokens or nothing.** Literal values live only in `web/src/styles/tokens.css`. Components read
   Tier-2 roles. `npm run design:audit` and `scripts/design/check_roles.py` must stay clean, and visual
   changes pass the rendered-contrast gate (`verify-real-pass` skill) before they are shown.
5. **The AI endpoint takes ids only.** `/api/analyze` builds its prompt from the curated data. Never let
   text from the browser reach the model, submitted and Community synergies and reports included (the wiki
   check sends wiki text and the members' names only); that is what keeps the paid key from being used as a
   free proxy. A report's words go to the signed-in owner only (decision 0008, point 11).
6. **The site's name is one setting per side:** `web/src/site.ts` (`SITE.domain`) and the API's `SITE_URL`.
   `web/public/og.png` is drawn with the name and `data/`'s counts in it: rerun `npm run og -- <domain>`
   when either changes.
7. **Push and merge:** no project-specific grant. Push a branch once its work and local suites are done,
   open a PR, and ask the owner before merging (`C:\DEV\knowledge\owner.md`).
8. **Deploying, Railway variables and the Anthropic key are the owner's to approve.** Steps: `docs/DEPLOY.md`.

## Gotchas

- Port 8000 is reserved on this machine and 5173 is usually taken: the API uses 8001, Vite 5273.
- `web/public/sprites/`, `web/src/assets/sprites/` and `web/public/icons/` are generated by `npm run sprites` and
  `npm run icons` (both run before `dev` and `build`) and are git-ignored. The three sprite sheets are in `src/assets`
  so the build puts a content hash in their names: a page finds a picture by its place on the sheet, and under a fixed
  name the offline worker gave new pages the last build's sheet.
- A page that throws shows "This page broke" (`web/src/components/ErrorBoundary.tsx`), inside the header and footer; an
  outer one in `App` catches the rest. Without them React empties the whole site.
- A production build registers an offline worker (`/sw.js`, `dev plans/contracts/offline-app.md`) that
  answers built files from its store. A new build's worker replaces the store on the next visit; a browser
  stuck on an old one can unregister it in DevTools, Application.
- Google Tag Manager (decision 0009) is `web/public/analytics.js`, added by the server to production pages only
  (not `/admin`); EU/UK/CH consent is off by default. The CSP allows Google's tag hosts and still no inline.
- A saved light/dark choice is applied by `web/public/theme.js` before the first paint (the CSP forbids
  inline scripts), and by `applyTheme` in `src/hooks/useTheme.ts` after. Change both; one test runs both.
- The logo links to `/` with the `EMPTIED` state (home is an empty builder); the Builder link brings the
  remembered build back. Both are tested in `src/app.test.tsx`.
- React mounts with `createRoot`, not `hydrateRoot`: the server's HTML copy is replaced, not hydrated.
- `data/details.json`, `strategies.json`, `guides.json` and `mods.json` each load in a chunk of their own, once something asks
  (`useDetails(wanted)`, `useStrategies`, `useGuides`, `useMods`). The server puts the page's own part in the head, read only where its `data-path` is the address.
- In the builder the address bar is the build. The store only remembers it for other pages; writing both
  at once races (regression test: "removes a pickup and clears the build").
- `python -I` hides pytest; run tests with the venv's interpreter. Write patch scripts with the Write tool,
  never a heredoc: backslashes do not survive it.
- Docker is not installed here. CI's `docker` job builds the `Dockerfile`, runs it as Railway does and
  smoke-tests it; that job is the only proof the image works.
- Served file types come from `BUILT_TYPES` in `api/app/main.py`, not the host: Python 3.12 and the slim
  image know neither `.webp` nor `.woff2`. A new kind of file in `web/dist` needs a row there.
- `tokens.css` writes the dark roles twice (system setting, `data-theme="dark"`); edit both, and
  `src/styles/tokens.test.ts` fails if they differ. `check_roles.py` reads only the `[data-theme="dark"]` copy.
