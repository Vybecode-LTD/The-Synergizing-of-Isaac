---
feature: Guides to the rooms, the bosses and the challenges
status: done         # approved | building | done
approved: 2026-12-29 (the owner: "Let's do the last ones, room guide, boss guide and challenge guide")
plan: the owner's messages of 2026-12-29; decision 0011
pr: 48
---

# Contract: the room, boss and challenge guides

## 1. Goal
Three more things to look up, and nothing to do but read ("I don't want people to have to do much I just want this to be a
resource"). A room's page says how to get in, what is inside and when it is worth it. A boss's says where it is, what it
does and how to beat it. A challenge's says what you start with, what is switched off, a plan, and what it unlocks.

## 2. Interfaces
**Pages, both sides, through parity** (rule 3): `/rooms`, `/bosses`, `/challenges` (kinds `rooms`, `bosses`, `challenges`),
and a page each at `/<section>/<slug>` (kinds `room`, `boss`, `challenge`). A near-miss is a real 404.
- **Hub:** the section's groups in order, each a list of tiles. Every tile has the site's own picture and one line; a boss's
  adds its health, a challenge's its number.
- **Page:** in short; a fact table; the section's parts in order; a table where the numbers are the point (sacrifices,
  beggars); what helps, and what to leave, with pickups linked; "See also" links inside the site; the wiki pages read.
- **The way in:** a "More guides" section on `/strategies`, the footer, the home copy's list, `llms.txt`. The main menu
  keeps its six links (`strategies.md` §5: there is no room for nine).

**Code.** Server: `GameData.guide_index`, `.guides`, `.guide(section, slug)`; `guides_tag(page, data)`. Web:
`engine/guides.ts`, `hooks/useGuides.ts`, `pages/GuidePages.tsx`. One renderer for the three sections, on each side: what
differs is in `guideWords` (`data/content/pages.json`).

## 3. Data
- `data/guide-index.json`, by hand, in the data chunk (titles need it at once): `{rooms, bosses, challenges}`, each a list
  of `{slug, name, group, note, …}`. A boss adds `emblem` (its picture: how it fights) and `health?` (left out
  where the page gives none, or one per part); a challenge `number`, `character` (slug), `unlock?` (achievement id). The groups
  and their order are in `guideWords`; a group's slug is an id on the page, so none may be `main` (the skip link's target).
- `data/guides.json`, by hand, on demand in a chunk of its own: `{<section>: {<slug>: {short, facts: [[label, value]],
  start?: {items?, trinkets?} (a challenge's own pickups), parts: {<key>: [line]}, table?: {title, head, rows}, items?, trinkets?, cards?, pills?, avoid?, see?: [address],
  sources: [{page, revision}]}}}`. Pickups by name.
- `validate`: the two files hold the same slugs in the same order; every part the section names is there and no other; no
  text is empty or used twice, and no fact is there twice; every group, pickup, character and achievement is known; a table's rows match its head;
  every source has a page and a revision; the challenges are numbered 1 to 45. `see` addresses are checked by the API's
  tests, which know every page.

## 4. Files
Above, plus `scripts/gamedata.py`, `data/README.md`, `data/content/pages.json`, `api/app/{gamedata,pages,server_copy,parity,
smoke,main}.py`, `api/tests/test_guides.py`, `web/src/{seo.ts,App.tsx}`, `web/src/styles/components/guide.css`,
`web/{vite.config.ts,scripts/check-bundle.mjs,e2e/site.e2e.ts}`.

## 5. Conventions this follows
Decision 0011 (facts are the wiki's, with page and revision; the words and the advice are the site's); decision 0006
(Repentance first, a Repentance+ difference says so); raw wiki source for version marks; `layout-polish.md`; the on-demand
pattern of `strategies.md`. **No game art of bosses or rooms**: there is no licence for it. The site draws its own (decision 0012).

## 6. Non-goals
- Room layouts, enemy waves and full drop tables: the wiki has them. - Ordinary enemies. - Closets and Grave Rooms.
- A difficulty rating for a boss or a challenge: no source has one. - Greed Mode's own room layouts.

## 7. Acceptance
- `validate` catches each fault in §3 (a control for each).
- API: every page at 200 with one `h1`, a canonical address and breadcrumbs, and in the sitemap; the copy holds every part;
  the block carries that page's part only; every `see` address exists.
- Web: hubs and pages from the block and from the chunk; parity; `bundle:check`. e2e: a cold open, a move inside the app, a
  404, no sideways scroll on a phone, the layout test. The rendered-contrast gate, both themes, 1440 and 390.
- Live: `app.smoke`.

- Advice: every pickup under "What helps" was read beside its own page, and one that does something special on that page has
  its reason in the text. The card that uses The Bible is **XV - The Devil?**, the reversed one; a test holds that.

## 8. Open questions
None. Picks the owner can turn round at the merge: the menu stays at six links; a boss has no picture (since decision 0012: an emblem of how it fights); the seven sins
share a page, and so do the two angels.
