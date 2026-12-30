from __future__ import annotations

import errno
import json
import re
import xml.etree.ElementTree as ET
from collections.abc import Callable
from html import escape
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.gamedata import GameData
from app.pages import all_paths

ROUTES = [
    "/",
    "/items",
    "/items/brimstone",
    "/items/less-than-three",
    "/trinkets",
    "/trinkets/cancer",
    "/characters",
    "/characters/lilith",
    "/synergies",
    "/pools",
    "/pools/devil-room",
    "/pools/moms-chest",
    "/transformations",
    "/transformations/guppy",
    "/transformations/necromancer",
    "/abyss-locusts",
    "/book-of-virtues-wisps",
    "/birthright",
    "/about",
]


def tag(html: str, name: str) -> list[str]:
    return re.findall(rf"<{name}[^>]*>(.*?)</{name}>", html, flags=re.S)


@pytest.mark.parametrize("path", ROUTES)
def test_every_public_page_is_complete_without_javascript(client: TestClient, path: str) -> None:
    r = client.get(path)
    assert r.status_code == 200
    html = r.text
    assert len(tag(html, "h1")) == 1, "exactly one h1"
    title = tag(html, "title")
    assert len(title) == 1 and 10 <= len(title[0]) <= 60 + title[0].count("&") * 5
    description = re.search(r'<meta name="description" content="([^"]*)"', html)
    assert description and 50 <= len(description.group(1)) <= 160 + description.group(1).count("&") * 5
    canonical = re.search(r'<link rel="canonical" href="([^"]*)"', html)
    assert canonical and canonical.group(1) == f"https://isaac.toys{path}"
    assert '<meta property="og:image" content="https://isaac.toys/og.png"' in html
    blocks = re.findall(r'<script type="application/ld\+json">(.*?)</script>', html, flags=re.S)
    assert blocks, "has JSON-LD"
    for block in blocks:
        parsed = json.loads(block.replace("<\\/", "</"))
        assert parsed["@context"] == "https://schema.org" and parsed["@type"]
    # The copy sits inside the element React mounts into, and carries no script of its own.
    root = html.split('<div id="root">', 1)[1]
    assert "<h1>" in root and "<script" not in root.split("</main>", 1)[0]


def test_an_item_page_carries_the_same_words_the_app_shows(client: TestClient, data: GameData) -> None:
    html = client.get("/items/brimstone").text
    brimstone = data.item_by_slug["brimstone"]
    synergies = data.synergies_for("item", brimstone["id"])
    # Read from the data: a weekly fold can add one (run 46327073935 added Brimstone + Twisted Pair).
    count = len(synergies)
    curated = json.loads((Path(__file__).resolve().parents[2] / "data" / "synergies.json").read_text("utf-8"))
    assert count == sum(1 for s in curated if "Brimstone" in s["items"])  # by name, apart from the code
    assert count > 0
    assert f"<h2>{count} synergies with Brimstone</h2>" in html
    assert "Tears become blood laser, hits 9 times" in html
    assert "The strongest are with Azazel, Crown of Light and Epic Fetus." in html
    for s in synergies:
        assert escape(s.description) in html
    assert html.count("<article>") == count
    # The link to the build is the app's alone: crawlers took each one for another page (test_seo.py).
    assert "Open in builder" not in html


def test_text_from_the_data_is_escaped(client: TestClient) -> None:
    html = client.get("/items/less-than-three").text
    assert "<h1>&lt;3</h1>" in html
    assert "<h1><3</h1>" not in html
    assert "<title>&lt;3: Binding of Isaac Item Effect | isaac.toys</title>" in html


def test_json_ld_cannot_close_its_script_tag(client: TestClient) -> None:
    html = client.get("/items/less-than-three").text
    for block in re.findall(r'<script type="application/ld\+json">(.*?)</script>', html, flags=re.S):
        assert "</" not in block


