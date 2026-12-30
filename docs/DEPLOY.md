# Deploying isaac.toys

**Status: deployed 2026-11-25** (6:07 pm EST, 23:07 UTC) from `main` at `1c536f2`, set up through the
Railway connector on the owner's go-ahead. `isaac.toys` verified and the key added on 2026-11-26: health
says `"ai": true`, and check 2 below passed 12 of 12 against `https://isaac.toys`.

**Check 3 passed** on 2026-11-26 at 12:34 UTC (7:34 am EST), on `isaac.toys` at `0da6fb7`, with the owner's
OK. The home connection had used 3 of its 5 (the owner's own tries; Railway's HTTP log showed no other
visitor had asked). Two fresh random builds answered `"cached": false`, the next fresh one 429
`rate_limited`, and forged `x-forwarded-for` and `cf-connecting-ip` each 429 `rate_limited`. Two paid
analyses. Not yet shown: that a visitor on another network has an allowance of their own. To show it,
with the owner's OK (it costs an analysis), all on one UTC day: confirm this connection is refused with
429 `rate_limited` (send a never-asked build; a 429 costs nothing), then ask a never-asked build from a
phone on mobile data. A 200 with `"cached": false` shows a separate allowance exists, not how big it is;
a cached answer proves nothing.

**Check 4 passed** the same morning: after a redeploy (deployment `47f699b7`, live 12:36 UTC), a build
analysed before it came back `"cached": true` with the same text, free, though the visitor's allowance was
used up. **Check 5 passed:** the owner said on 2026-11-26 that the sitemap is submitted to both Google Search
Console and Bing Webmaster Tools. There is no Docker on the owner's machine, so CI's `docker` job is where
the image is proven first: it runs it as Railway does, smoke-tests it, and drives it in a real browser
(`npm run e2e`, from PR #9). Deploying and every
Railway change need the owner's go-ahead. Background: the `railway-deploy-playbook` skill.

| What | Value |
|---|---|
| Project | `isaac.toys` (`8ec4eafd-f306-4a04-910a-cf447d4d76a5`), workspace "color8's Projects" |
| Environment | `production` (`ff6e1dca-db14-4b66-9b49-95d5286b70c9`) |
| Service | `web` (`9ebca5b6-092c-49ee-a8e4-777ff30cc12a`), source `Vybecode-LTD/The-Synergizing-of-Isaac` on `main` |
| Build and health | Dockerfile (`dockerfilePath` set on the service; the deploy log shows both stages), healthcheck `/api/health` with 100 s, restart on failure up to 5. Set on the service itself: a service created now cannot opt into `railway.toml` |
| Volume | `isaac-data` at `/data` |
| Domains | `web-production-6d147b3c.up.railway.app` and `isaac.toys`, both to port 8080 (the `PORT` Railway injects) |
| DNS at Spaceship | `@` CNAME `qbx1inm3.up.railway.app` (Spaceship serves a root CNAME as an ALIAS; Railway first showed `gc4twalz`, and MCP `domain-status` gives the current one), and TXT `_railway-verify` with the value Railway shows |

## Shape

One Railway project, one service, built from the repo's `Dockerfile` (it builds `web/`, then runs `api/`,
which serves the app, the crawler HTML and `/api`). One volume for the SQLite file that holds saved AI
answers, the daily counters, submitted synergies (the live Community ones among them) and admin sessions.
No database server (decision 0008 kept SQLite). A weekly GitHub Action copies the live Community
synergies to the `backup/community` branch.

## Owner steps (Railway dashboard, production)

1. <https://railway.com/new> → **Deploy from GitHub repo** → `Vybecode-LTD/The-Synergizing-of-Isaac`,
   branch `main` (after the PR is merged).
2. Service → **Settings → Build**: builder **Dockerfile**, path `/Dockerfile`. An empty path silently
   keeps the default builder.
