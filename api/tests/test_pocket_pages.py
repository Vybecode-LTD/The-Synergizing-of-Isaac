"""The pages of the cards, runes and pills (dev plans/contracts/cards-runes-pills-pages.md)."""

from __future__ import annotations

import itertools
import json
import re
from html import escape
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.gamedata import GameData
from app.pages import all_paths, describe

from .test_browse_pages import json_ld, main
from .test_details import own_lines, sent_for

REPO = Path(__file__).resolve().parents[2]


def read(name: str) -> Any:
    return json.loads((REPO / "data" / name).read_text(encoding="utf-8"))


# Read apart from the code under test.
CARDS: list[dict[str, Any]] = read("cards.json")
PILLS: list[dict[str, Any]] = read("pills.json")
DETAILS: dict[str, Any] = read("details.json")
WORDS: dict[str, Any] = read("content/pages.json")
EVERY = [("cards", c) for c in CARDS] + [("pills", p) for p in PILLS]


def rows(body: str) -> list[tuple[str, str, list[str]]]:
    """Every row of a list page: where it links, its name, its lines."""
    found = re.findall(r'<li><a href="([^"]*)">(.*?)</a><ul>(.*?)</ul></li>', body, flags=re.S)
    return [(href, name, re.findall(r"<li>(.*?)</li>", lines, flags=re.S)) for href, name, lines in found]


def links(html: str) -> list[str]:
    return re.findall(r'<a href="([^"]*)"', html)


# ---------------------------------------------------------------- the lists


@pytest.mark.parametrize(
    ("kind", "records", "count"), [("cards", CARDS, "97 cards and runes"), ("pills", PILLS, "50 pills")]
)
def test_a_list_page_has_a_row_for_every_one_with_its_lines(
    client: TestClient, kind: str, records: list[dict[str, Any]], count: str
) -> None:
    body = main(client.get(f"/{kind}").text)
    assert f"<p>{count}</p>" in body
    assert "as of Repentance+ 1.9.7.15. A number can differ in Repentance.</p>" in body
    found = {href: (name, lines) for href, name, lines in rows(body)}
    assert len(rows(body)) == len(found) == len(records)
    for r in records:
        lines = DETAILS[kind][str(r["id"])]["lines"]
        assert found[f"/{kind}/{r['slug']}"] == (escape(r["name"]), [escape(line) for line in lines])


def test_the_cards_come_in_sections_by_type_in_the_pages_order(client: TestClient, data: GameData) -> None:
    body = main(client.get("/cards").text)
    headings = re.findall(r"<h2>(.*?)</h2>", body)
    assert headings == [
        "Tarot cards",
        "Reversed tarot cards",
        "Playing cards",
        "Special cards",
        "Runes",
        "Soul stones",
        "Objects",
    ]
    assert headings == [words["many"] for words in WORDS["cardTypes"].values()]
    runes = body.split("<h2>Runes</h2>", 1)[1].split("<h2>", 1)[0]
    assert [name for _, name, _ in rows(runes)][:2] == ["Hagalaz", "Jera"] and len(rows(runes)) == 11
    assert [(g["type"], len(g["cards"])) for g in data.card_groups()] == [
        ("tarot", 22),
        ("tarot_reverse", 22),
        ("suit", 10),
        ("special", 12),
        ("rune", 11),
        ("soul", 17),
        ("object", 3),
    ]


# ---------------------------------------------------------------- a card, a rune, a pill


def test_a_card_page_says_its_type_quote_lines_notes_and_unlock(client: TestClient) -> None:
    body = main(client.get("/cards/temperance").text)
    assert '<nav aria-label="Breadcrumb"><a href="/cards">Cards and runes</a> / XIV - Temperance</nav>' in body
    assert "<h1>XIV - Temperance</h1>" in body
    assert "<p>Type: Tarot card.</p>" in body and "<p>Pickup quote: \u201cMay you be pure in heart\u201d.</p>" in body
    assert "<h2>What the game says</h2><ul><li>Spawns a blood donation machine</li></ul>" in body
    assert "<dt>With Tarot Cloth</dt><dd><ul><li>Spawns 2 blood donation machines</li></ul></dd>" in body
    assert "<dt>In Greed Mode</dt><dd><ul><li>Spawns a devil beggar</li></ul></dd>" in body
    assert (
        '<p>Works with: <a href="/items/tarot-cloth">Tarot Cloth</a>, <a href="/items/blank-card">Blank Card</a>.</p>'
    ) in body
    assert "Unlock:" not in body  # every upright tarot card is there from the start
    reverse = main(client.get("/cards/justice-reversed").text)
    assert "<h1>VIII - Justice?</h1>" in reverse and "<p>Type: Reversed tarot card.</p>" in reverse
    assert '<a href="/trinkets/the-left-hand">The Left Hand</a>' in reverse
    assert "<p>Unlock: Beat Challenge #43 (Cantripped) (achievement 532).</p>" in reverse


