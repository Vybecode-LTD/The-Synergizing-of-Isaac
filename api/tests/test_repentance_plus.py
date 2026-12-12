"""What Repentance+ changes, read from both games' files (dev plans/contracts/repentance-plus-facts.md)."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import pytest

from .test_core import REPO, load_gamedata_script

METADATA = """<items>
    <item id="1" quality="3" tags="summonable tearsup offensive"/>
    <item id="2" quality="2" tags=""/>
    <trinket id="1" quality="0" tags=""/>
    <trinket id="3" quality="0" tags="battery"/>
</items>
"""

POOLS = """<ItemPools>
    <Pool Name="treasure">
        <!--The Sad Onion-->
        <Item Id="1" Weight="1" DecreaseBy="1" RemoveOn="0.1"/>
        <Item Id="10" Weight="1" DecreaseBy="1" RemoveOn="0.1"/>
    </Pool>
    <Pool Name="devil">
        <Item Id="10" Weight="1" DecreaseBy="1" RemoveOn="0.1"/>
    </Pool>
    <Pool Name="greedTreasure">
        <Item Id="1" Weight="1" DecreaseBy="1" RemoveOn="0.1"/>
    </Pool>
</ItemPools>
"""

PLAYERS = """<players root="gfx/characters/costumes/">
    <player id="0" name="#ISAAC_NAME" hp="6" birthright="#ISAAC_BIRTHRIGHT"><hair gfx="a.png" /></player>
    <player id="2" name="#CAIN_NAME" hp="4" keys="1" items="46" achievement="2" />
    <player id="5" name="#EVE_NAME" hp="4" items="122,117" />
    <player id="22" name="#ISAAC_B_NAME" pocketActive="45" />
</players>
"""

ITEMS = """<items>
    <active description="#D6" gfx="b.png" id="105" maxcharges="6" achievement="29" name="#D6_NAME" />