3. Service → **Variables**: add the rows below. Paste the key straight into Railway; never into chat.
4. Service → **Volumes → New volume**, mount path `/data`.
5. Service → **Settings → Networking → Generate domain** first, then **Custom domain** `isaac.toys`.
   Point DNS at the target Railway shows (DNS only: the owner decided against a Cloudflare proxy on
   2026-11-24). Re-adding a domain issues a new target.
   `www.isaac.toys`, `issac.toys` and `www.issac.toys` are custom domains of the same service (since
   2026-12-30, about 04:00 UTC) and the app sends each to `https://isaac.toys` with a 301, keeping the path and
   the query: `Settings.aliases` and `OneName` in `api/app/main.py`. A new name for the site goes in that list,
   or it serves a second copy of every page. Never redirect every unknown host: Railway's health check asks
   under a name of its own. Check: `curl -sI https://www.isaac.toys/items/brimstone`.
6. **Deploy.** Done signal: `https://<domain>/api/health` answers `{"status":"ok","ai":true,...}`.

| Variable | Value | What it does |
|---|---|---|
| `ANTHROPIC_API_KEY` | from <https://console.anthropic.com/settings/keys> | Turns AI analysis on. Without it the site works and says AI is off |
| `ENVIRONMENT` | `production` | Allows indexing. Anything else sends `X-Robots-Tag: noindex` |
| `SITE_URL` | `https://isaac.toys` | Canonical URLs, sitemap, share image |
| `DATA_DIR` | `/data` | Where the SQLite file lives (the volume) |
| `AI_MODEL` | leave unset: the owner chose the default, `claude-opus-5-5` | `docs/decisions/0003` has the cost of each choice |
| `AI_PER_VISITOR_PER_DAY` | `10`, set on 2026-11-26 at the owner's request (the code's default is `5`) | Fresh analyses per visitor per day |
| `AI_SITE_PER_DAY` | optional, default `200` | Fresh analyses for the whole site per day: the spending cap |
| `AI_MAX_TOKENS` | optional, default `4000` | Ceiling for one answer, thinking included. A cut-off answer is refused, not saved; the log says to raise this |
| `CLIENT_IP_HEADER` | leave unset: the owner chose DNS only, no Cloudflare proxy | Which header names the visitor. `cf-connecting-ip` is for a proxied domain only |
| `ADMIN_USERNAME` | a name the owner chooses | Turns on the synergy inbox at `/admin` (with the next row) |
| `ADMIN_PASSWORD_HASH` | the line `python -m app.admin_password` prints (see below) | The admin password's scrypt hash, never the password. Changing it signs out every session |
| `SUBMISSIONS_PER_VISITOR_PER_DAY` | optional, default `20` | Synergies one visitor can send a day |
| `SUBMISSIONS_SITE_PER_DAY` | optional, default `500` | Synergies the whole site takes a day |
| `REPORTS_PER_VISITOR_PER_DAY` | optional, default `20` | "This looks wrong" reports one visitor can send a day |
| `REPORTS_SITE_PER_DAY` | optional, default `200` | Reports the whole site takes a day |
| `ADMIN_CHECKS_PER_DAY` | optional, default `40` | Wiki checks the owner can run a day in `/admin` (each is one paid model call) |
| `GITHUB_FOLD_TOKEN` | a fine-grained GitHub token, made as in step 5 below | Turns on **Run it now** on `/admin`'s Weekly fold card. Unset, the card says it isn't set up. Never paste it anywhere else |
| `GITHUB_REPO` | leave unset (default `Vybecode-LTD/The-Synergizing-of-Isaac`) | The repository whose weekly workflow the button starts |

Railway injects `PORT`; the container binds to it.

## The synergy inbox (owner, decision 0008)

1. On this PC, in `api/`: `.venv\Scripts\python -m app.admin_password`. Type a password of 15 characters
   or more, twice (a few unrelated words is easiest). It prints one line starting `scrypt$`.
