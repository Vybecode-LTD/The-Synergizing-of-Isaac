"""The 2026-12-16 SEO session: each test holds one finding from crawling the live site and its request logs
(dev plans/seo-2026-12-16.md). What every page must have already is in test_pages.py."""

from __future__ import annotations

import asyncio
import importlib.util
import itertools
import json
import re
import shutil
from collections.abc import Callable
from dataclasses import replace
from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient
from starlette.types import Message

from app import indexnow
from app.gamedata import GameData
from app.pages import TITLE_LIMIT, all_paths, describe

DOMAIN = "isaac.toys"


def head(html: str, name: str) -> str:
    found = re.search(rf'<meta (?:name|property)="{re.escape(name)}" content="([^"]*)"', html)
    assert found, f"no {name}"
    return found.group(1)


# ---------------------------------------------------------------- titles that match the page


def test_no_page_promises_synergies_it_does_not_have(data: GameData) -> None:
    """701 of 941 pages were titled "... Synergies" and described as "0 known synergies", and Google showed it."""
    empty = 0
    for path in all_paths(data):
        page = describe(path, data, DOMAIN)
        if page.kind not in ("item", "trinket", "character"):
            continue
        key = page.subject["slug"] if page.kind == "character" else page.subject["id"]
        has_synergies = bool(data.synergies_for(page.kind, key))
        assert ("Synergies" in page.title) == has_synergies, page.title
        assert not re.search(r"\b0 (known|character-only)", page.description), page.description
        empty += not has_synergies
    assert empty > 600  # both kinds of page were looked at


def test_every_title_and_description_is_its_own_and_fits(data: GameData) -> None:
    pages = [describe(path, data, DOMAIN) for path in all_paths(data)]
    assert all(len(p.title) <= TITLE_LIMIT for p in pages)
    assert all(60 <= len(p.description) <= 160 for p in pages), min(pages, key=lambda p: len(p.description))
    assert len({p.title for p in pages}) == len(pages) == len({p.description for p in pages})
    for p in pages:
        assert "{" not in p.title + p.description, p.path  # every placeholder was filled
        # A pill is called "I'm Drowsy...": its own dots are not two sentences run together.
        words = p.description.replace(p.h1, "it")
        assert "  " not in words and ".." not in words, p.description


@pytest.mark.parametrize(
    ("path", "title", "description"),
    [
        (
            "/items/the-sad-onion",
            "The Sad Onion: Binding of Isaac Item Effect | isaac.toys",
            # A stat item's numbers, not "A stat item that only changes your numbers".
            "What does The Sad Onion do in The Binding of Isaac: Repentance? Tears +0.72. "
            "Quality 3 passive item. Item pools: Crane Game and Treasure Room.",
        ),
        (
            "/characters/tainted-cain",
            "Tainted Cain Starting Items | Binding of Isaac | isaac.toys",
            # How to unlock them comes before the invitation, and the 160-character limit cuts there.
            "Tainted Cain in The Binding of Isaac: Repentance. Starts with Bag of Crafting. "
            "Unlock: Reach Home with Cain and open its hidden closet (the Red Key opens it)\N{HORIZONTAL ELLIPSIS}",
        ),
    ],
)
def test_a_page_without_synergies_says_what_it_does_have(
    data: GameData, path: str, title: str, description: str
) -> None:
    # Without its own synergies, whatever the weekly fold has given it since (it gave The Sad Onion one on 2026-12-22).
    kind, slug = path.strip("/").split("/")
    key = slug if kind == "characters" else next(i["id"] for i in data.items if i["slug"] == slug)
    own = data.synergies_for("character" if kind == "characters" else "item", key)
    bare = replace(data, synergies=[s for s in data.synergies if s not in own], synergies_by_pieces={})
    page = describe(path, bare, DOMAIN)
    assert (page.title, page.description) == (title, description)