</items>
"""

TAGS = {("item", "transformations"): {}, ("item", "transformationsPlus"): {}}
RAW = {"name": "Thing", "text": "does a thing"}


@pytest.fixture(scope="module")
def script() -> Any:
    return load_gamedata_script()


def write(path: Path, text: str) -> Path:
    path.write_text(text, encoding="utf-8")
    return path


# ---------------------------------------------------------------- reading the files


def test_quality_keeps_tags_only_where_there_are_some(script: Any, tmp_path: Path) -> None:
    found = script.extract_quality(write(tmp_path / "m.xml", METADATA))
    assert found["items"] == {
        "1": {"quality": 3, "tags": ["summonable", "tearsup", "offensive"]},
        "2": {"quality": 2},
    }
    assert found["trinkets"] == {"1": {"quality": 0}, "3": {"quality": 0, "tags": ["battery"]}}


def test_pools_list_each_items_pools_in_the_files_order(script: Any, tmp_path: Path) -> None:
    pools = script.extract_pools(write(tmp_path / "p.xml", POOLS))
    assert pools == {"1": ["treasure", "greedTreasure"], "10": ["treasure", "devil"]}
    # The order game-facts.json already used: ids as text, so the file's diff shows only what changed.
    assert list(pools) == ["1", "10"]


def test_players_read_starting_items_and_pocket_actives(script: Any, tmp_path: Path) -> None:
    players = script.extract_players(write(tmp_path / "pl.xml", PLAYERS))
    assert players == {
        "0": {"items": [], "pocketActive": None},
        "2": {"items": [46], "pocketActive": None, "achievement": 2},
        "22": {"items": [], "pocketActive": 45},
        "5": {"items": [122, 117], "pocketActive": None},
    }


def test_import_reads_both_games_and_not_repentance_plus_players(script: Any, tmp_path: Path, monkeypatch: Any) -> None:
    rep, plus, sources = tmp_path / "rep", tmp_path / "plus", tmp_path / "sources"
    for folder in (rep, plus, sources):
        folder.mkdir()
    for folder in (rep, plus):
        write(folder / "items_metadata.xml", METADATA)
        write(folder / "itempools.xml", POOLS)
        write(folder / "items.xml", ITEMS)
    write(rep / "players.xml", PLAYERS)
    for folder in (rep, plus):
        write(folder / "achievements.xml", "<achievements><achievement id='2' text='Cain' /></achievements>")
    # Repentance+'s players.xml drops starting items the game still gives: it must not be read at all.
    write(plus / "players.xml", "not xml at all")
    write(sources / "game-facts.json", json.dumps({"keep": 1}))
    monkeypatch.setattr(script, "SOURCES", sources)

    script.import_game_files(rep, "mirror 1.7.9b resources-dlc3", plus, "mirror 1.9.7.15 resources")
    written = json.loads((sources / "game-facts.json").read_text(encoding="utf-8"))
    assert written["keep"] == 1
    assert list(written["quality"]) == ["items", "source", "trinkets"]
    assert written["quality"]["source"] == "mirror 1.7.9b resources-dlc3/items_metadata.xml"
    assert written["players"]["players"]["2"] == {"items": [46], "pocketActive": None, "achievement": 2}
    assert written["itemFacts"]["items"]["105"] == {"charge": 6, "unlock": 29}
    assert set(written["plus"]) == {"source", "quality", "pools", "itemFacts", "achievements"}
    assert written["plus"]["source"] == "mirror 1.9.7.15 resources"
    assert written["plus"]["pools"]["10"] == ["treasure", "devil"]


# ---------------------------------------------------------------- what differs


def base(script: Any, n: int, quality: int, pools: list[str], game: dict[str, Any] | None = None) -> dict[str, Any]:
    return dict(script.build_record(n, RAW, {"quality": quality}, pools, "item", TAGS, game))


def plus_files(n: int, quality: int, pools: list[str], game: dict[str, Any] | None = None) -> dict[str, Any]:
    key = str(n)
    return {
        "quality": {"items": {key: {"quality": quality}}, "trinkets": {}},
        "pools": {key: pools},
        "itemFacts": {"items": {key: game} if game else {}, "trinkets": {}},
    }


def differences(script: Any, n: int, before: tuple[Any, ...], after: tuple[Any, ...]) -> dict[str, Any]:
    result: dict[str, Any] = script.plus_differences(base(script, n, *before), str(n), RAW, plus_files(n, *after), TAGS)
    return result


@pytest.mark.parametrize(
    ("before", "after", "expected"),
    [
        ((3, ["treasure"]), (3, ["treasure"]), {}),
        ((3, ["treasure"]), (2, ["treasure"]), {"quality": 2}),
        # Dry Baby: joins the Devil Room, so it gains the usual price of 1.
        ((3, ["treasure"]), (3, ["devil", "treasure"]), {"devilPrice": 1, "poolsAdded": ["devil"]}),
        # Brother Bobby: leaves it, and the price goes with it, said once as a pool.
        ((1, ["devil", "treasure"]), (1, ["treasure"]), {"poolsRemoved": ["devil"]}),
        # Ocular Rift: stays, and its price drops from 2 to 1.
        ((3, ["devil"], {"devilPrice": 2}), (2, ["devil"]), {"quality": 2, "devilPrice": 1}),
        ((2, ["beggar", "shop", "treasure"]), (2, ["treasure"]), {"poolsRemoved": ["beggar", "shop"]}),
        # Greed Mode pools stay out, as they do for Repentance.
        ((2, ["treasure"]), (2, ["greedDevil", "treasure"]), {}),
        ((1, ["treasure"], {"charge": 6}), (3, ["treasure"], {"charge": 4}), {"quality": 3, "charge": 4}),
        ((0, ["treasure"], {"charge": 1}), (0, ["treasure"], {"charge": "timed"}), {"charge": "timed"}),
    ],
)
def test_only_what_changes_is_kept(
    script: Any, before: tuple[Any, ...], after: tuple[Any, ...], expected: dict[str, Any]
) -> None:
    assert differences(script, 10, before, after) == expected


def test_a_varying_charge_varies_in_both(script: Any) -> None:
    """D infinity's file count changes, but the site says its charge varies either way."""
    assert differences(script, 489, (2, ["treasure"], {"charge": 2}), (2, ["treasure"], {"charge": 4})) == {}


