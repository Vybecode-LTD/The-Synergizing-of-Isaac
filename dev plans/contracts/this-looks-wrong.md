---
feature: This looks wrong
status: approved     # draft → approved → done, or superseded (link the replacement)
approved: 2026-12-12 (owner, §1 and §6)
plan: this file (one PR); dev plans/assessment-2026-12-10-whats-next.md (#10)
pr: 33 (merged and live 2026-12-12; `done` once the owner has sent and closed a real report)
---

# Contract: "This looks wrong" on every synergy

## 1. Goal
On any synergy the site shows, curated or Community, a visitor can press "This looks wrong", pick a reason,
add a few words and a link if they like, and send it without an account. The owner reads the reports at
`/admin`, beside what the site says now, and closes each one as fixed or as right as it is.

## 2. Interfaces
- **`POST /api/reports`** (no auth; `api/app/reports.py`, `ReportRequest`): `{"synergyId": str (max 200),
  "reason": Reason, "details": str (0-600, plain text), "sourceUrl": str | null (as `check_url`), "website": str}`.
  `Reason` = `"no_effect" | "repentance_plus" | "too_high" | "too_low" | "other"`; `other` needs `details`.
  200 `{"received": true, "duplicate": bool}`; 404 `not_listed` (the id isn't on the live list: "The list
  has changed since this page loaded. Reload it and try again."); 422 `invalid`; 429 `reports_limited`.
  `website` is the honeypot: 200 `{"received": true}`, nothing stored. The server takes the synergy's
  pieces, rating and words from `community.view()`, never from the browser. A visitor's repeat for the same
  combination while theirs is `new` replaces its reason, details and link, and is free even at the limit.
- `reports.routes(settings: Settings, view: Callable[[], GameData], store: Store, visitor_of:
  Callable[[Request], str]) -> APIRouter`. `admin.routes(...)` gains `view: Callable[[], GameData]`.
- **`Store`** (`api/app/store.py`): `report(entry: Report, visitor: str, *, counter: str, per_visitor: int,
  site_key: str, site: int) -> bool` (true for a repeat; lookup, charge and write in one transaction, as
  `submit_all`), `reports(status: str | None = None) -> list[dict[str, Any]]`, `report_counts() -> dict[str, int]`,
  `close_report(report_id: int, status: str) -> bool`, `delete_report(report_id: int) -> bool`. Counters
  `report:<visitor>` and `report:*`, apart from the AI's and the submissions'.
- **Admin** (signed in; writes also `same_site`): `GET /api/admin/reports?status=new|fixed|kept|all` →
  `{"reports": ReportRow[], "counts": {"new", "fixed", "kept"}}`; `PATCH /api/admin/reports/{id}
  {"status": "new"|"fixed"|"kept"}` → the row; `DELETE` → `{"deleted": id}`; 404 `not_found`.
  `ReportRow` = `{id, createdAt, synergyId, itemIds, trinketIds, characterSlugs, reason, details, sourceUrl,
  status, closedAt, alsoReported, reported: {rating, description}, now: {id, rating, description} | null}`.
  `now` is found by combination, so it survives a Community synergy's move into the curated list; null
  means it left the list. `GET /api/admin/submissions` gains `"reports": int` (the new ones), for the tab.
- **Settings:** `REPORTS_PER_VISITOR_PER_DAY` (20), `REPORTS_SITE_PER_DAY` (200). Nothing to set on Railway.
- **Web:** `web/src/api/reports.ts`: `REASONS: readonly { id: Reason; label: string }[]` ("It doesn't do this",
  "It's different in Repentance+", "Rated too high", "Rated too low", "Something else"), `ReportBody`,
  `sendReport(body: ReportBody): Promise<void>`. `ReportDialog({ synergy, open, onClose }: { synergy: Synergy;
  open: boolean; onClose: () => void })` in `web/src/components/`. `SynergyCard` shows the button whenever
  `!synergy.custom`, in the builder too; its accessible name adds the pieces ("This looks wrong: Brimstone +
  Tammy's Head"). The dialog mounts on the first press and stays mounted, so a page of cards holds no idle
  dialogs and closing returns focus to the button. A failed send keeps what was typed.
- **Inbox:** a "Reports" tab with its count after the status tabs, drawn by `web/src/pages/AdminReports.tsx`
  (in the `/admin` chunk): the synergy as it reads now, its id in `data/synergies.json`, the reported words if they
  have changed since, the reason, details and link, each member's wiki page, "Also reported n times", and
  Fixed / Right as it is / Back to new / Delete. A live Community one links to its card in the Live tab.

## 3. Data
A new table in `DATA_DIR/isaac-toys.sqlite3`, made by `CREATE TABLE IF NOT EXISTS`. Not a kind of
submission: an approved row there is live on the site, so a report must never be one.

| Table | Column | Type | Null | Default / index |
|---|---|---|---|---|
| `reports` | `id` | INTEGER | no | PK, autoincrement |
| | `created_at`, `closed_at` | TEXT | no / yes | ISO 8601 UTC |
| | `synergy_id`, `combo` | TEXT | no | the id as reported; `combo_key` |
| | `item_ids`, `trinket_ids`, `characters` | TEXT | no | JSON arrays |
| | `rating`, `description` | TEXT | no | what the list said when it was reported |
| | `reason` | TEXT | no | a `Reason` |
| | `details`, `source_url` | TEXT | yes | shown to the signed-in owner only |
| | `visitor` | TEXT | no | salted IP hash; never leaves the store |
| | `status` | TEXT | no | `'new'`; or `fixed`, `kept` |

Unique index `reports_once` on `(visitor, combo) WHERE status = 'new'`, so a closed one can be reported
again; index `reports_by_status` on `(status, id)`.

## 4. Files
New: `api/app/reports.py`, `api/tests/test_reports.py`, `web/src/api/reports.ts`,
`web/src/components/ReportDialog.tsx` (+ test), `web/src/pages/AdminReports.tsx` (+ test).
Changed: `api/app/{store,admin,main,settings,web,smoke}.py`; `web/src/components/SynergyCard.tsx`,
`web/src/pages/AdminPage.tsx`, `web/src/api/admin.ts`, `web/src/styles/components/{synergy-card,builder,admin}.css`;
`web/e2e/site.e2e.ts`; `data/content/about.json` ("What happens to your data?" covers reports);
`docs/{DEPLOY,TESTING}.md`, `docs/decisions/0008-synergy-submissions.md` (point 11),
`dev plans/contracts/web-app-seams.md`, `CLAUDE.md`; `web/.gitignore` (`*.tsbuildinfo`, a stray build file).

## 5. Conventions this follows
`CLAUDE.md` rules 2 to 5; `api/app/submissions.py` (`plain_text`, `check_url`, the honeypot) and
`Store.submit_all`; `AddSynergyDialog.tsx` for the form; the admin checks at the top of `api/app/admin.py`;
skill `verify-real-pass` (fail-before, mutations, the rendered-contrast gate signed in).

## 6. Non-goals
- A report changes nothing by itself: no auto-hide, no public count, no "disputed" mark. A curated entry is
  still corrected in `data/synergies.json` by a pull request, a Community one from its inbox card.
- A report's words go to the signed-in owner only: never to the AI, the wiki check, a log line, a public
  page or endpoint, the export, or the weekly backup.
- No wiki check started from a report: each is a paid call, and that budget is still the owner's question.
- No accounts, names, e-mail or replies, and no notice to the owner when a report arrives.
- Synergies only: no reports on item facts, pools, unlocks, the AI read, or a visitor's own synergies.

## 7. Acceptance
- `api/tests/test_reports.py`: a curated and a Community report are stored with the server's words; unknown
  id 404; `other` without details, a bad link or an overlong text 422 with nothing stored; honeypot dropped;
  a repeat replaces and is free at the limit; a closed one can be reported again; the allowance is apart
  from submissions and the AI; a marker in `details` never reaches the analyze prompt, the wiki check's
  prompt, any page or `/api/community`; signed out 401 on every admin route, another site's `Origin` 403 on every write;
  `now` follows a Community synergy into the curated list and is null once it has gone.
- `ReportDialog.test.tsx`, `AdminReports.test.tsx`, `app.test.tsx`: the button is on curated and Community cards and
  not on the visitor's own; sends the id and reason; keeps the text after a failure; focus returns to the button.
- `npm run e2e` opens the dialog from an item page, sees it ask for details on "Something else", and closes it
  with Escape. **It never sends**, because the same test runs against live.
- `app.smoke`: `POST /api/reports` with an unknown id answers 404 `not_listed`, which stores nothing.
- Rendered contrast 0 failing in both themes on the card, the dialog (empty, error, sent) and the Reports
  tab; no sideways scroll at phone width. Live: smoke and e2e pass, and the owner sends and closes one report.

## 8. Open questions
None. The owner approved the goal (§1) and the non-goals (§6) on 2026-12-12.

## Changes after approval
Interfaces only; §1 and §6 are as approved.
- 2026-12-12: `PATCH /api/admin/reports/{id}` back to `new` answers 409 `already_waiting` when the same visitor
  has reported the combination again since: `reports_once` allows one waiting report, so reopening the old one
  would have been a 500 (`Store.close_report` raises `AlreadyWaiting`).
- 2026-12-12: a repeat also takes the rating and words again, not only the reason, details and link: it is about
  what the visitor sees now, and the old words would have read as "changed since".
- 2026-12-12: `admin.routes` takes `view` right after `data`, required, so a caller can't forget it.
- 2026-12-12: `web/src/pages/AdminRecipe.tsx`, the card heading the inbox and the Reports tab share.