def test_a_trinket_without_synergies_says_what_it_does_and_how_to_unlock_it(data: GameData) -> None:
    nothing_yet = [t for t in data.trinkets if not data.synergies_for("trinket", t["id"])]
    explained, page = next(
        (t, p)
        for t in nothing_yet
        if data.achievement_by_id.get(t.get("unlock", 0), {}).get("how")
        and not (p := describe(f"/trinkets/{t['slug']}", data, DOMAIN)).description.endswith("\N{HORIZONTAL ELLIPSIS}")
    )
    assert page.title.startswith(explained["name"]) and "Trinket" in page.title
    how = data.achievement_by_id[explained["unlock"]]["how"]
    assert page.description.startswith(f"What does {explained['name']}, a trinket, do in The Binding of Isaac")
    assert f" Unlock: {how} (achievement {explained['unlock']})." in page.description
    # One with no way to unlock it written down says nothing about it. Every achievement has one now
    # (validate insists), so this takes the words away to reach what a page would fall back to.
    silent = {k: v for k, v in data.achievement_by_id[explained["unlock"]].items() if k != "how"}
    bare = replace(data, achievement_by_id={**data.achievement_by_id, explained["unlock"]: silent})
    unexplained = describe(f"/trinkets/{explained['slug']}", bare, DOMAIN).description
    assert "Unlock:" not in unexplained and "achievement" not in unexplained


def test_a_page_with_synergies_keeps_its_title(data: GameData) -> None:
    """The other half: these match what people search for, and they are indexed under these words."""
    page = describe("/items/brimstone", data, DOMAIN)
    assert page.title == "Brimstone Synergies in The Binding of Isaac | isaac.toys"
    assert re.search(r"Quality 4, \d+ known synergies\. Add it to your build\.$", page.description)
    page = describe("/trinkets/swallowed-penny", data, DOMAIN)
    assert page.title == "Swallowed Penny Trinket Synergies | isaac.toys"


# ---------------------------------------------------------------- links crawlers follow


def links(html: str) -> list[str]:
    return re.findall(r'<a href="([^"]*)"', html)


@pytest.mark.parametrize("path", ["/", "/synergies", "/items/brimstone", "/characters/azazel", "/trinkets/cancer"])
def test_crawlers_are_not_sent_to_builder_addresses(client: TestClient, path: str) -> None:
    """Each /?i=... address is a copy of "/" (its canonical says so). Crawlers were spending three requests on
    them for every one on "/": 1,428 to 511 between 13 and 16 December 2026."""
    found = links(client.get(path).text)
    assert found, "the page still links to others"
    assert [href for href in found if href.startswith("/?")] == []


def test_llms_txt_links_to_pages_not_to_builds(client: TestClient) -> None:
    text = client.get("/llms.txt").text
    assert "https://isaac.toys/?" not in text
    assert "(https://isaac.toys/items/brimstone): " in text.split("## Strongest synergies")[1]


def test_every_item_and_trinket_page_is_linked_from_several_others(client: TestClient, data: GameData) -> None:
    """112 pages had a single link from the rest of the site: the list they sit in."""
    inbound: dict[str, set[str]] = {}
    for path in all_paths(data):
        if path.count("/") == 2:  # detail pages only: the lists link to everything
            for href in links(client.get(path).text):
                if href != path:
                    inbound.setdefault(href, set()).add(path)
    for record, kind in [(i, "items") for i in data.items] + [(t, "trinkets") for t in data.trinkets]:
        path = f"/{kind}/{record['slug']}"
        assert len(inbound.get(path, ())) >= 3, f"{path}: {inbound.get(path)}"


def test_a_page_offers_its_neighbours_in_its_main_pool(data: GameData, client: TestClient) -> None:
    brimstone = data.item_by_slug["brimstone"]
    pool, records = data.related("item", brimstone)
    assert pool == "Devil Room"  # and not the Ultra Secret Room, which has it too
    devil = next(p for p in data.pool_list() if p["name"] == pool)
    assert len(records) == 6 and brimstone not in records
    assert all(r["id"] in devil["items"] for r in records)
    # The links run both ways, whatever the pool.
    for item in data.items:
        for other in data.related("item", item)[1]:
            assert data.related("item", other)[0] == data.related("item", item)[0]
    html = client.get("/items/brimstone").text
    section = html.split(f"<h2>More {pool} items</h2>", 1)[1]
    for r in records:
        assert f'<a href="/items/{r["slug"]}">' in section
    # An item no pool holds, and a trinket (trinkets have no pools): the ones beside it by number.
    loner = next(i for i in data.items if not i.get("pools"))
    assert data.related("item", loner)[0] is None and len(data.related("item", loner)[1]) == 6
    assert "<h2>More trinkets</h2>" in client.get("/trinkets/swallowed-penny").text
    assert [t["id"] for t in data.related("trinket", data.trinket_by_id[10])[1]] == [7, 8, 9, 11, 12, 13]
    # At either end the window moves along, so there are still six.
    numbers = [t["id"] for t in data.trinkets]
    assert [t["id"] for t in data.related("trinket", data.trinkets[0])[1]] == numbers[1:7]
    assert [t["id"] for t in data.related("trinket", data.trinkets[-1])[1]] == numbers[-7:-1]


