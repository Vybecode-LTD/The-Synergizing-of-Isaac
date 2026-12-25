"""The three list pages made of the game's own lines (dev plans/contracts/game-lines-and-lookups.md): every
item's Abyss locust, every active item's Book of Virtues wisp, and Birthright for every character."""

from __future__ import annotations

import json
import re
from dataclasses import replace
from html import escape
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.gamedata import GameData
from app.pages import LOOKUPS, all_paths, describe
from app.server_copy import details_tag

from .test_browse_pages import json_ld, main
from .test_details import own_lines, sent_for

REPO = Path(__file__).resolve().parents[2]
# Read apart from the code under test: the counts below are the file's, not GameData's.
DETAILS: dict[str, Any] = json.loads((REPO / "data" / "details.json").read_text("utf-8"))
ITEMS: dict[int, dict[str, Any]] = {i["id"]: i for i in json.loads((REPO / "data" / "items.json").read_text("utf-8"))}
ROSTER: list[dict[str, Any]] = json.loads((REPO / "data" / "characters.json").read_text("utf-8"))

PAGES = [
    ("/abyss-locusts", "abyssLocusts", "abyss", "Abyss locusts", "Abyss", "/items/abyss"),
    (
        "/book-of-virtues-wisps",
        "virtuesWisps",
        "wisp",
        "Book of Virtues wisps",
        "Book of Virtues",
        "/items/book-of-virtues",
    ),
]


def having(part: str) -> dict[int, list[str]]:
    return {int(i): entry[part] for i, entry in DETAILS["items"].items() if entry.get(part)}


def rows(body: str) -> list[tuple[str, str, list[str]]]:
    """Every row of the page's list: where it links, its name, its lines."""
    listing = body.split(" items</p>", 1)[-1] if " items</p>" in body else body.split(" characters</p>", 1)[-1]
    found = re.findall(r'<li><a href="([^"]*)">(.*?)</a><ul>(.*?)</ul></li>', listing, flags=re.S)
    return [(href, name, re.findall(r"<li>(.*?)</li>", lines, flags=re.S)) for href, name, lines in found]


# ---------------------------------------------------------------- the rows


def test_the_addresses_are_the_ones_the_browser_uses() -> None:
    assert LOOKUPS == {
        "abyssLocusts": "/abyss-locusts",
        "virtuesWisps": "/book-of-virtues-wisps",
        "birthright": "/birthright",
    }


@pytest.mark.parametrize("part", ["abyss", "wisp"])
def test_the_rows_are_every_item_that_has_the_part_by_name(data: GameData, part: str) -> None:
    expected = having(part)
    listed = data.detail_rows(part)
    assert len(expected) > 100 and len(listed) == len(expected)
    assert {row["id"]: row["lines"] for row in listed} == expected
    names = [ITEMS[row["id"]]["name"] for row in listed]
    # Code-point order, which the browser's `detailRows` sorts by too; not the file's order.
    assert names == sorted(names) and names != [ITEMS[i]["name"] for i in expected]


def test_only_an_active_item_makes_a_wisp_and_abyss_makes_a_locust_of_all_but_one(data: GameData) -> None:
    wisps = {row["id"] for row in data.detail_rows("wisp")}
    assert all(ITEMS[i]["type"] == "active" for i in wisps) and 118 not in wisps
    locusts = {row["id"] for row in data.detail_rows("abyss")}
    assert 118 in locusts and len(locusts) == len(ITEMS) - 1


def test_birthright_rows_follow_the_roster_and_leave_out_a_character_with_no_line(data: GameData) -> None:
    listed = data.birthright_rows()
    assert [row["slug"] for row in listed] == [c["slug"] for c in ROSTER]
    assert all(row["lines"] == DETAILS["birthright"][row["slug"]] for row in listed)
    rest = {slug: lines for slug, lines in data.details["birthright"].items() if slug != "isaac"}
    without = replace(data, details={**data.details, "birthright": rest})
    assert [row["slug"] for row in without.birthright_rows()] == [c["slug"] for c in ROSTER if c["slug"] != "isaac"]


# ---------------------------------------------------------------- the pages