def test_a_pill_page_says_what_a_horse_pill_does(client: TestClient) -> None:
    body = main(client.get("/pills/range-down").text)
    assert '<a href="/pills">Pills</a> / Range Down</nav><h1>Range Down</h1>' in body
    assert "<dt>Horse pill</dt><dd><ul><li>-2 range</li></ul></dd>" in body
    assert "Pickup quote" not in body and "Type:" not in body
    assert "Pickup quote: \u201c...and ate them\u201d." in main(client.get("/pills/i-found-pills").text)
    experimental = main(client.get("/pills/experimental-pill").text)
    assert "<dt>With PhD</dt><dd><ul><li>Random stat up</li></ul></dd>" in experimental
    assert '<a href="/items/phd">PhD</a>' in experimental


@pytest.mark.parametrize(
    ("path", "title"),
    [
        ("/cards", "All 97 Cards and Runes: Binding of Isaac | isaac.toys"),
        ("/pills", "All 50 Pill Effects: Binding of Isaac | isaac.toys"),
        ("/cards/hagalaz", "Hagalaz: Binding of Isaac Rune Effect | isaac.toys"),
        ("/cards/the-fool-reversed", "0 - The Fool? (reversed) | Binding of Isaac | isaac.toys"),
        ("/pills/percs", "Percs!: Binding of Isaac Pill Effect | isaac.toys"),
    ],
)
def test_each_kind_has_its_head_one_heading_and_breadcrumbs(client: TestClient, path: str, title: str) -> None:
    html = client.get(path).text
    assert f"<title>{title}</title>" in html
    assert len(re.findall(r"<h1[ >]", html)) == 1
    levels = [int(n) for n in re.findall(r"<h([1-6])", html)]
    assert levels[0] == 1 and all(b - a <= 1 for a, b in itertools.pairwise(levels))
    assert f'<link rel="canonical" href="https://isaac.toys{path}"' in html
    page, trail = json_ld(html)
    assert page["name"] == title and page["url"] == f"https://isaac.toys{path}"
    crumbs = trail["itemListElement"]
    assert isinstance(crumbs, list)
    parent = (
        ("Cards and runes", "https://isaac.toys/cards") if "/cards" in path else ("Pills", "https://isaac.toys/pills")
    )
    assert [(c["name"], c["item"]) for c in crumbs][:2] == [("Builder", "https://isaac.toys/"), parent]
    assert len(crumbs) == path.count("/") + 1


@pytest.mark.parametrize(
    "path", ["/Cards", "/Pills", "/cards/the-fool/x", "/cards/percs", "/pills/hagalaz", "/runes", "/cards/0-the-fool"]
)
def test_an_address_near_one_of_them_is_a_404(client: TestClient, path: str) -> None:
    r = client.get(path)
    assert r.status_code == 404 and "This room is empty" in r.text and own_lines(r.text) is None


# ---------------------------------------------------------------- the links


def test_every_neighbour_link_is_returned_and_stays_in_its_type(client: TestClient, data: GameData) -> None:
    offered: dict[str, set[str]] = {}
    for kind, r in EVERY:
        html = main(client.get(f"/{kind}/{r['slug']}").text)
        heading = "More pills" if kind == "pills" else f"More {WORDS['cardTypes'][r['type']]['many'].lower()}"
        section = html.split(f"<h2>{heading}</h2>", 1)[1]
        offered[f"/{kind}/{r['slug']}"] = set(links(section))
    sizes = {len(found) for path, found in offered.items() if path.startswith("/pills")}
    assert sizes == {6}
    assert offered["/cards/dice-shard"] == {"/cards/emergency-contact", "/cards/cracked-key"}  # only three objects
    # The list runs round: the first tarot card has the last three beside it.
    assert "/cards/the-world" in offered["/cards/the-fool"] and "/cards/the-empress" in offered["/cards/the-fool"]
    for path, found in offered.items():
        assert path not in found and len(found) in (2, 6), path
        for other in found:
            assert path in offered[other], f"{other} does not link back to {path}"