def test_a_detail_page_links_back_to_its_list(client: TestClient) -> None:
    """Crawlers that run no scripts saw no way from an item to /items; the app has had the breadcrumb all along."""
    for path, up, name in (
        ("/items/brimstone", "/items", "Items"),
        ("/trinkets/cancer", "/trinkets", "Trinkets"),
        ("/characters/azazel", "/characters", "Characters"),
        ("/pools/devil-room", "/pools", "Item pools"),
        ("/transformations/guppy", "/transformations", "Transformations"),
    ):
        assert f'<main><nav aria-label="Breadcrumb"><a href="{up}">{name}</a> / ' in client.get(path).text, path
    for path in ("/", "/items", "/about", "/items/nope"):
        assert 'aria-label="Breadcrumb"' not in client.get(path).text, path


def test_an_item_page_gives_its_id(client: TestClient) -> None:
    assert "<p>Item ID: 118.</p>" in client.get("/items/brimstone").text
    assert "<p>Trinket ID: 1.</p>" in client.get("/trinkets/swallowed-penny").text


# ---------------------------------------------------------------- what else a crawler reads


def test_headings_never_skip_a_level(client: TestClient) -> None:
    """/synergies went from its h1 straight to h3."""
    for path in ("/", "/synergies", "/items/brimstone", "/pools/devil-room", "/unlocks", "/about", "/characters"):
        levels = [int(n) for n in re.findall(r"<h([1-6])", client.get(path).text)]
        assert levels[0] == 1 and all(b - a <= 1 for a, b in itertools.pairwise(levels)), path


@pytest.mark.parametrize("path", ["/", "/items/brimstone", "/sitemap.xml", "/robots.txt", "/llms.txt", "/api/health"])
def test_head_is_answered_like_get_without_the_body(client: TestClient, path: str) -> None:
    """HEAD answered 405 everywhere: link checkers and uptime monitors use it."""
    asked, got = client.head(path), client.get(path)
    assert asked.status_code == 200 and asked.content == b""
    assert asked.headers["content-type"] == got.headers["content-type"]
    assert asked.headers["content-length"] == str(len(got.content))


def test_head_sends_no_body_bytes(client: TestClient) -> None:
    """Asked of the app itself: the test client drops a HEAD answer's body, so it cannot show this."""
    sent: list[Message] = []

    async def receive() -> Message:
        return {"type": "http.request", "body": b"", "more_body": False}

    async def send(message: Message) -> None:
        sent.append(message)

    scope = {
        "type": "http",
        "http_version": "1.1",
        "method": "HEAD",
        "scheme": "http",
        "path": "/about",
        "raw_path": b"/about",
        "query_string": b"",
        "root_path": "",
        "headers": [(b"host", b"testserver")],
        "client": ("127.0.0.1", 1),
        "server": ("testserver", 80),
    }
    asyncio.run(client.app(scope, receive, send))
    assert sent[0]["type"] == "http.response.start" and sent[0]["status"] == 200
    bodies = [m for m in sent if m["type"] == "http.response.body"]
    assert bodies and all(m.get("body", b"") == b"" for m in bodies)


def test_head_of_a_page_the_site_lacks_is_still_a_404(client: TestClient) -> None:
    assert client.head("/items/nope").status_code == 404
    assert client.head("/api/nope").status_code == 404


# ---------------------------------------------------------------- one name (decision 0002)