@pytest.mark.parametrize(("path", "kind", "part", "h1", "about", "about_href"), PAGES)
def test_an_item_list_page_has_a_row_for_every_item_with_its_lines(
    client: TestClient, data: GameData, path: str, kind: str, part: str, h1: str, about: str, about_href: str
) -> None:
    assert describe(path, data, "isaac.toys").kind == kind
    body = main(client.get(path).text)
    expected = having(part)
    assert f'<nav aria-label="Breadcrumb"><a href="/items">Items</a> / {h1}</nav><h1>{h1}</h1>' in body
    assert f'<p><a href="{about_href}">More about {about}</a></p>' in body
    assert "as of Repentance+ 1.9.7.15. A number can differ in Repentance.</p>" in body
    assert f"<p>{len(expected)} items</p>" in body
    found = rows(body)
    assert len(found) == len(expected)
    by_href = {href: lines for href, _, lines in found}
    for item_id, lines in expected.items():
        assert by_href[f"/items/{ITEMS[item_id]['slug']}"] == [escape(line) for line in lines], ITEMS[item_id]["name"]
    assert [name for _, name, _ in found] == [escape(n) for n in sorted(ITEMS[i]["name"] for i in expected)]


def test_the_locust_page_gives_the_locust_and_not_the_item_s_own_lines(client: TestClient) -> None:
    body = main(client.get("/abyss-locusts").text)
    assert (
        '<li><a href="/items/brimstone">Brimstone</a><ul><li>x1 Brimstone locust 2x Isaac&#x27;s damage</li></ul></li>'
    ) in body
    assert escape(DETAILS["items"]["118"]["lines"][0]) not in body
    # A passive item makes no wisp, so it is not on the wisp page.
    assert "/items/brimstone" not in main(client.get("/book-of-virtues-wisps").text)


def test_the_birthright_page_has_a_row_for_every_character_in_the_roster_s_order(client: TestClient) -> None:
    body = main(client.get("/birthright").text)
    title = "Birthright for every character"
    assert f'<nav aria-label="Breadcrumb"><a href="/characters">Characters</a> / {title}</nav><h1>{title}</h1>' in body
    assert '<p><a href="/items/birthright">More about Birthright</a></p>' in body
    assert f"<p>{len(ROSTER)} characters</p>" in body
    found = rows(body)
    assert [(href, name) for href, name, _ in found] == [
        (f"/characters/{c['slug']}", escape(c["name"])) for c in ROSTER
    ]
    for href, _, lines in found:
        assert lines == [escape(line) for line in DETAILS["birthright"][href.removeprefix("/characters/")]]


@pytest.mark.parametrize(
    ("path", "title", "parent", "name"),
    [
        ("/abyss-locusts", "Every Abyss Locust: Binding of Isaac Repentance | isaac.toys", "Items", "Abyss locusts"),
        (
            "/book-of-virtues-wisps",
            "All Book of Virtues Wisps: Binding of Isaac | isaac.toys",
            "Items",
            "Book of Virtues wisps",
        ),
        (
            "/birthright",
            f"All {len(ROSTER)} Birthright Effects: Binding of Isaac | isaac.toys",
            "Characters",
            "Birthright for every character",
        ),
    ],
)
def test_each_page_has_its_own_head_and_breadcrumbs(
    client: TestClient, path: str, title: str, parent: str, name: str
) -> None:
    html = client.get(path).text
    assert f"<title>{title}</title>" in html and len(title) <= 60
    assert len(re.findall(r"<h1[ >]", html)) == 1
    assert f'<link rel="canonical" href="https://isaac.toys{path}"' in html
    page, trail = json_ld(html)
    assert page["@type"] == "WebPage" and page["url"] == f"https://isaac.toys{path}" and page["name"] == title
    crumbs = trail["itemListElement"]
    assert isinstance(crumbs, list)
    assert [(c["name"], c["item"]) for c in crumbs] == [
        ("Builder", "https://isaac.toys/"),
        (parent, f"https://isaac.toys/{parent.lower()}"),
        (name, f"https://isaac.toys{path}"),
    ]


def test_the_three_titles_and_descriptions_are_no_other_page_s(data: GameData) -> None:
    every = [describe(path, data, "isaac.toys") for path in all_paths(data)]
    for path in LOOKUPS.values():
        page = describe(path, data, "isaac.toys")
        assert [p.path for p in every if p.title == page.title] == [path]
        assert [p.path for p in every if p.description == page.description] == [path]
        assert 50 <= len(page.description) <= 160


