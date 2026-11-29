"""The weekly fold from /admin: GET and POST /api/admin/fold, and the GitHub client behind them
(decision 0008, point 10; dev plans/contracts/manual-fold.md)."""

from __future__ import annotations

import asyncio
import datetime
import json
from collections.abc import Callable
from dataclasses import replace
from typing import Any

import httpx
import pytest
from fastapi.testclient import TestClient

from app import fold
from app.fold import FoldError, GitHubRuns, Run
from app.main import create_app
from app.settings import Settings
from app.store import Store

from .conftest import Clock
from .test_admin import HASH, HTTPS, LOGIN, sent

DUMMY = "dummy-token-for-tests"  # never a real token: a test may name it (verify-real-pass)
REPO = "Vybecode-LTD/The-Synergizing-of-Isaac"
RUN_URL = f"https://github.com/{REPO}/actions/runs/1"
STARTED = "2026-11-30T09:17:03Z"
ADMIN: dict[str, Any] = {"admin_username": "owner", "admin_password_hash": HASH}


def a_run(state: fold.State = "passed", trigger: fold.Trigger = "schedule") -> Run:
    return Run(state=state, trigger=trigger, started_at=STARTED, url=RUN_URL)


class FakeRuns:
    """Stands in for GitHub: the newest run, the number of starts, and a refusal on demand."""

    def __init__(self, run: Run | None = None) -> None:
        self.run = run
        self.started = 0
        self.fail: str | None = None
        self.start_fails: str | None = None  # a failure from the start alone, after the newest run was read

    async def latest(self) -> Run | None:
        if self.fail:
            raise FoldError(self.fail)
        return self.run

    async def start(self) -> None:
        if self.fail or self.start_fails:
            raise FoldError(self.fail or self.start_fails or "")
        self.started += 1


@pytest.fixture
def store(clock: Clock) -> Store:
    return Store(clock=clock)


@pytest.fixture
def runs() -> FakeRuns:
    return FakeRuns(a_run())


@pytest.fixture
def make(settings: Settings, store: Store, runs: FakeRuns) -> Callable[..., TestClient]:
    def build(with_runs: bool = True, sign_in: bool = True, **overrides: Any) -> TestClient:
        app = create_app(replace(settings, **ADMIN, **overrides), store=store, runs=runs if with_runs else None)
        client = TestClient(app, base_url=HTTPS)
        if sign_in:
            assert client.post("/api/admin/login", json=LOGIN).status_code == 200
        return client

    return build


@pytest.fixture
def owner(make: Callable[..., TestClient]) -> TestClient:
    return make()


def live(store: Store, items: tuple[int, ...], checked: bool) -> int:
    row = sent(store, items)
    assert store.review(row, {"status": "approved"})
    if checked:
        assert store.set_check(row, {"verdict": "on_wiki", "rating": "B", "description": "Words.", "why": "Named."})
    return row


# ------------------------------------------------------------------ the routes


def test_signed_out_cannot_see_or_start_the_fold(make: Callable[..., TestClient], runs: FakeRuns) -> None:
    visitor = make(sign_in=False)
    assert visitor.get("/api/admin/fold").status_code == 401
    assert visitor.post("/api/admin/fold").status_code == 401
    assert runs.started == 0


def test_without_a_token_the_card_says_it_is_not_set_up(make: Callable[..., TestClient]) -> None:
    owner = make(with_runs=False)
    assert owner.get("/api/admin/fold").json() == {"configured": False, "checked": 0, "run": None, "problem": None}
    r = owner.post("/api/admin/fold")
    assert r.status_code == 503
    assert r.json()["detail"]["code"] == "not_configured" and "GITHUB_FOLD_TOKEN" in r.json()["detail"]["message"]