def test_the_pickups_a_card_or_pill_names_link_the_list_and_no_others_do(client: TestClient, data: GameData) -> None:
    named: dict[str, set[str]] = {}
    for kind, r in EVERY:
        for i in r.get("items", []):
            named.setdefault(f"/items/{data.item_by_id[i]['slug']}", set()).add(f"/{kind}")
        for t in r.get("trinkets", []):
            named.setdefault(f"/trinkets/{data.trinket_by_id[t]['slug']}", set()).add(f"/{kind}")
    assert named == {
        "/items/blank-card": {"/cards"},
        "/items/tarot-cloth": {"/cards"},
        "/items/clear-rune": {"/cards"},
        "/trinkets/the-left-hand": {"/cards"},
        "/items/placebo": {"/pills"},
        "/items/phd": {"/pills"},
        "/items/false-phd": {"/pills"},
        "/items/midas-touch": {"/pills"},
        "/trinkets/safety-scissors": {"/pills"},
    }
    for path, lists in named.items():
        found = set(links(main(client.get(path).text)))
        assert found & {"/cards", "/pills"} == lists, path
    for path in ("/items/brimstone", "/trinkets/cancer", "/characters/azazel"):
        assert not set(links(main(client.get(path).text))) & {"/cards", "/pills"}
    assert '<p>Works with: <a href="/cards">Cards and runes</a>.</p>' in main(client.get("/items/tarot-cloth").text)


def test_no_page_has_a_single_link_to_it(client: TestClient, data: GameData) -> None:
    inbound: dict[str, set[str]] = {}
    for path in ["/", "/cards", "/pills"] + [f"/{kind}/{r['slug']}" for kind, r in EVERY]:
        for href in set(links(main(client.get(path).text))) - {path}:
            inbound.setdefault(href, set()).add(path)
    for kind, r in EVERY:
        path = f"/{kind}/{r['slug']}"
        assert path in all_paths(data) and len(inbound.get(path, ())) >= 3, path
    assert "/" in inbound["/cards"] and "/" in inbound["/pills"]


def test_the_sitemap_and_llms_txt_list_them(client: TestClient, data: GameData) -> None:
    sitemap = client.get("/sitemap.xml").text
    llms = client.get("/llms.txt").text
    assert sitemap.count("<loc>") == len(all_paths(data)) == 1141
    for kind, r in EVERY:
        assert f"<loc>https://isaac.toys/{kind}/{r['slug']}</loc>" in sitemap
    assert "- [Cards and runes](https://isaac.toys/cards): " in llms
    assert "- [Pills](https://isaac.toys/pills): " in llms


# ---------------------------------------------------------------- the page's own lines, sent with it


def test_a_page_carries_its_own_entry_and_a_list_every_entry_s_lines(client: TestClient) -> None:
    for kind, slug, n in (("cards", "temperance", 15), ("pills", "range-down", 11)):
        html = client.get(f"/{kind}/{slug}").text
        block = own_lines(html)
        assert block is not None and sent_for(html) == f"/{kind}/{slug}"
        other = "pills" if kind == "cards" else "cards"
        assert block[kind] == {str(n): DETAILS[kind][str(n)]} and block[other] == {}
        assert block["items"] == block["trinkets"] == block["birthright"] == {}
        listed = client.get(f"/{kind}").text
        block = own_lines(listed)
        assert block is not None and sent_for(listed) == f"/{kind}"
        assert block[kind] == {i: {"lines": entry["lines"]} for i, entry in DETAILS[kind].items()}
        assert block[other] == {}
    # Every other page's block is as it was.
    assert "cards" not in (own_lines(client.get("/items/brimstone").text) or {})


def test_describe_fills_every_word(data: GameData) -> None:
    fool = describe("/cards/the-fool", data, "isaac.toys")
    assert fool.description == (
        "What does 0 - The Fool do in The Binding of Isaac: Repentance+? This tarot card\u2019s effect in the "
        "game\u2019s own words, also with Blank Card."
    )
    rune = describe("/cards/hagalaz", data, "isaac.toys")
    assert "This rune\u2019s effect" in rune.description and "Unlock: Beat Challenge #1" in rune.description