@pytest.mark.parametrize(
    "path", ["/Abyss-Locusts", "/abyss-locusts/brimstone", "/birthright/isaac", "/Birthright", "/book-of-virtues-wisp"]
)
def test_an_address_near_one_of_them_is_a_404(client: TestClient, path: str) -> None:
    r = client.get(path)
    assert r.status_code == 404 and "This room is empty" in r.text
    assert own_lines(r.text) is None


# ---------------------------------------------------------------- the links in


def test_item_and_character_pages_link_the_lists_and_the_lists_link_back(client: TestClient) -> None:
    brimstone = main(client.get("/items/brimstone").text)
    assert '<dt><a href="/abyss-locusts">Abyss locust</a></dt>' in brimstone
    assert "/book-of-virtues-wisps" not in brimstone
    d6 = main(client.get("/items/the-d6").text)
    assert '<dt><a href="/abyss-locusts">Abyss locust</a></dt>' in d6
    assert '<dt><a href="/book-of-virtues-wisps">Book of Virtues wisp</a></dt>' in d6
    assert '<h2><a href="/birthright">Birthright</a></h2>' in main(client.get("/characters/azazel").text)
    assert '<a href="/items/the-d6">The D6</a>' in main(client.get("/book-of-virtues-wisps").text)
    assert '<a href="/characters/azazel">Azazel</a>' in main(client.get("/birthright").text)


def test_the_sitemap_and_llms_txt_list_the_three(client: TestClient, data: GameData) -> None:
    sitemap = client.get("/sitemap.xml").text
    llms = client.get("/llms.txt").text
    for path in LOOKUPS.values():
        assert path in all_paths(data)
        assert f"<loc>https://isaac.toys{path}</loc>" in sitemap
        assert f"(https://isaac.toys{path}): " in llms
    assert "- [Abyss locusts](https://isaac.toys/abyss-locusts): the locust every item becomes with Abyss" in llms


# ---------------------------------------------------------------- the page's own lines, sent with it


@pytest.mark.parametrize(("path", "part"), [("/abyss-locusts", "abyss"), ("/book-of-virtues-wisps", "wisp")])
def test_an_item_list_page_carries_that_part_of_every_item_and_nothing_else(
    client: TestClient, path: str, part: str
) -> None:
    html = client.get(path).text
    block = own_lines(html)
    assert block is not None and sent_for(html) == path
    assert block["source"] == DETAILS["source"] and block["version"] == DETAILS["version"]
    assert block["trinkets"] == {} and block["birthright"] == {}
    # The part alone: no item's own lines, notes or other part ride along.
    assert block["items"] == {str(i): {part: lines} for i, lines in having(part).items()}
    whole = len(json.dumps(DETAILS, ensure_ascii=False, separators=(",", ":")).encode())
    sent = len(re.search(r'id="page-details"[^>]*>(.*?)</script>', html, flags=re.S).group(1).encode())  # type: ignore[union-attr]
    assert sent < whole / 4


def test_the_birthright_page_carries_every_character_s_lines_and_no_item_s(client: TestClient) -> None:
    html = client.get("/birthright").text
    block = own_lines(html)
    assert block is not None and sent_for(html) == "/birthright"
    assert block["birthright"] == {c["slug"]: DETAILS["birthright"][c["slug"]] for c in ROSTER}
    assert block["items"] == {} and block["trinkets"] == {}


def test_every_block_says_which_page_it_was_sent_for(client: TestClient) -> None:
    """The app drops a block on any other page, so a list page's part is never painted as an item's entry."""
    for path in ("/items/the-inner-eye", "/trinkets/missing-poster", "/characters/azazel", *LOOKUPS.values()):
        assert sent_for(client.get(path).text) == path, path


def test_a_list_page_s_block_cannot_close_its_own_element(data: GameData) -> None:
    hostile = {**data.details["items"]["118"], "abyss": ["</script><script>alert(1)</script>", "<!-- -->"]}
    doctored = replace(data, details={**data.details, "items": {**data.details["items"], "118": hostile}})
    tag = details_tag(describe("/abyss-locusts", doctored, "isaac.toys"), doctored)
    body = tag.removeprefix('<script type="application/json" id="page-details" data-path="/abyss-locusts">')
    body = body.removesuffix("</script>")
    assert "<" not in body
    assert json.loads(body)["items"]["118"]["abyss"] == hostile["abyss"]