@pytest.mark.parametrize(
    "path",
    [
        "/items/not-a-real-item",
        "/nowhere",
        "/items/brimstone/extra",
        "/characters/",
        "/pools/nowhere",
        "/pools/devil",
        "/pools/devil-room/extra",
        "/transformations/nope",
        "/transformations/Guppy",
    ],
)
def test_an_address_the_site_does_not_have_is_a_real_404(client: TestClient, path: str) -> None:
    r = client.get(path)
    if path == "/characters/":
        assert r.status_code == 200  # a trailing slash on a real page is still that page
        return
    assert r.status_code == 404
    assert "<h1>This room is empty</h1>" in r.text
    assert '<meta name="robots" content="noindex"' in r.text
    assert 'rel="canonical"' not in r.text


def test_missing_files_and_endpoints_do_not_get_a_page(client: TestClient) -> None:
    missing = client.get("/assets/nope.js")
    assert missing.status_code == 404 and "<html" not in missing.text
    api = client.get("/api/nope")
    assert api.status_code == 404 and api.json()["detail"]["code"] == "not_found"
    assert client.post("/api/nope").status_code == 404


def test_sitemap_lists_every_public_page(client: TestClient, data: GameData) -> None:
    r = client.get("/sitemap.xml")
    assert r.status_code == 200 and r.headers["content-type"].startswith("application/xml")
    root = ET.fromstring(r.text)
    ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    locs = [e.text for e in root.findall("s:url/s:loc", ns)]
    # 9 lists and single pages, the three lists of the game's lines (contracts/game-lines-and-lookups.md), and the
    # lists of cards and pills with a page for each (contracts/cards-runes-pills-pages.md), and the strategies:
    # their list, the ten paths and every character once more (contracts/strategies.md). Then the guides: three
    # lists and a page for each room, boss and challenge (contracts/guides.md). Then the mods, and their list
    # (contracts/mods.md).
    pages = 9 + 3 + 2 + len(data.items) + len(data.trinkets) + len(data.characters)
    pages += len(data.cards) + len(data.pills) + 1 + 10 + len(data.characters)
    pages += 3 + sum(len(entries) for entries in data.guide_index.values())
    pages += 1 + len(data.mods)
    assert len(locs) == pages + 24 + 15 == len(all_paths(data))  # 24 item pools, 15 transformations
    assert len(locs) == len(set(locs))
    assert "https://isaac.toys/items/brimstone" in locs and "https://isaac.toys/" in locs
    assert {
        "https://isaac.toys/cards",
        "https://isaac.toys/cards/hagalaz",
        "https://isaac.toys/pills/range-down",
    } <= set(locs)
    assert all(e.text == data.meta["updated"] for e in root.findall("s:url/s:lastmod", ns))
    # Every listed page really answers.
    for loc in (
        "https://isaac.toys/trinkets/cancer",
        "https://isaac.toys/characters/tainted-jacob",
        "https://isaac.toys/pools/moms-chest",
        "https://isaac.toys/transformations/yes-mother",
        "https://isaac.toys/unlocks",
        "https://isaac.toys/abyss-locusts",
        "https://isaac.toys/book-of-virtues-wisps",
        "https://isaac.toys/birthright",
    ):
        assert loc in locs
        assert client.get(loc.removeprefix("https://isaac.toys")).status_code == 200


def test_robots_allows_ai_crawlers_in_production(client: TestClient) -> None:
    r = client.get("/robots.txt")
    for bot in ("GPTBot", "ChatGPT-User", "PerplexityBot", "Google-Extended", "ClaudeBot", "anthropic-ai"):
        assert f"User-agent: {bot}\nAllow: /" in r.text
    assert "Sitemap: https://isaac.toys/sitemap.xml" in r.text
    assert "x-robots-tag" not in r.headers


def test_everything_but_production_is_kept_out_of_search(make_client: Callable[..., TestClient]) -> None:
    staging = make_client(environment="staging")
    assert staging.get("/robots.txt").text == "User-agent: *\nDisallow: /\n"
    assert staging.get("/").headers["x-robots-tag"] == "noindex"
    assert staging.get("/api/health").headers["x-robots-tag"] == "noindex"


def test_llms_txt_summarises_the_site(client: TestClient, data: GameData) -> None:
    text = client.get("/llms.txt").text
    lede = f"# isaac.toys\n\n> isaac.toys checks your character, items and trinkets against {len(data.synergies)}"
    assert text.startswith(lede)
    assert "- [All items](https://isaac.toys/items)" in text
    assert "- [Item pools](https://isaac.toys/pools)" in text
    assert "- [Transformations](https://isaac.toys/transformations)" in text
    assert "- [Birthright](https://isaac.toys/birthright): what Birthright does for every character" in text
    assert "## Strongest synergies" in text