2. Railway → Service → **Variables**: `ADMIN_USERNAME` (your choice) and `ADMIN_PASSWORD_HASH` (that line).
   Saving redeploys. Never paste the password itself anywhere.
3. Open `https://isaac.toys/admin` and sign in. On each submission, **Check against the wiki** reads the
   members' wiki pages and has the AI write the synergy from them (never from the submitted words): a
   verdict, a rating, the words, the pages and revisions read, and the lines it rests on (a line it made up
   is flagged "Not found on the page"). **Use this wording** puts that in the editor; change anything, then
   **Save and publish**. **Publish** puts a submission on the site at once, marked Community; **Unpublish**
   or **Reject** takes it off. Ten wrong sign-ins from one connection lock it out until midnight UTC
   (7 pm EST); a session ends after 2 idle hours or 12 hours. Checks stop at `ADMIN_CHECKS_PER_DAY`.
   The **Reports** tab lists what visitors said looks wrong, each beside what the site says now, with the
   members' wiki pages linked. A report changes nothing by itself: correct a curated synergy in
   `data/synergies.json` by a pull request, or a Community one from its card (the report links to it), then
   press **Fixed**; press **Right as it is** when the site was right. Nothing tells you one has arrived,
   so look at the tab's count.
4. Nothing else to do: the weekly Action (`.github/workflows/community-backup.yml`, Mondays 4:17 am EST)
   first saves `community.json` to the `backup/community` branch when the list changed, then folds the
   **checked** live ones into `data/synergies.json` (with their checks in `data/synergy-checks.md`, the
   snapshot and the share image redrawn) on a branch `community/fold-<date>-<run>-<attempt>`, runs the full CI on it,
   and merges it into `main` if CI passes; Railway deploys it and they show "In the curated list". A live
   one without a check stays Community. If CI fails, the branch stays for a look and nothing is merged.
   Run it any time with **Run it now** on the **Weekly fold** card in `/admin` (it asks once, then shows the
   run until it ends, linked to GitHub; it needs step 5), or from GitHub → Actions → Community backup → Run workflow.
5. **The fold button's token** (once, and again when it expires). GitHub → your picture → **Settings** →
   **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**:
   name it (e.g. "isaac.toys fold button"); resource owner **Vybecode-LTD**; an expiry of your choice (the card
   says plainly when GitHub refuses the token); **Only select repositories** → `The-Synergizing-of-Isaac`;
   **Repository permissions** → **Actions: Read and write** and nothing else (GitHub adds Metadata: Read-only
   itself). If the organization asks for approval, approve it under the organization's **Settings** →
   **Personal access tokens**. Copy the token once, then Railway → Service → **Variables** →
   `GITHUB_FOLD_TOKEN`, paste, save (it redeploys). Check: the card shows the latest run. The token can start
   and see this repository's workflow runs; it cannot read or change code, settings or secrets.
6. By hand instead, if ever needed: **Download export** in the inbox, then
   `python scripts/gamedata.py add-submissions <file>` (add `--checked-only` to take only checked ones and
   record their checks) and a pull request. The backup's `community.json` restores the same way.

