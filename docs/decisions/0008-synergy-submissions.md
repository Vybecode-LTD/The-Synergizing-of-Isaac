# 0008 — Visitors can send synergies; the owner approves them at /admin and they go live

Date: 2026-11-27. Status: decided by the owner (two rounds of answers that day); built in PR #12.
Contract: `dev plans/contracts/synergy-submissions.md`.

## Decision

1. A visitor can send a synergy the curated list lacks: from "Add your own synergy", from a synergy they
   saved earlier, or from the AI read's "Synergies found". No account, no name.
2. Submissions wait in an inbox at `/admin`. The owner signs in with a **username and password**
   (`ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH` on Railway, set by the owner; the hash comes from
   `python -m app.admin_password`). Chosen over a single secret key.
3. **Approving publishes.** An approved submission is on the site at once as a *Community* synergy,
   served from the site's SQLite database, with no deploy (owner, 2026-11-27, second answer: "Approve =
   live", replacing the first answer, "via a PR"). Unpublishing or rejecting takes it off at once.
4. **The curated list stays the base.** `data/synergies.json` is still hand-checked and still in git.
   Moving community synergies into it is optional: the inbox's export, `scripts/gamedata.py
   add-submissions`, and a pull request. After that deploys, the server sees the combination in the
   curated list and marks the database copy "in the curated list" by itself.
5. **SQLite stays** (owner, 2026-11-27): one service, one file on the Railway volume. Postgres would add a
   paid service and a migration for nothing this needs. Revisit if the site ever runs more than one
   instance, or the owner wants to browse rows in a dashboard.
6. **A weekly backup** (`.github/workflows/community-backup.yml`) saves the public list of live community
   synergies to the `backup/community` branch, in `data/synergies.json`'s format, so they outlive the
   volume. That branch is never deployed.
7. Under "Synergies found" a visitor can save each find to their own synergies and send them all to the
   inbox, marked as found by the AI. *Amended 2026-11-28:* each find is its own "New synergy found" card
   with its own "Send for review" button.
8. **The wiki check happens in `/admin`** (owner, 2026-11-28). A button reads the members' wiki pages and
   has the model write the synergy from them, never from the submitted words; the owner accepts or edits
   the result before publishing. All three of the first published AI finds had a claim the wiki
   contradicts (PR #13), which is why the check comes before anything goes live.
9. **The weekly Action folds checked Community synergies into the curated list** (owner, 2026-11-28: then
   no button and no token on Railway; point 10 adds both). It adds them, runs the full CI on a branch, merges
   it into `main` itself and Railway deploys. An unchecked one stays Community. This replaces point 4's
   export and pull request, which still work by hand.
10. **The owner can run the fold now, from `/admin`** (owner, 2026-11-29: "a real button triggering the
   workflow, using a GitHub token"). A Weekly fold card shows the latest run and starts the same workflow on
   `main`. The server holds a fine-grained token for this repository with Actions read and write only
   (`GITHUB_FOLD_TOKEN` on Railway); the browser sends nothing but the click
   (`dev plans/contracts/manual-fold.md`).
11. **A visitor can say a synergy looks wrong** (owner, 2026-12-12). "This looks wrong" on every curated and
   Community synergy takes a reason, and a few words and a link if they like, with no account. Reports have
   their own table, because an approved row in `submissions` is live on the site, and their own **Reports**
   tab at `/admin`. A report changes nothing by itself: the owner corrects the list as before and closes the
   report as fixed or as right as it is. Its words go to the signed-in owner only, never to the AI, the wiki
   check, a public page, the export or the backup (`dev plans/contracts/this-looks-wrong.md`).

## Why the database, and not the curated file, holds them

The synergy list ships inside the web app's code, and the server builds its pages from the same file, so
anything new in the file needs a build and a deploy. Live approval needs the list read while the site
runs. Every page the server sends carries the live community list inline (a JSON data block), so the
browser builds the same list the server rendered from, and both sides title and count pages the same
(`CLAUDE.md` rule 3).

## What stays out

- Community text never reaches the model: the AI prompt is built from the curated file alone, so no text
  a visitor wrote is ever sent to the paid model (`CLAUDE.md` rule 5). The AI's finds are checked against
  the live list, so it never offers what the site already shows.
- The owner's approval is the fact check for community synergies, helped since 2026-11-28 by the wiki
  check (point 8). The wiki check sends the model wiki text and the members' names, not the visitor's
  words, so rule 5 still holds.

## What this changes

The web-app-seams contract listed "no community submission of synergies" as a non-goal. That non-goal is
now this decision. No visitor accounts still holds.

## Why the AI's answer is now JSON

The read was plain text with four headings, parsed by the browser. "Synergies found" needs pieces the
server can check against the build, so the model now answers in a JSON schema (`output_config.format`),
naming pieces by references the prompt gives (`i118`, `t39`). The page lays the sections out itself.