def test_security_headers_are_on_every_answer(client: TestClient) -> None:
    for path in ("/", "/api/health", "/nowhere"):
        headers = client.get(path).headers
        assert "script-src 'self'" in headers["content-security-policy"]
        assert "frame-ancestors 'none'" in headers["content-security-policy"]
        assert headers["x-content-type-options"] == "nosniff"


def test_serves_the_built_app_and_nothing_outside_it(make_client: Callable[..., TestClient], tmp_path: Path) -> None:
    dist = tmp_path / "dist"
    (dist / "assets").mkdir(parents=True)
    (dist / "index.html").write_text(
        "<html><head><!--head-start--><title>old</title><!--head-end--></head>"
        '<body><div id="root"><!--server-copy--></div><script src="/assets/app.js"></script></body></html>',
        encoding="utf-8",
    )
    (dist / "assets" / "app.js").write_text("console.log(1)", encoding="utf-8")
    (dist / "favicon.svg").write_text("<svg/>", encoding="utf-8")
    (tmp_path / "secret.txt").write_text("do not serve", encoding="utf-8")
    client = make_client(web_dist=dist)

    page = client.get("/items/brimstone")
    assert "<title>old</title>" not in page.text and "<title>Brimstone Synergies" in page.text
    assert '<script src="/assets/app.js">' in page.text and page.headers["cache-control"] == "no-cache"

    asset = client.get("/assets/app.js")
    assert asset.text == "console.log(1)" and "immutable" in asset.headers["cache-control"]
    assert client.get("/favicon.svg").headers["cache-control"] == "public, max-age=3600"
    # index.html is only ever served through the page route, and nothing above dist is reachable.
    assert "<title>Page Not Found" in client.get("/index.html").text or client.get("/index.html").status_code == 404
    assert client.get("/%2e%2e/secret.txt").status_code == 404
    assert client.get("/assets/%2e%2e/%2e%2e/secret.txt").status_code == 404


def test_refuses_a_build_that_lost_its_markers(make_client: Callable[..., TestClient], tmp_path: Path) -> None:
    dist = tmp_path / "dist"
    dist.mkdir()
    (dist / "index.html").write_text("<html><head></head><body><div id='root'></div></body></html>", encoding="utf-8")
    with pytest.raises(RuntimeError, match="markers"):
        make_client(web_dist=dist)


# ---------------------------------------------------------------- second review (2026-11-24)