**If Cloudflare is ever put in front** (not planned): `cf-connecting-ip` is only true for requests that came through
Cloudflare. Anyone can connect to Railway directly (the generated `*.up.railway.app` domain, or the custom
domain's Railway target with the right `Host`) and send a made-up one, which gives them a fresh allowance
per request. The app does not yet check that a request came through Cloudflare. Add that check first (a
secret header set by a Cloudflare rule, or Cloudflare's address ranges), and remove the generated domain.

## After the first deploy, check

1. **The deployment used the settings.** Deployment → Details: builder Dockerfile, healthcheck
   `/api/health`. A setting in `railway.toml` proves nothing until the deployment shows it.
2. **Pages, files and robots,** in one command from `api/` (it never asks the model, so it costs nothing): `.venv\Scripts\python -m app.smoke https://isaac.toys --ai on --indexable --site-url https://isaac.toys`.
   It must end "12 of 12 checks passed". It covers real pages and 404s, every script, stylesheet, font and
   sprite sheet with its type, robots allowing GPTBot and ClaudeBot, the sitemap, the headers, and AI on.
   Before the custom domain works, give it the generated `*.up.railway.app` address and keep
   `--site-url https://isaac.toys`. If Cloudflare is ever in front, also check it is not blocking AI
   crawlers (it does by default).
3. **The limit works behind the edge.** `<site>` is `https://isaac.toys`, or the generated
   `*.up.railway.app` address until the custom domain verifies. A saved answer comes back before any
   allowance is counted, so **every probe uses a build nobody has asked for before**, and its answer must
   say `"cached": false`. Ask for new builds from one connection until one is refused. The limit holds
   when the last answer before the refusal says `"limit": 10` (`AI_PER_VISITOR_PER_DAY` since 2026-11-26)
   and `"remaining": 0`, and the refusal is 429. Earlier use that day leaves fewer than ten, which is fine.
   A refusal before any answer proves nothing: wait for the next UTC day. `dev plans/tools/limit_check.py`
   does all of this (`--self-test` checks its verdicts and sends nothing).
   **Every 429 here counts only with `detail.code` `"rate_limited"`** (the visitor's allowance). The site's
   daily cap answers 429 too, with `"budget_exhausted"`, whoever asks: that proves nothing about visitors,
   so wait for the next UTC day (7 pm EST) and repeat.
   Then forge each header the limiter could believe, each with another new build (items 2 and 3 here, if
   they were not among those already asked):
   `curl -X POST <site>/api/analyze -H "content-type: application/json" -H "x-forwarded-for: 1.2.3.4" -d "{\"items\":[2]}"`
   `curl -X POST <site>/api/analyze -H "content-type: application/json" -H "cf-connecting-ip: 1.2.3.4" -d "{\"items\":[3]}"`
   A 429 means the limiter refused the forged visitor, as it must. A 200 with `"cached": false` means the
   forged header got a fresh allowance: switch AI off (remove the key) until `client_ip` in
   `api/app/web.py` is fixed. A 200 with `"cached": true` proves nothing: repeat with a new build. The
   first header is the one the app trusts by default: it counts on Railway's edge overwriting
   `X-Forwarded-For`, which is known from another project and not yet proven here. The second may pass
   only when `CLIENT_IP_HEADER` says Cloudflare. A limiter that worked locally let 39 of 40 through behind
   Railway's proxy on another project. The allowed answers (ten) are paid analyses.
4. **The volume holds.** Redeploy, repeat an analysis already asked: it must come back `"cached": true`.
5. Submit `https://isaac.toys/sitemap.xml` in Google Search Console and Bing Webmaster Tools. Done by the
   owner, both, by 2026-11-26. Google reads it; **no Bingbot request had reached the site by 2026-12-16**
   (Railway's request log), when the first IndexNow send brought it to read the key file
   (`dev plans/seo-2026-12-16.md`).
6. **Tell Bing about new or changed pages (IndexNow), with the owner's OK each time:** in `api/`,
   `.venv\Scripts\python -m app.indexnow https://isaac.toys` reads the live key file and sitemap and says
   what it would send; `--send` sends it. It posts public addresses only and costs nothing. The key is in
   `api/app/indexnow.py` and at `/<key>.txt` on production: the protocol makes it public, so it is not a
   secret. Useful after a deploy that adds or rewrites many pages, not after every one. Google ignores it.
   First sent 2026-12-16 (989 pages): refused with a 403, then accepted two minutes later with nothing
   changed on the site. On a refusal it prints Bing's reason; wait a few minutes and try once more.
   Last sent 2026-12-29 (1,186 pages): accepted.

## Never

- List Railway variables in a terminal or through the connector: it prints the key.
- Put the key in `web/`: Vite bakes `VITE_*` values into the public bundle.
