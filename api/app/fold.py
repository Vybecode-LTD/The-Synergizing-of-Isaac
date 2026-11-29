"""The weekly fold, started from /admin (decision 0008, point 10; dev plans/contracts/manual-fold.md).

The owner's button asks GitHub to run `community-backup.yml` on `main` now: the same backup, fold, CI and
merge as Monday's. The token lives only in the server's environment (GITHUB_FOLD_TOKEN), a fine-grained
token for this one repository with "Actions: read and write"; the browser sends nothing but the click.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass
from typing import Any, Literal, Protocol

import httpx

log = logging.getLogger("isaac_toys.fold")

API = "https://api.github.com"
WORKFLOW = "community-backup.yml"
REF = "main"
RUN_LINK = "https://github.com/"

State = Literal["queued", "running", "passed", "failed", "cancelled", "other"]
Trigger = Literal["schedule", "manual", "other"]
ErrorCode = Literal["token_refused", "github_unreachable"]

WAITING = {"requested", "waiting", "pending", "queued"}
FAILED = {"failure", "timed_out", "startup_failure"}
TRIGGERS: dict[str, Trigger] = {"schedule": "schedule", "workflow_dispatch": "manual"}


class FoldError(Exception):
    """GitHub refused the token (401, 403 or 404) or couldn't be reached or read."""

    def __init__(self, code: str) -> None:
        super().__init__(code)
        self.code = code


@dataclass(frozen=True)
class Run:
    state: State
    trigger: Trigger
    started_at: str
    url: str | None  # only ever a github.com address

    @property
    def going(self) -> bool:
        return self.state in ("queued", "running")

    def json(self) -> dict[str, Any]:
        return {"state": self.state, "trigger": self.trigger, "startedAt": self.started_at, "url": self.url}


class Runs(Protocol):
    async def latest(self) -> Run | None: ...

    async def start(self) -> None: ...


def state_of(status: object, conclusion: object) -> State:
    if status in WAITING:
        return "queued"
    if status == "in_progress":
        return "running"
    if status == "completed":
        if conclusion == "success":
            return "passed"
        if conclusion in FAILED:
            return "failed"
        if conclusion == "cancelled":
            return "cancelled"
    return "other"


def read_run(raw: dict[str, Any]) -> Run:
    url = raw.get("html_url")
    return Run(
        state=state_of(raw.get("status"), raw.get("conclusion")),
        trigger=TRIGGERS.get(str(raw.get("event")), "other"),
        started_at=str(raw.get("run_started_at") or raw.get("created_at") or ""),
        url=url if isinstance(url, str) and url.startswith(RUN_LINK) else None,
    )


class GitHubRuns:
    """GitHub's REST API for one workflow: its newest run, and a run started on main."""

    def __init__(
        self, token: str, repo: str, timeout: float = 10.0, transport: httpx.AsyncBaseTransport | None = None
    ) -> None:
        self._workflow = f"{API}/repos/{repo}/actions/workflows/{WORKFLOW}"
        self._timeout = timeout
        self._transport = transport
        self._headers = {
            "Authorization": f"Bearer {token}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "isaac.toys admin (https://isaac.toys)",
        }

    async def _send(self, method: str, url: str, **kw: Any) -> httpx.Response:
        try:
            async with httpx.AsyncClient(
                timeout=self._timeout, headers=self._headers, transport=self._transport
            ) as client:
                reply = await client.request(method, url, **kw)
        except httpx.HTTPError as error:
            log.warning("GitHub could not be reached: %s", type(error).__name__)
            raise FoldError("github_unreachable") from error
        if reply.status_code in (401, 403, 404):
            # 404 too: GitHub hides a repository from a token that may not see it.
            log.warning("GitHub refused the fold token (%d)", reply.status_code)
            raise FoldError("token_refused")
        if not reply.is_success:
            log.warning("GitHub answered %d", reply.status_code)
            raise FoldError("github_unreachable")
        return reply

    async def latest(self) -> Run | None:
        reply = await self._send("GET", f"{self._workflow}/runs", params={"per_page": "1"})
        try:
            runs = reply.json()["workflow_runs"]
            if not isinstance(runs, list):
                raise TypeError("workflow_runs is not a list")
            return read_run(runs[0]) if runs else None
        except (ValueError, KeyError, TypeError, AttributeError) as error:
            log.warning("GitHub's list of runs could not be read: %s", type(error).__name__)
            raise FoldError("github_unreachable") from error

    async def start(self) -> None:
        await self._send("POST", f"{self._workflow}/dispatches", json={"ref": REF})
        log.info("weekly fold started from /admin")