@pytest.mark.parametrize(
    "host", ["www.isaac.toys", "issac.toys", "www.issac.toys", "WWW.Isaac.Toys:443", "issac.toys."]
)
@pytest.mark.parametrize(
    "path",
    [
        "/",
        "/items/brimstone",
        "/?i=118.38&c=azazel",
        "/robots.txt",
        "/sitemap.xml",
        "/downloads/pawn-shop.zip",
        "/items/nope",
        "/items/a%20b%2Fc?q=angel%20room",
        "//example.com/x",  # a path, not another site
    ],
)
def test_the_other_names_send_people_to_the_one_name(client: TestClient, host: str, path: str) -> None:
    """www.isaac.toys and issac.toys each served a whole second copy of the site from 2026-12-30."""
    for method in ("GET", "HEAD"):
        answer = client.request(method, f"http://testserver{path}", headers={"host": host}, follow_redirects=False)
        assert answer.status_code == 301 and answer.content == b""
        assert answer.headers["location"] == f"https://isaac.toys{path}"
        assert answer.headers["cache-control"] == "public, max-age=86400"


@pytest.mark.parametrize(
    "host", ["isaac.toys", "healthcheck.railway.app", "web-production-6d147b3c.up.railway.app", "localhost:8080", ""]
)
def test_every_other_host_is_answered_as_before(client: TestClient, host: str) -> None:
    """Railway's health check asks under a name of its own: a redirect there would fail every deploy."""
    for path in ("/api/health", "/items/brimstone"):
        assert client.get(path, headers={"host": host}, follow_redirects=False).status_code == 200


def test_the_site_never_redirects_to_itself(make_client: Callable[..., TestClient]) -> None:
    client = make_client(site_url="https://www.isaac.toys")
    assert client.get("/", headers={"host": "www.isaac.toys"}, follow_redirects=False).status_code == 200
    moved = client.get("/about", headers={"host": "issac.toys"}, follow_redirects=False)
    assert moved.headers["location"] == "https://www.isaac.toys/about"


def test_the_share_image_has_its_size_and_words(client: TestClient) -> None:
    html = client.get("/items/brimstone").text
    png = (Path(__file__).resolve().parents[2] / "web" / "public" / "og.png").read_bytes()
    assert head(html, "og:image:width") == str(int.from_bytes(png[16:20], "big"))
    assert head(html, "og:image:height") == str(int.from_bytes(png[20:24], "big"))
    assert "synergy builder" in head(html, "og:image:alt").lower()


def test_the_site_names_its_maker_where_the_footer_does(client: TestClient) -> None:
    """The footer's words (decision 0007), in the JSON-LD and on the About page."""
    blocks = re.findall(r'<script type="application/ld\+json">(.*?)</script>', client.get("/").text, flags=re.S)
    by_type = {b["@type"]: b for b in map(json.loads, blocks)}
    maker = {"@type": "Organization", "name": "CarbonDSP", "url": "https://carbondsp.com/"}
    assert by_type["WebSite"]["publisher"] == maker and by_type["WebApplication"]["publisher"] == maker
    about = client.get("/about").text
    assert "<h2>Who makes isaac.toys?</h2>" in about and '<a href="https://carbondsp.com/">CarbonDSP</a>' in about


def test_robots_names_the_search_agents_too(client: TestClient) -> None:
    text = client.get("/robots.txt").text
    for bot in ("OAI-SearchBot", "Claude-SearchBot", "Claude-User", "Perplexity-User"):
        assert f"User-agent: {bot}\nAllow: /\n" in text