def test_the_card_shows_the_newest_run_and_how_many_checked_ones_wait(owner: TestClient, store: Store) -> None:
    live(store, (1, 2), checked=True)
    live(store, (1, 3), checked=True)
    live(store, (1, 4), checked=False)  # live but unchecked: the fold leaves it Community
    sent(store, (1, 5))  # not approved: not live at all
    body = owner.get("/api/admin/fold").json()
    assert body == {
        "configured": True,
        "checked": 2,
        "run": {"state": "passed", "trigger": "schedule", "startedAt": STARTED, "url": RUN_URL},
        "problem": None,
    }


def test_the_card_says_when_no_run_has_happened_yet(owner: TestClient, runs: FakeRuns) -> None:
    runs.run = None
    assert owner.get("/api/admin/fold").json()["run"] is None


def test_starting_dispatches_once_then_waits_a_minute(owner: TestClient, runs: FakeRuns, clock: Clock) -> None:
    r = owner.post("/api/admin/fold")
    assert r.status_code == 202 and r.json() == {"started": True}
    assert runs.started == 1
    # GitHub may not list the new run for a few seconds: the newest it shows is still last week's.
    again = owner.post("/api/admin/fold")
    assert again.status_code == 409 and again.json()["detail"]["code"] == "just_started"
    clock.now += datetime.timedelta(seconds=59)
    assert owner.post("/api/admin/fold").status_code == 409
    clock.now += datetime.timedelta(seconds=2)
    assert owner.post("/api/admin/fold").status_code == 202
    assert runs.started == 2


@pytest.mark.parametrize("state", ["queued", "running"])
def test_a_run_already_going_refuses_another(owner: TestClient, runs: FakeRuns, state: fold.State) -> None:
    runs.run = a_run(state, "manual")
    r = owner.post("/api/admin/fold")
    assert r.status_code == 409 and r.json()["detail"]["code"] == "running"
    assert runs.started == 0


@pytest.mark.parametrize("state", ["passed", "failed", "cancelled", "other"])
def test_a_finished_run_of_any_kind_lets_a_new_one_start(owner: TestClient, runs: FakeRuns, state: fold.State) -> None:
    runs.run = a_run(state)
    assert owner.post("/api/admin/fold").status_code == 202
    assert runs.started == 1


@pytest.mark.parametrize("code", ["token_refused", "github_unreachable"])
def test_github_refusing_or_unreachable_is_said_plainly(owner: TestClient, runs: FakeRuns, code: str) -> None:
    runs.fail = code
    body = owner.get("/api/admin/fold").json()
    assert body["configured"] is True and body["run"] is None and body["problem"] == code
    r = owner.post("/api/admin/fold")
    assert r.status_code == 502 and r.json()["detail"]["code"] == code
    assert runs.started == 0


def test_a_start_github_may_have_taken_holds_the_minute(owner: TestClient, runs: FakeRuns, clock: Clock) -> None:
    """CodeRabbit, PR #21: a start that failed in transit may still have reached GitHub, which can take a few
    seconds to list it; a second press inside the minute would start another behind it."""
    runs.start_fails = "github_unreachable"
    r = owner.post("/api/admin/fold")
    assert r.status_code == 502 and r.json()["detail"]["code"] == "github_unreachable"
    runs.start_fails = None
    again = owner.post("/api/admin/fold")
    assert again.status_code == 409 and again.json()["detail"]["code"] == "just_started"
    clock.now += datetime.timedelta(seconds=61)
    assert owner.post("/api/admin/fold").status_code == 202
    assert runs.started == 1


def test_a_refused_start_does_not_hold_the_minute(owner: TestClient, runs: FakeRuns) -> None:
    """A refusal is certain: GitHub started nothing, so the owner can try again at once with a new token."""
    runs.start_fails = "token_refused"
    assert owner.post("/api/admin/fold").status_code == 502
    runs.start_fails = None
    assert owner.post("/api/admin/fold").status_code == 202


def test_a_failed_look_before_a_start_does_not_hold_the_minute(owner: TestClient, runs: FakeRuns) -> None:
    """Nothing was sent to start a run when the newest one couldn't be read first."""
    runs.fail = "github_unreachable"
    assert owner.post("/api/admin/fold").status_code == 502
    runs.fail = None
    assert owner.post("/api/admin/fold").status_code == 202


