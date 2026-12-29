# dev plans

Plans, contracts, design sources and starting prompts for this project.

| File | What it is |
|---|---|
| `contracts/toy-box-redesign.md` | Contract for the Toy Box redesign (decision 0005). Approved 2026-11-25; built in PR #3, with the changes made while building at its end |
| `design-directions/README.md` | Three redesign directions (A Pedestal, B Toy Box, C Almanac), their palettes and fonts. Live canvas: <https://claude.ai/artifact/CPYw7whXXpWSkxp2gKGqke> (private until shared) |
| `design-directions/canvas/` | The canvas's board sources (`.dc.html`) and `canvas.json`, copied from what was published |
| `design-directions/tools/` | `sample_build.py` (pulls the boards' real content from `data/`), `contrast.py` (palette contrast) |
| `NEXT_SESSION_PROMPT.md` | The starting prompt for the next agent. Overwritten at the end of every session |
| `contracts/transformations-repentance.md` | Contract for counting transformations as Repentance does, Repentance+ marked (decision 0006). Approved 2026-11-25; PR #6 |
| `tools/limit_check.py` | DEPLOY check 3 against `isaac.toys`. **Spends up to twelve paid analyses (the limit of 10, plus 2): the owner's OK first.** `--self-test` checks its verdicts on made-up runs and sends nothing |
| `tools/seo_crawl.py` | Reads every page in a site's sitemap as a crawler without JavaScript does, and reports status, titles, descriptions, headings, words, links and speed. `python -I "dev plans/tools/seo_crawl.py" <site> <out.json>`; costs nothing |
| `tools/favicon_draw.py` | The favicon's 32px grid and palette; rewrites `web/public/favicon.svg` byte for byte |
| `contracts/synergy-submissions.md` | Contract for synergy submissions, live Community synergies, the admin inbox and the AI read in sections (decision 0008). Draft; PR #12 |
| `contracts/item-facts.md` | Contract for the game's own facts on item and trinket pages (charge, devil deal price, pickups, familiar, unlock) and "dmg" written out. Approved 2026-11-29; PR #19 |
| `contracts/manual-fold.md` | Contract for running the weekly backup and fold from a button in `/admin`, with a GitHub token on Railway (decision 0008). Done: PR #21, proven live 2026-11-29 (run 46328893168) |
| `contracts/search-keywords.md` | Contract for search by room, quality, type and effect ("angel room", "devil deal", "q4"), and the pool links on item pages. Approved 2026-11-29; PR #18 |
| `assessment-2026-12-10-whats-next.md` | What would make the site a better Isaac resource: coverage and traffic evidence, the competitor and Repentance+ survey, 14 ranked recommendations and the owner's decisions. Approved 2026-12-10 ("Yes, start there"): #2 is PR #24, #3 and the small fixes are PR #25, #7 is PR #27, #8 is PR #28 |
| `contracts/repentance-plus-facts.md` | Contract for saying what Repentance+ changes on each item page (quality, charge, devil price, pools), from both games' files. Approved 2026-12-10; PR #24, merged and live 2026-12-11 |
| `contracts/pool-and-transformation-pages.md` | Contract for a page per item pool and per transformation, linked from item pages, the footer and the sitemap. Approved 2026-12-10; PR #25, merged and live 2026-12-11 |
| `contracts/which-should-i-take.md` | Contract for "Which should I take?" in the builder: compare up to four pickups against the build, the best fit by known synergies, Take it. Approved 2026-12-11; PR #27, merged and live 2026-12-11 |
| `contracts/offline-app.md` | Contract for the installable offline app: manifest, home-screen icons, a service worker versioned by the build, pages from the network and the stored shell offline. Approved 2026-12-11 (the assessment's #8); PR #28, merged and live 2026-12-11 |
| `contracts/unlock-checklist.md` | Contract for the unlock checklist: `/unlocks` kept in the browser, the Unlock line and tick box on item, trinket and character pages, Locked marks in the builder, "Worth unlocking next". Approved 2026-12-11 (the assessment's #6, checklist half); PR #31, merged and live 2026-12-12. The Steam import waits for the owner |
| `contracts/this-looks-wrong.md` | Contract for "This looks wrong" on every synergy: a visitor's report with a reason, into a Reports tab at `/admin`, never to the AI (the assessment's #10). Approved 2026-12-12; PR #33, merged and live 2026-12-12. Done once the owner has sent and closed a real report |
| `seo-2026-12-16.md` | The SEO and AI-search session: what the live crawl, Google and the request log showed, what PR #35 changed, the owner's steps (Bing, `issac.toys`, links), how to measure it two weeks on, the measurement of 25 December (Bing crawls, Google has not re-read the fixed pages), and what Search Console said on 27 December (291 pages indexed, 697 found but not read yet) |
| `contracts/game-descriptions.md` | Contract for "What the game says" on item and trinket pages (Repentance+'s own description lines, with the lines that need another item, a character or a golden trinket, the Abyss locust and the Book of Virtues wisp), Birthright on character pages, and how every achievement is earned. Proposed 2026-12-24 with decision 0010; PR #39, merged and live 2026-12-25 |
| `tools/unlock_conditions_draft.py` | Wrote the first draft of `data/unlock-conditions.json` from the wiki's Achievements table as read in Chrome (revision 276563). Kept as the record of how the 396 conditions were worded; the file is edited by hand from here on |
| `ideas-2026-12-24.md` | What the site could do next that no other Isaac site does: seven ranked ideas (first: follow a run live from the game's `log.txt`), cheap wins that build on PR #39, bigger swings, what not to build, and the decisions each waits on |
| `contracts/game-lines-and-lookups.md` | Contract for the "cheap wins" the owner chose on 2026-12-25: the game's lines in the builder (search rows, choice cards, a list under the shelf), search by what a pickup does ("flight", "homing"), and three lookup pages (`/abyss-locusts`, `/book-of-virtues-wisps`, `/birthright`). Done: approved 2026-12-25, built as PR #41, merged and live the same day; "Changes after approval" lists what differs from the draft |
| `contracts/cards-runes-pills-pages.md` | Contract for a page per card, rune and pill (97 and 50) and two list pages, from the game's `pocketitems.xml`, its string table and the lines PR #39 imported. Approved 2026-12-25 with "pictures first"; no licence covered the game's art, so the owner chose our own (2026-12-26). Done: PR #44, live 2026-12-26 |
| `contracts/layout-polish.md` | Contract for one layout on every page: how parts, sections, facts, the game's lines, tiles and trays are set out, and the pictures beside the game's conditions (locust, wisp, coin). Asked for by the owner 2026-12-27. Done: PR #45, live the same day |
| `contracts/strategies.md` | Contract for the strategies: how to play each of the 34 characters, how each of the ten paths is opened and fought, and what each character should do on each. 45 pages, two hand-edited files, the header with six links. Asked for by the owner 2026-12-28; PR #46, merged and live 2026-12-29; its advice corrected in PR #47 |
| `tools/draw_pocket_art.py` | Draws the site's own pictures (32px grid, doubled) into `data/sprites/pocket/`: the cards, runes and pills, and the locust, wisp and coin. Standard library only |
| `contracts/web-app-seams.md` | Contract for the web app's seams: build-link format, `/api/analyze`, the SQLite tables, public URLs, environment variables. Status: draft, with open questions for the owner |

Decisions are in `docs/decisions/`, the current state in `docs/HANDOFF.md`.