def test_an_address_the_file_system_cannot_hold_is_a_404_not_a_crash(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Review finding: a null byte in the address raised out of the file lookup and answered 500."""
    assert client.get("/%00").status_code == 404
    assert client.get("/a%00.png").status_code == 404
    assert client.get("/" + "a" * 300).status_code == 404

    # Python 3.12 on Linux (the image) raises "File name too long" from is_file(); Windows answers False.
    def too_long(self: Path) -> bool:
        raise OSError(errno.ENAMETOOLONG, "File name too long")

    monkeypatch.setattr(Path, "is_file", too_long)
    assert client.get("/whatever").status_code == 404


def test_stats_are_written_the_way_the_app_writes_them(client: TestClient) -> None:
    """Review finding: the server printed 0.231 where the app, rounding to two places, shows 0.23."""
    lung = client.get("/items/monstros-lung").text
    assert "<li>Tears \N{MULTIPLICATION SIGN}0.23</li>" in lung
    assert "0.231" not in lung
    # Controls: values that need no rounding are untouched.
    assert "<li>Tears \N{MULTIPLICATION SIGN}0.33</li>" in client.get("/items/brimstone").text
    assert "<li>Tears +1</li>" in client.get("/trinkets/cancer").text


def test_the_game_files_facts_are_in_the_copy_crawlers_read(client: TestClient) -> None:
    """contracts/item-facts.md: the same lines the app shows, as sentences."""
    assert "<p>Devil deal price: 2 heart containers.</p>" in client.get("/items/brimstone").text
    d6 = client.get("/items/the-d6").text
    assert "<p>Charge: 6 charges.</p>" in d6
    assert "<p>Unlock: Kill Isaac with Blue Baby (achievement 29).</p>" in d6
    assert "Passive item. Familiar. " in client.get("/items/brother-bobby").text
    assert "<p>Unlock: Beat Challenge #15 (achievement 101).</p>" in client.get("/trinkets/swallowed-penny").text
    # contracts/game-descriptions.md: where the game's files say nothing checked, the wiki's condition.
    assert "<p>Unlock: Beat Delirium with Isaac (achievement 282).</p>" in client.get("/items/d-infinity").text
    # Control: an item with nothing in the files says nothing.
    onion = client.get("/items/the-sad-onion").text
    assert "Charge:" not in onion and "Unlock:" not in onion and "Familiar" not in onion


def test_what_repentance_plus_changes_is_in_the_copy_crawlers_read(client: TestClient) -> None:
    """contracts/repentance-plus-facts.md: the line the app shows, last among the facts."""
    dry_baby = client.get("/items/dry-baby").text
    assert "<p>In Repentance+: Devil deal price 1 heart container; also found in Devil Room.</p>" in dry_baby
    assert "<p>In Repentance+: Quality 3; 4 charges.</p>" in client.get("/items/void").text
    # Controls: an item Repentance+ leaves alone, and Mega Bean, whose one change the wiki contradicts.
    assert "In Repentance+" not in client.get("/items/the-sad-onion").text
    assert "In Repentance+" not in client.get("/items/mega-bean").text


# ---------------------------------------------------------------- transformations as Repentance counts them


@pytest.mark.parametrize(
    ("path", "line"),
    [
        (
            "/items/infestation",
            '<p>Counts toward: <a href="/transformations/beelzebub">Beelzebub (Repentance+ only)</a>.</p>',
        ),
        (
            "/items/seraphim",
            '<p>Counts toward: <a href="/transformations/conjoined">Conjoined</a>, '
            '<a href="/transformations/seraphim">Seraphim (Repentance+ only)</a>.</p>',
        ),
        ("/trinkets/kids-drawing", '<p>Counts toward: <a href="/transformations/guppy">Guppy</a>.</p>'),
        ("/trinkets/bobs-bladder", '<p>Counts toward: <a href="/transformations/bob">Bob (Repentance+ only)</a>.</p>'),
    ],
)
def test_a_page_says_what_its_pickup_counts_toward(client: TestClient, path: str, line: str) -> None:
    """Decision 0006: Repentance's lists, with what counts only in Repentance+ marked, trinkets included."""
    assert line in client.get(path).text


def test_a_pickup_that_counts_toward_nothing_says_nothing(client: TestClient) -> None:
    assert "Counts toward" not in client.get("/items/the-sad-onion").text


# ---------------------------------------------------------------- before the first deploy (2026-11-25)

# Every kind of file `npm run build` writes into web/dist, and the type it must be served as.
BUILT_TYPES = {
    "assets/app.js": "text/javascript",
    "assets/app.css": "text/css",
    "assets/font.woff2": "font/woff2",
    "sprites/items.webp": "image/webp",
    "sprites/characters/isaac.png": "image/png",
    "favicon.svg": "image/svg+xml",
    "manifest.webmanifest": "application/manifest+json",
    "sw.js": "text/javascript",
    "icons/icon-192.png": "image/png",
}


def test_built_files_are_served_with_their_type_on_any_host(
    make_client: Callable[..., TestClient], tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Python 3.12 knows neither .webp nor .woff2, and the slim image has no system list to fill the gap,
    so the sprite sheets and fonts went out as application/octet-stream. The host's list is removed here
    to stand in for the image: the type must come from the app, not the machine."""
    dist = tmp_path / "dist"
    dist.mkdir()
    (dist / "index.html").write_text(
        "<html><head><!--head-start--><!--head-end--></head>"
        "<body><div id='root'><!--server-copy--></div></body></html>",
        encoding="utf-8",
    )
    for name in BUILT_TYPES:
        (dist / name).parent.mkdir(parents=True, exist_ok=True)
        (dist / name).write_bytes(b"x")
    monkeypatch.setattr("mimetypes.guess_type", lambda *_args, **_kwargs: (None, None))
    client = make_client(web_dist=dist)

    served = {name: client.get("/" + name).headers["content-type"].split(";")[0] for name in BUILT_TYPES}
    assert served == BUILT_TYPES


def test_the_offline_worker_and_manifest_are_checked_on_every_visit(
    make_client: Callable[..., TestClient], tmp_path: Path
) -> None:
    """A new build must reach an installed copy at once (dev plans/contracts/offline-app.md): the worker and
    the manifest are never kept by the HTTP cache, while the icons and other public files are, for an hour."""
    dist = tmp_path / "dist"
    (dist / "icons").mkdir(parents=True)
    (dist / "index.html").write_text(
        "<html><head><!--head-start--><!--head-end--></head>"
        "<body><div id='root'><!--server-copy--></div></body></html>",
        encoding="utf-8",
    )
    for name in ("sw.js", "manifest.webmanifest", "icons/icon-192.png", "theme.js"):
        (dist / name).write_bytes(b"x")
    client = make_client(web_dist=dist)

    for name in ("sw.js", "manifest.webmanifest"):
        response = client.get("/" + name)
        assert response.status_code == 200 and response.headers["cache-control"] == "no-cache", name
        # The page's own policy covers the worker and the manifest: no host but this one.
        assert "default-src 'self'" in response.headers["content-security-policy"], name
    for name in ("icons/icon-192.png", "theme.js"):
        assert client.get("/" + name).headers["cache-control"] == "public, max-age=3600", name


# ---------------------------------------------------------------- Google Analytics (owner, 2026-11-28)

ANALYTICS = '<script src="/analytics.js" async></script>'


def test_production_pages_load_analytics_and_the_inbox_does_not(make_client: Callable[..., TestClient]) -> None:
    client = make_client()  # production, as the conftest settings are
    for path in ("/", "/items/the-sad-onion", "/synergies", "/about"):
        assert client.get(path).text.count(ANALYTICS) == 1, path
    # The owner's own inbox is not counted.
    assert ANALYTICS not in client.get("/admin").text


@pytest.mark.parametrize("environment", ["development", "ci"])
def test_no_analytics_anywhere_but_production(make_client: Callable[..., TestClient], environment: str) -> None:
    """CI's browser test and local runs must never count as visits."""
    assert ANALYTICS not in make_client(environment=environment).get("/").text


def test_the_policy_lets_tag_manager_and_analytics_in_and_nothing_inline(client: TestClient) -> None:
    policy = dict(part.strip().split(" ", 1) for part in client.get("/").headers["content-security-policy"].split(";"))
    assert policy["script-src"] == "'self' https://*.googletagmanager.com"
    assert "https://*.google-analytics.com" in policy["connect-src"]
    assert "https://*.analytics.google.com" in policy["connect-src"]
    assert "https://*.google-analytics.com" in policy["img-src"]
    assert "'unsafe-inline'" not in policy["script-src"] and "'unsafe-eval'" not in policy["script-src"]
    # Finding (CodeRabbit, PR #15): Google's CSP guide lists *.google.com in connect-src for GA4 without ad
    # features, and www.google.com for Tag Manager itself. Only there: no ad hosts, no frames, no google.com images.
    assert "https://*.google.com" in policy["connect-src"].split()
    assert "google.com" not in policy["img-src"].replace("google-analytics.com", "")
    assert "doubleclick" not in client.get("/").headers["content-security-policy"]
    assert "frame-src" not in policy


def test_the_old_favicon_address_points_at_the_real_icon(client: TestClient) -> None:
    """Browsers and crawlers ask for /favicon.ico whatever the page links; it answered 404 (2026-12-10)."""
    r = client.get("/favicon.ico", follow_redirects=False)
    assert r.status_code == 301 and r.headers["location"] == "/favicon.svg"


def test_a_character_without_starting_items_says_where_that_comes_from(client: TestClient) -> None:
    """Isaac's page read "No items listed in the game's character table", which looked like a gap (2026-12-10)."""
    body = client.get("/characters/isaac").text
    assert "<p>The game&#x27;s own character table gives no starting items.</p>" in body