@pytest.mark.parametrize("headers", [{"origin": "https://evil.example"}, {"sec-fetch-site": "cross-site"}])
def test_another_site_cannot_start_the_fold(owner: TestClient, runs: FakeRuns, headers: dict[str, str]) -> None:
    r = owner.post("/api/admin/fold", headers=headers)
    assert r.status_code == 403 and r.json()["detail"]["code"] == "bad_origin"
    assert runs.started == 0


def test_whatever_the_browser_sends_is_ignored(owner: TestClient, runs: FakeRuns) -> None:
    """The workflow, the branch and the token are the server's: a body asking for another ref changes nothing."""
    r = owner.post("/api/admin/fold", json={"ref": "attacker-branch", "workflow": "ci.yml"})
    assert r.status_code == 202 and runs.started == 1


@pytest.mark.asyncio
async def test_two_presses_at_once_start_one_run(settings: Settings, store: Store) -> None:
    class SlowRuns(FakeRuns):
        async def latest(self) -> Run | None:
            await asyncio.sleep(0.01)  # both requests would be past this check before either started
            return self.run

    runs = SlowRuns(a_run())
    app = create_app(replace(settings, **ADMIN), store=store, runs=runs)
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url=HTTPS) as client:
        assert (await client.post("/api/admin/login", json=LOGIN)).status_code == 200
        replies = await asyncio.gather(*(client.post("/api/admin/fold") for _ in range(2)))
    assert sorted(r.status_code for r in replies) == [202, 409]
    assert runs.started == 1


def test_a_token_in_the_environment_switches_it_on_and_stays_on_the_server(
    settings: Settings, store: Store, monkeypatch: pytest.MonkeyPatch
) -> None:
    async def latest(self: GitHubRuns) -> Run | None:
        return None

    monkeypatch.setattr(GitHubRuns, "latest", latest)
    configured = replace(settings, **ADMIN, github_fold_token=DUMMY)
    client = TestClient(create_app(configured, store=store), base_url=HTTPS)
    assert client.post("/api/admin/login", json=LOGIN).status_code == 200
    r = client.get("/api/admin/fold")
    assert r.json()["configured"] is True
    assert DUMMY not in r.text and DUMMY not in repr(configured)


def test_the_settings_read_the_token_and_the_repository(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("GITHUB_FOLD_TOKEN", f"  {DUMMY}  ")
    monkeypatch.setenv("GITHUB_REPO", "someone/elsewhere")
    s = Settings.from_env()
    assert s.github_fold_token == DUMMY and s.github_repo == "someone/elsewhere"
    monkeypatch.delenv("GITHUB_FOLD_TOKEN")
    monkeypatch.delenv("GITHUB_REPO")
    s = Settings.from_env()
    assert s.github_fold_token is None and s.github_repo == REPO


# ------------------------------------------------------------------ the GitHub client


def github(handler: Callable[[httpx.Request], httpx.Response]) -> GitHubRuns:
    return GitHubRuns(DUMMY, REPO, transport=httpx.MockTransport(handler))


def runs_reply(**run: Any) -> dict[str, Any]:
    base = {
        "status": "completed",
        "conclusion": "success",
        "event": "schedule",
        "run_started_at": STARTED,
        "created_at": "2026-11-30T09:17:00Z",
        "html_url": RUN_URL,
    }
    return {"total_count": 1, "workflow_runs": [{**base, **run}]}


@pytest.mark.asyncio
async def test_the_client_reads_the_newest_run_of_the_weekly_workflow() -> None:
    asked: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        asked.append(request)
        return httpx.Response(200, json=runs_reply())

    assert await github(handler).latest() == a_run()
    (request,) = asked
    assert request.method == "GET"
    assert request.url.path == f"/repos/{REPO}/actions/workflows/community-backup.yml/runs"
    assert request.url.host == "api.github.com" and request.url.params["per_page"] == "1"
    assert request.headers["authorization"] == f"Bearer {DUMMY}"
    assert request.headers["accept"] == "application/vnd.github+json"
    assert request.headers["x-github-api-version"] == "2022-11-28"


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("status", "conclusion", "state"),
    [
        ("requested", None, "queued"),
        ("waiting", None, "queued"),
        ("pending", None, "queued"),
        ("queued", None, "queued"),
        ("in_progress", None, "running"),
        ("completed", "success", "passed"),
        ("completed", "failure", "failed"),
        ("completed", "timed_out", "failed"),
        ("completed", "startup_failure", "failed"),
        ("completed", "cancelled", "cancelled"),
        ("completed", "skipped", "other"),
        ("completed", None, "other"),
        ("something_new", None, "other"),
    ],
)
async def test_the_client_names_every_state(status: str, conclusion: str | None, state: str) -> None:
    run = await github(lambda _: httpx.Response(200, json=runs_reply(status=status, conclusion=conclusion))).latest()
    assert run is not None and run.state == state


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("event", "trigger"), [("schedule", "schedule"), ("workflow_dispatch", "manual"), ("push", "other")]
)
async def test_the_client_names_what_started_the_run(event: str, trigger: str) -> None:
    run = await github(lambda _: httpx.Response(200, json=runs_reply(event=event))).latest()
    assert run is not None and run.trigger == trigger