def test_a_fold_moves_the_last_updated_date(tmp_path: Path) -> None:
    """The fold of 14 December added six synergies, and the site went on saying "last updated 11 December"."""
    root = Path(__file__).resolve().parents[2]
    spec = importlib.util.spec_from_file_location("gamedata_script", root / "scripts" / "gamedata.py")
    assert spec and spec.loader
    script = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(script)
    copy = tmp_path / "data"
    shutil.copytree(root / "data", copy, ignore=shutil.ignore_patterns("sprites", "sources"))
    before = json.loads((copy / "meta.json").read_text("utf-8"))

    def entry(items: list[str]) -> dict[str, object]:
        return {"id": "a-test-entry", "items": items, "trinkets": [], "characters": [], "rating": "C",
                "description": "Both work.", "check": None}  # fmt: skip

    export = tmp_path / "export.json"
    export.write_text(json.dumps({"entries": []}), "utf-8")
    script.add_submissions(export, copy, today="2027-01-04")
    assert json.loads((copy / "meta.json").read_text("utf-8")) == before  # nothing added, nothing stamped
    export.write_text(json.dumps({"entries": [entry(["The Sad Onion", "The Inner Eye"])]}), "utf-8")
    assert script.add_submissions(export, copy, today="2027-01-04") == ["a-test-entry"]
    assert json.loads((copy / "meta.json").read_text("utf-8")) == {**before, "updated": "2027-01-04"}
    # The weekly Action commits the files it names, so the date has to be among them.
    fold = (root / ".github" / "scripts" / "community-fold.sh").read_text("utf-8")
    assert re.search(r"^git add .*data/meta\.json", fold, flags=re.M)


# ---------------------------------------------------------------- IndexNow


def test_the_indexnow_key_file_is_served_in_production_only(
    client: TestClient, make_client: Callable[..., TestClient]
) -> None:
    assert re.fullmatch(r"[0-9a-f]{32}", indexnow.KEY)
    answer = client.get(f"/{indexnow.KEY}.txt")
    assert answer.status_code == 200 and answer.text == indexnow.KEY
    assert answer.headers["content-type"].startswith("text/plain")
    assert make_client(environment="staging").get(f"/{indexnow.KEY}.txt").status_code == 404


def transport(
    sitemap: str, answer: int, key: str = indexnow.KEY, words: str = ""
) -> tuple[httpx.MockTransport, list[httpx.Request]]:
    sent: list[httpx.Request] = []

    def handle(request: httpx.Request) -> httpx.Response:
        sent.append(request)
        if request.url.path == "/sitemap.xml":
            return httpx.Response(200, text=sitemap)
        if request.url.path == f"/{indexnow.KEY}.txt":
            return httpx.Response(200, text=key)
        return httpx.Response(answer, text=words)

    return httpx.MockTransport(handle), sent


def test_indexnow_sends_nothing_unless_told_to(client: TestClient, capsys: pytest.CaptureFixture[str]) -> None:
    fake, sent = transport(client.get("/sitemap.xml").text, 200)
    assert indexnow.main(["https://isaac.toys"], transport=fake) == 0
    assert [r.method for r in sent] == ["GET"]
    assert "nothing sent" in capsys.readouterr().out


def test_indexnow_sends_the_whole_sitemap_in_the_documented_shape(client: TestClient, data: GameData) -> None:
    fake, sent = transport(client.get("/sitemap.xml").text, 202)
    assert indexnow.main(["https://isaac.toys", "--send"], transport=fake) == 0
    post = next(r for r in sent if r.method == "POST")
    assert str(post.url) == indexnow.ENDPOINT and post.headers["content-type"].startswith("application/json")
    body = json.loads(post.content)
    assert body["host"] == "isaac.toys" and body["key"] == indexnow.KEY
    assert body["keyLocation"] == f"https://isaac.toys/{indexnow.KEY}.txt"
    assert len(body["urlList"]) == len(all_paths(data)) <= 10_000


def test_indexnow_stops_when_the_key_is_not_live_or_the_engine_refuses(client: TestClient) -> None:
    sitemap = client.get("/sitemap.xml").text
    fake, sent = transport(sitemap, 200, key="something else")
    assert indexnow.main(["https://isaac.toys", "--send"], transport=fake) == 1
    assert all(r.method == "GET" for r in sent)
    assert indexnow.main(["https://isaac.toys", "--send"], transport=transport(sitemap, 422)[0]) == 1


def test_indexnow_repeats_the_reason_for_a_refusal(client: TestClient, capsys: pytest.CaptureFixture[str]) -> None:
    """Bing refused the right key once (403, 2026-12-16), and the tool dropped the words that came with it."""
    fake, _ = transport(client.get("/sitemap.xml").text, 403, words='{"message":"the reason"}' + "x" * 5000)
    assert indexnow.main(["https://isaac.toys", "--send"], transport=fake) == 1
    said = capsys.readouterr().out
    assert "answered 403: refused" in said and "the reason" in said
    assert len(said) < 1500
