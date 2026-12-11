"""Item-pool and transformation pages (dev plans/contracts/pool-and-transformation-pages.md)."""

from __future__ import annotations

import json
import re

import pytest
from fastapi.testclient import TestClient

from app.gamedata import GameData, pool_slug
from app.pages import describe
from app.server_copy import wiki_page_url


def main(html: str) -> str:
    return html.split("<main>", 1)[1].split("</main>", 1)[0]


def json_ld(html: str) -> list[dict[str, object]]:
    blocks = re.findall(r'<script type="application/ld\+json">(.*?)</script>', html, flags=re.S)
    return [json.loads(b.replace("<\\/", "</")) for b in blocks]


# ---------------------------------------------------------------- the rules


@pytest.mark.parametrize(
    ("name", "slug"),
    [
        ("Devil Room", "devil-room"),
        ("Mom's Chest", "moms-chest"),
        ("Mom\N{RIGHT SINGLE QUOTATION MARK}s Chest", "moms-chest"),
        ("Ultra Secret Room", "ultra-secret-room"),
        ("  Odd -- Name!  ", "odd-name"),
    ],
)
def test_a_pool_s_address_comes_from_its_name(name: str, slug: str) -> None:
    assert pool_slug(name) == slug


def test_every_pool_has_its_own_address_and_every_pool_in_the_data_has_a_page(data: GameData) -> None:
    pools = data.pool_list()
    assert len(pools) == 24
    assert len({p["slug"] for p in pools}) == 24
    in_data = {pool for item in data.items for pool in item.get("pools", [])}
    assert in_data <= {p["id"] for p in pools}


def test_a_pool_lists_its_items_best_quality_first_then_by_name(data: GameData) -> None:
    devil = data.pool_by_slug("devil-room")
    assert devil is not None
    items = [data.item_by_id[i] for i in devil["items"]]
    assert items == sorted(items, key=lambda i: (-i["quality"], i["name"]))
    assert {i["id"] for i in items} == {i["id"] for i in data.items if "devil" in i.get("pools", [])}
    assert items[0]["name"] == "Abyss"


def test_what_repentance_plus_changes_in_a_pool_comes_from_each_item_s_plus(data: GameData) -> None:
    devil = data.pool_by_slug("devil-room")
    shop = data.pool_by_slug("shop")
    assert devil is not None and shop is not None
    names = lambda ids: [data.item_by_id[i]["name"] for i in ids]  # noqa: E731
    assert names(devil["plusAdded"]) == ["Dry Baby"]
    assert names(devil["plusRemoved"]) == ["Brother Bobby", "Sister Maggy"]
    assert names(shop["plusRemoved"]) == ["Portable Slot"] and shop["plusAdded"] == []
    # An item Repentance+ adds is not in the pool in Repentance.
    assert data.item_by_slug["dry-baby"]["id"] not in devil["items"]


def test_a_transformation_s_members_are_marked_where_only_repentance_plus_counts_them(data: GameData) -> None:
    guppy = data.transformation_by_slug("guppy")
    necromancer = data.transformation_by_slug("necromancer")
    assert guppy is not None and necromancer is not None
    members = data.transformation_members(guppy)
    assert [(k, r["name"], p) for k, r, p in members][-1] == ("trinket", "Kid's Drawing", False)
    assert len(members) == 8 and not any(p for _, _, p in members)
    assert all(p for _, _, p in data.transformation_members(necromancer))
    assert data.transformation_by_slug("Guppy") is None


def test_the_wiki_link_is_the_page_the_list_was_read_from(data: GameData) -> None:
    assert wiki_page_url(data, "Yes Mother?") == "https://bindingofisaacrebirth.wiki.gg/wiki/Yes_Mother%3F"
    assert wiki_page_url(data, "Spider Baby") == "https://bindingofisaacrebirth.wiki.gg/wiki/Spider_Baby"


# ---------------------------------------------------------------- the pages crawlers read


def test_the_pool_list_links_every_pool_with_its_count(client: TestClient, data: GameData) -> None:
    body = main(client.get("/pools").text)
    assert body.count('<a href="/pools/') == 24
    devil = len([i for i in data.items if "devil" in i.get("pools", [])])
    assert f'<a href="/pools/devil-room">Devil Room</a>: {devil} items' in body