@pytest.mark.asyncio
async def test_the_client_falls_back_to_when_the_run_was_made() -> None:
    run = await github(lambda _: httpx.Response(200, json=runs_reply(run_started_at=None))).latest()
    assert run is not None and run.started_at == "2026-11-30T09:17:00Z"


@pytest.mark.asyncio
async def test_no_run_yet_is_none() -> None:
    assert await github(lambda _: httpx.Response(200, json={"total_count": 0, "workflow_runs": []})).latest() is None


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "url",
    [
        "javascript:alert(1)",
        "https://evil.example/runs/1",
        "https://github.com.evil.example/runs/1",
        "http://github.com/x",
        7,
    ],
)
async def test_a_run_link_off_github_is_dropped(url: object) -> None:
    run = await github(lambda _: httpx.Response(200, json=runs_reply(html_url=url))).latest()
    assert run is not None and run.url is None


@pytest.mark.asyncio
async def test_the_client_starts_the_weekly_workflow_on_main() -> None:
    asked: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        asked.append(request)
        return httpx.Response(204)

    await github(handler).start()
    (request,) = asked
    assert request.method == "POST"
    assert request.url.path == f"/repos/{REPO}/actions/workflows/community-backup.yml/dispatches"
    assert json.loads(request.content) == {"ref": "main"}
    assert request.headers["authorization"] == f"Bearer {DUMMY}"


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("status", "code"),
    [
        (401, "token_refused"),
        (403, "token_refused"),
        (404, "token_refused"),
        (500, "github_unreachable"),
        (502, "github_unreachable"),
    ],
)
async def test_the_client_names_a_refusal_or_a_failure(status: int, code: str) -> None:
    client = github(lambda _: httpx.Response(status, json={"message": "no"}))
    for call in (client.latest, client.start):
        with pytest.raises(FoldError) as raised:
            await call()
        assert raised.value.code == code


@pytest.mark.asyncio
async def test_the_client_names_an_unreachable_github_or_a_bad_reply() -> None:
    def down(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("no route", request=request)

    for client in (github(down), github(lambda _: httpx.Response(200, content=b"not json"))):
        with pytest.raises(FoldError) as raised:
            await client.latest()
        assert raised.value.code == "github_unreachable"
    with pytest.raises(FoldError) as raised:
        await github(down).start()
    assert raised.value.code == "github_unreachable"
    odd = github(lambda _: httpx.Response(200, json={"workflow_runs": "odd"}))
    with pytest.raises(FoldError):
        await odd.latest()