def test_a_fact_the_wiki_contradicts_is_left_out(script: Any) -> None:
    """Mega Bean (351): the files say 6 charges in Repentance+, the wiki's infobox 3 rooms."""
    assert script.PLUS_UNCONFIRMED == {351: ("charge",)}
    assert differences(script, 351, (1, ["treasure"], {"charge": 3}), (1, ["treasure"], {"charge": 6})) == {}
    # Control: its quality would still show; only the contradicted fact is dropped.
    assert differences(script, 351, (1, ["treasure"], {"charge": 3}), (2, ["treasure"], {"charge": 6})) == {
        "quality": 2
    }


@pytest.mark.parametrize(
    ("before", "after", "message"),
    [
        ((2, ["treasure"], {"pickups": {"keys": 1}}), (2, ["treasure"], {"pickups": {"keys": 2}}), "its pickups"),
        ((2, ["treasure"]), (2, ["treasure"], {"unlock": True}), "its unlock"),
        ((2, ["treasure"], {"charge": 3}), (2, ["treasure"]), "drops its charge"),
    ],
)
def test_build_stops_on_a_change_the_pages_cannot_show(
    script: Any, before: tuple[Any, ...], after: tuple[Any, ...], message: str
) -> None:
    with pytest.raises(SystemExit, match=message):
        differences(script, 10, before, after)


# ---------------------------------------------------------------- validate

POOL_NAMES = {"treasure", "devil", "shop", "keyMaster"}


def plus_item(plus: Any, **fields: Any) -> dict[str, Any]:
    return {"name": "Thing", "quality": 2, "pools": ["treasure", "devil"], "devilPrice": 1, "plus": plus, **fields}


@pytest.mark.parametrize(
    ("record", "problem"),
    [
        (plus_item({}), "at least one difference"),
        (plus_item(None), "at least one difference"),
        (plus_item({"stats": {"damage": 1}}), "cannot show: stats"),
        (plus_item({"quality": 2}), "plus quality"),
        (plus_item({"quality": 5}), "plus quality"),
        (plus_item({"charge": 0}), "plus charge"),
        (plus_item({"charge": 4}, charge=4), "plus charge"),
        (plus_item({"devilPrice": 3}), "plus devil price"),
        (plus_item({"devilPrice": 1}), "plus devil price"),
        (plus_item({"poolsAdded": ["devil"]}), "plus poolsAdded"),
        (plus_item({"poolsAdded": ["nowhere"]}), "plus poolsAdded"),
        (plus_item({"poolsAdded": []}), "plus poolsAdded"),
        (plus_item({"poolsRemoved": ["shop"]}), "plus poolsRemoved"),
        (plus_item({"quality": 3}, pools=["attic"]), "pool 'attic' has no name"),
    ],
)
def test_validate_names_each_bad_plus(script: Any, record: dict[str, Any], problem: str) -> None:
    found = script.validate_plus(record, POOL_NAMES)
    assert any(problem in p for p in found), found


def test_validate_passes_a_good_plus_and_an_item_without_one(script: Any) -> None:
    good = plus_item(
        {"quality": 3, "charge": "timed", "devilPrice": 2, "poolsAdded": ["shop"], "poolsRemoved": ["devil"]}
    )
    assert script.validate_plus(good, POOL_NAMES) == []
    assert script.validate_plus({"name": "Plain", "pools": ["treasure"]}, POOL_NAMES) == []


# ---------------------------------------------------------------- the shipped data


def test_the_shipped_data_carries_what_the_wiki_confirms() -> None:
    """Checked against the wiki's Repentance+ page (rev 274844) and item infoboxes on 2026-12-10."""
    items = {i["name"]: i for i in json.loads((REPO / "data" / "items.json").read_text(encoding="utf-8"))}
    assert items["Dry Baby"]["plus"] == {"devilPrice": 1, "poolsAdded": ["devil"]}
    assert items["Brother Bobby"]["plus"] == {"poolsRemoved": ["devil"]}
    assert items["Ocular Rift"]["plus"] == {"quality": 2, "devilPrice": 1}
    assert items["D100"]["plus"] == {"quality": 1}
    assert items["Void"]["plus"] == {"quality": 3, "charge": 4}
    assert "plus" not in items["Mega Bean"]
    assert "plus" not in items["The Sad Onion"]
    # Repentance stays the base the site shows (decision 0006).
    assert items["D100"]["quality"] == 3