def test_a_pool_page_lists_its_items_and_what_repentance_plus_changes(client: TestClient) -> None:
    html = client.get("/pools/devil-room").text
    body = main(html)
    assert "<h1>Devil Room items</h1>" in body
    assert '<li><a href="/items/abyss">Abyss</a>, quality 4</li>' in body
    assert "<h2>Also in this pool in Repentance+</h2>" in body and 'href="/items/dry-baby"' in body
    assert "<h2>Not in this pool in Repentance+</h2>" in body and 'href="/items/sister-maggy"' in body
    crumbs = next(b for b in json_ld(html) if b["@type"] == "BreadcrumbList")
    names = [e["name"] for e in crumbs["itemListElement"]]  # type: ignore[index]
    assert names == ["Builder", "Item pools", "Devil Room items"]


def test_a_pool_with_no_repentance_plus_change_has_no_such_heading(client: TestClient) -> None:
    body = main(client.get("/pools/angel-room").text)
    assert "Repentance+" not in body


def test_the_transformation_list_links_each_with_what_it_needs(client: TestClient) -> None:
    body = main(client.get("/transformations").text)
    assert body.count('<a href="/transformations/') == 15
    assert '<a href="/transformations/guppy">Guppy</a>: Any 3 of 8' in body
    assert '<a href="/transformations/necromancer">Necromancer</a> (Repentance+ only): Any 3 of 3' in body
    assert '<a href="/transformations/stompy">Stompy</a>: 3 in all, from 2 and more' in body


def test_a_transformation_page_lists_what_counts_and_its_source(client: TestClient) -> None:
    body = main(client.get("/transformations/guppy").text)
    assert "<h1>Guppy</h1>" in body
    assert "<p>To transform, pick up any 3 of these 8 items and trinkets.</p>" in body
    assert '<li><a href="/items/guppys-head">Guppy&#x27;s Head</a></li>' in body
    assert '<li><a href="/trinkets/kids-drawing">Kid&#x27;s Drawing</a></li>' in body
    assert 'href="https://bindingofisaacrebirth.wiki.gg/wiki/Guppy">' in body
    assert "revision 262417" in body


def test_a_transformation_only_repentance_plus_counts_says_so(client: TestClient) -> None:
    body = main(client.get("/transformations/necromancer").text)
    assert "<p>Repentance+ only. To transform, pick up any 3 of these 3 items and trinkets.</p>" in body
    assert body.count("(Repentance+ only)</a></li>") == 3


def test_a_transformation_note_is_shown(client: TestClient) -> None:
    assert "<p>One Makes You Larger pills count too.</p>" in main(client.get("/transformations/stompy").text)


def test_a_transformation_its_list_cannot_complete_never_asks_for_the_impossible(
    client: TestClient, data: GameData
) -> None:
    """Stompy needs 3 and lists 2 items: its pills make up the rest. It read "any 3 of these 2" (Codex, PR #25)."""
    html = client.get("/transformations/stompy").text
    assert "<p>To transform, pick up 3 in all: these 2 count, and so do the pickups noted below.</p>" in main(html)
    page = describe("/transformations/stompy", data, "isaac.toys")
    assert page.description.endswith("how many you need: 3 in all, from 2 and more.")
    assert "3 of these 2" not in html and "any 3 of 2" not in html.lower()


def test_an_item_page_links_the_pools_it_is_found_in(client: TestClient) -> None:
    body = main(client.get("/items/brimstone").text)
    assert '<p>Found in: <a href="/pools/devil-room">Devil Room</a>' in body


def test_the_home_page_links_both_lists(client: TestClient) -> None:
    body = main(client.get("/").text)
    assert '<a href="/pools">Item pools</a>' in body and '<a href="/transformations">Transformations</a>' in body


def test_the_kinds_are_what_the_browser_calls_them(data: GameData) -> None:
    assert describe("/pools", data, "isaac.toys").kind == "pools"
    assert describe("/pools/shop", data, "isaac.toys").kind == "pool"
    assert describe("/transformations", data, "isaac.toys").kind == "transformations"
    assert describe("/transformations/bob", data, "isaac.toys").kind == "transformation"
    assert describe("/transformations/bob/", data, "isaac.toys").kind == "transformation"
