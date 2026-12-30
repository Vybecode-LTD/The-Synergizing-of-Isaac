---
feature: Installable offline app (PWA)
status: done         # built in PR #28; merged and live 2026-12-11 (`60dc259`), checked live
approved: 2026-12-11 # the assessment's #8, which needs no owner decision; the owner said "you can start number 8 now"
plan: this file (one PR)
pr: 28
---

# Contract: the installable offline app

## 1. Goal
A console player keeps isaac.toys on a phone beside the TV, often with no signal. The site can be installed
to the home screen ("Add to Home Screen", "Install app"), opens on its own like an app, and once visited it
works with no connection: the builder, every item, trinket, character, pool, transformation and synergy
page, and "Which should I take?". The cache is versioned by the build, so a deploy (a fold included) reaches
installed copies the next time they are online. (`dev plans/assessment-2026-12-10-whats-next.md`, #8.)

## 2. Interfaces
**Files the build writes** into `web/dist`, by a Vite plugin in `vite.config.ts` (`offlineApp()`), after
everything else is written:
- `manifest.webmanifest`: `name` "{domain}: {tagline}" and `short_name` {domain} from `web/src/site.ts`
  (CLAUDE.md rule 6), `start_url` and `scope` "/", `display` "standalone", `background_color` and
  `theme_color` the light canvas from `index.html`'s light `theme-color` tag (no new literal colour), and
  the icons below.
- `sw.js`: the service worker. Its first lines are `const VERSION = "<12 hex>"` and
  `const PRECACHE = [...]`; the rest is `web/scripts/sw.template.js` as written.
- `icons/icon-192.png`, `icons/icon-512.png`, `icons/maskable-512.png` (the mascot inside the safe zone on
  the canvas colour) and `icons/apple-touch-icon.png` (180), drawn from `public/favicon.svg` by
  `scripts/build-icons.mjs` (sharp, as the sprites are), run before `dev` and `build`; git-ignored.

`web/scripts/offline.ts` (tested in `offline.test.ts`; `writeOffline(dist, site)` writes both files with these):
- `precacheList(files: string[]): string[]`: every built file under `assets/`, `sprites/` and `icons/`,
  plus `favicon.svg`, `theme.js` and `manifest.webmanifest`; never `index.html`, `sw.js`, `og.png`,
  `analytics.js` or the owner's inbox chunk (`assets/AdminPage-*`). Sorted, as `/`-rooted paths.
- `cacheVersion(entries: { path: string; hash: string }[]): string`: the first 12 hex characters of a
  SHA-256 over the sorted paths and their content hashes. Any change to any precached file, or to the
  worker's own code, changes it.
- `webManifest(site, canvas): object` and `renderWorker(template, version, precache): string`.

**The worker** (`sw.template.js`), one cache `isaac-toys-<VERSION>`:
- install: caches `/` (the server's page, as the offline shell) and every `PRECACHE` path, bypassing the
  HTTP cache; then `skipWaiting`. activate: deletes every other `isaac-toys-` cache; then `clients.claim`.
- fetch, GET and same origin only; anything else is left to the browser:
  - `/api/…` and `/admin…`: left to the network.
  - a page (navigation): the network first; offline, the cached `/`, whose app draws the page asked for.
    After a good answer online, the stored `/` is refreshed (the page itself on a builder visit, since the
    server draws `/` the same whatever the build; else a fetch of `/`), so offline Community synergies
    are as fresh as the last visit.
  - anything else: the cache first, then the network, keeping a good response in the cache. The first page after a
    deploy is still answered by the last build's worker, so a file that must match the page (the sprite sheets, since
    30 December 2026) needs a content hash in its name.

**Registration**: `web/src/offline/register.ts`, `registerOffline(nav = navigator, production = import.meta.env.PROD, win = window)`: only in a
production build, only where `serviceWorker` exists, after `load`; `main.tsx` calls it.

**Server** (`api/app/main.py`): `.webmanifest` is served as `application/manifest+json`; `/sw.js` and
`/manifest.webmanifest` with `Cache-Control: no-cache`, so a new build is seen at once. The CSP needs no
change: `default-src 'self'` covers the worker and the manifest.

**HTML** (`web/index.html`, outside the server's head markers): `<link rel="manifest">`,
`<link rel="apple-touch-icon">`.

## 3. Data
None.

## 4. Files
`web/vite.config.ts`; `web/scripts/offline.ts`, `offline.test.ts`, `sw.template.js`, `sw.test.ts`,
`build-icons.mjs`; `web/src/offline/register.ts` and its test; `web/src/main.tsx`; `web/index.html`;
`web/package.json` (`icons` before `dev` and `build`); `web/.gitignore`; `web/tsconfig.json` (`scripts/`
checked); `web/src/test/setup.ts` (the build's tests run in Node); `api/app/main.py`;
`api/tests/test_pages.py`; `web/e2e/site.e2e.ts`; `docs/TESTING.md`; `dev plans/README.md`;
`dev plans/contracts/web-app-seams.md` (the new public files).

## 5. Conventions this follows
`CLAUDE.md` rules 4 (no new literal colour: the manifest reads `index.html`'s) and 6 (the name from
`site.ts`); the `verify-real-pass` skill (a real browser, offline, is the proof; the worker's own test has a
positive control).

## 6. Non-goals
1. No install button and no new words on the site: browsers offer installing themselves.
2. Offline, the AI read, sending a synergy and the owner's inbox need the network and say so as they do now.
   Community synergies are as fresh as the last visit.
3. No background sync, no push notifications, no Greed-mode or other new data.
4. The desktop app under `src/` is untouched.

## 7. Acceptance
- `offline.test.ts`: the precache list takes what it should and leaves out what it should; the version
  changes when one byte of one precached file changes and not when a left-out file does; the manifest
  carries the name from `site.ts` and the colour from `index.html`.
- `sw.test.ts` (the worker in a fake service-worker world): install caches `/` and the list; activate
  deletes an old version's cache and keeps its own; a page comes from the network when there is one and
  from the cached `/` when there isn't; an online visit refreshes the cached `/`; an asset comes from the
  cache; `/api/` and other origins are left alone.
- `register.test.ts`: no registration in development or without `serviceWorker`; one after `load` in
  production.
- `api/tests/test_pages.py`: the manifest's type, and `no-cache` on both files.
- `web/e2e/site.e2e.ts`: in a real browser, the worker takes over, the manifest and every icon it names
  load, and then, with the network cut, the builder with a build, an item page and a pool page all open.
- Live, after the deploy: Chrome's Application panel shows the manifest as installable, and the e2e run
  against isaac.toys passes.

## Changes after approval
- The build's helpers are TypeScript (`offline.ts`, and its tests), not `.mjs`: `vite.config.ts` imports
  them, and `tsc` now checks `web/scripts/`.
- Codex on PR #28: the stored `/` was written only at install, so offline Community synergies stayed as
  they were then, not as last seen. An online visit now refreshes it (section 2). The worker's own code
  is part of its version, so a changed worker starts a clean store even when no built file changed.
- A file left off the install list is still kept once fetched, as section 2 says: on a production page
  that is `/analytics.js`, and in the owner's browser the inbox's chunk. Only the owner loads that chunk,
  and the inbox's data (`/api/admin/...`) is never stored.
- Checked beyond section 7: the offline test also passes on a production-mode copy with Google's tag in
  (port 8002), and fails with service workers blocked.
