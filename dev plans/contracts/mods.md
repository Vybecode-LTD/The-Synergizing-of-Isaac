---
feature: Our mods, downloadable from the site
status: building     # approved | building | done
approved: the ask 2026-12-29 (the owner); on hold the same evening ("pictures first, then we'll deal with the mods")
plan: decision 0013
pr: 50
---

# Contract: the mods

## 1. Goal
"Let's come up with a way to distribute these mods directly from the site." A player finds a mod, sees what it does and what it
won't do, downloads it, and gets it into the game without help.

## 2. Interfaces
**Pages, both sides, through parity** (rule 3): `/mods` (kind `mods`) and `/mods/<slug>` (kind `mod`). A near-miss is a real 404.
- **List:** a tile each: the mod's picture, name, one line, and "Ready to download" or "In testing".
- **Page:** version and status; what it is; the download with its size, or why there is none; facts (made for, needs, achievements,
  online co-op, updated); the parts in order, with a table where the numbers are the point; the install steps; where to report
  a bug; who made it; the other mods. In testing, the steps and the bug section are left out.
- **The way in:** the footer, the home copy's list, the About page, the sitemap and `llms.txt`. The main menu keeps its six links.

**The download:** `GET /downloads/<slug>.zip`, the newest version, saved as `<slug>-<version>.zip` (`Content-Disposition`), with
`no-cache` so nobody is handed an old one. Any other name, and a mod in testing, is a plain 404. The offline worker never
answers or stores it. `HEAD` works.

**Code.** Server: `GameData.mods`, `.mod_texts`, `.mod(slug)`; `mod_file`, `mods_tag` in `server_copy.py`; the route in `main.py`.
Web: `engine/mods.ts`, `hooks/useMods.ts`, `pages/ModPages.tsx`, `styles/components/mod.css`.

## 3. Data
- `data/mod-index.json`, in the data chunk: `[{slug, name, note, version, size?, updated?, workshop?}]`. **`size` (bytes) is what makes a
  mod downloadable**; without it the mod is in testing. `workshop` is the number at the end of its Steam address.
- `data/mods.json`, by hand, on demand in a chunk of its own: `{<slug>: {short, parts: {how, fine?, setup?, quirks?}, table?, credit}}`.
- `data/mods/<slug>.zip`: one folder named `<slug>`, with `metadata.xml` in it, that unzips straight into the game's `mods` folder.
- `data/sprites/mods/<slug>.png`: 64x64, from the mod's own art.
- `validate`: the two files hold the same mods in the same order; every text is there; the zip is whole, holds one mod folder of
  mod files and nothing else (no program or script for the computer), and its `metadata.xml` agrees on name, folder and version;
  its size is the one listed; a mod in testing has no zip here; no stray file.

## 4. Putting a mod or a new version up
1. New mod: write its entry in `mod-index.json` and `mods.json`, and add its picture. It shows as "In testing".
2. Once it has run in the real game: `python scripts/gamedata.py add-mod <its install zip>`. That checks the zip, copies it, and
   sets the version, the size and the date. A refused zip writes nothing.
3. Read the page against what changed (a test holds Pawn Shop's prices and shop chance to its own `config.lua`), then
   `validate`, `python -m app.parity`, a pull request.
4. On the Workshop: add `"workshop": "<number>"` to its entry. The button appears by itself.

## 5. Conventions this follows
`layout-polish.md` (`.page`, `Section`, `Entity`, `FactRow`); the on-demand pattern of `strategies.md` and `guides.md`; design tokens only.

## 6. Non-goals
Other people's mods. Accounts, ratings, comments or download counts. A mod manager (paused by the owner, 2026-12-12). Older versions.
Zips for a mod's repository or its tests: only what goes in the game.

## 7. Acceptance
- `validate`, `add-mod` and the zip checks refuse each fault in §3 (a control for each), and a refusal writes nothing.
- API: every page at 200 with one `h1`; the copy says everything written; the zip arrives byte for byte under its version;
  no other address gives a file; a mod in testing links none.
- Web: the list and the pages from the block and from the chunk; with the chunk lost the download still works; parity;
  `bundle:check`. e2e: a real click saves the file; words before the chunk, and nothing moves; a 404; no sideways scroll on a phone.
- Both themes looked at, 1440 and 390. Live: `app.smoke`, whose "mods" check opens every zip a page offers.

## 8. Open questions for the owner
- Should Loan Shark and Mute Button be downloadable now, marked as untested, rather than held back?
- Is a GitHub issue the right place for a bug report, or should it be the Workshop's comments once a mod is there?
- Does Mods deserve a place in the main menu? There is no room for a seventh link without a look at the phone's header.
