"""The game's own facts on item and trinket pages: extraction, build, validation (contracts/item-facts.md)."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import pytest

from .test_core import load_gamedata_script

ITEMS_XML = """<items gfxroot="gfx/items/" version="1">
  <passive cache="firedelay" description="#SAD_ONION" gfx="a.png" id="1" name="#SAD_ONION_NAME" />
  <active description="#D6" gfx="b.png" id="105" maxcharges="6" achievement="29" name="#D6_NAME" />
  <active chargetype="timed" description="#CANDLE" gfx="c.png" id="164" maxcharges="110" name="#CANDLE_NAME" />
  <active chargetype="special" description="#TEARS" gfx="d.png" id="323" maxcharges="6" name="#TEARS_NAME" />
  <active description="#RAZOR" gfx="e.png" id="126" maxcharges="0" name="#RAZOR_NAME" />
  <passive achievement="28" bombs="5" description="#MEGA" gfx="f.png" id="106" name="#MEGA_NAME" />
  <passive description="#BRIM" devilprice="2" gfx="g.png" id="118" name="#BRIM_NAME" />
  <passive coins="0" keys="99" description="#SKEL" gfx="h.png" id="175" name="#SKEL_NAME" />
  <familiar description="#BOBBY" gfx="i.png" id="8" name="#BOBBY_NAME" />
  <null id="1" name="#NULL" />
  <trinket achievement="101" description="#PENNY" gfx="t.png" id="1" name="#PENNY_NAME" />
  <trinket description="#CORK" gfx="u.png" id="106" name="#CORK_NAME" />
</items>
"""


@pytest.fixture(scope="module")
def script() -> Any:
    return load_gamedata_script()


@pytest.fixture
def facts(script: Any, tmp_path: Path) -> dict[str, Any]:
    path = tmp_path / "items.xml"
    path.write_text(ITEMS_XML, encoding="utf-8")
    result: dict[str, Any] = script.extract_item_facts(path)
    return result


def test_extraction_reads_each_kind_of_charge_and_leaves_charge_zero_out(facts: dict[str, Any]) -> None:
    items = facts["items"]
    assert items["105"] == {"charge": 6, "unlock": True}
    assert items["164"] == {"charge": "timed"}
    assert items["323"] == {"charge": "special"}
    # Razor Blade: 0 is used for single-use items and items usable at will alike, so it says nothing.
    assert "126" not in items
    assert "1" not in items  # a passive with nothing to say


def test_extraction_reads_devil_prices_pickups_familiars_and_unlocks(facts: dict[str, Any]) -> None:
    items = facts["items"]
    assert items["106"] == {"pickups": {"bombs": 5}, "unlock": True}
    assert items["118"] == {"devilPrice": 2}
    assert items["175"] == {"pickups": {"keys": 99}}  # coins="0" gives nothing
    assert items["8"] == {"familiar": True}
    assert facts["trinkets"] == {"1": {"unlock": True}}
    assert list(items) == sorted(items, key=int)


def test_extraction_reads_a_utf16_file_as_powershell_writes_it(script: Any, tmp_path: Path) -> None:
    path = tmp_path / "items.xml"
    path.write_bytes(ITEMS_XML.encode("utf-16"))
    assert script.extract_item_facts(path)["items"]["118"] == {"devilPrice": 2}


def test_import_writes_item_facts_and_keeps_the_rest(script: Any, tmp_path: Path, monkeypatch: Any) -> None:
    sources = tmp_path / "sources"
    sources.mkdir()
    (sources / "game-facts.json").write_text(json.dumps({"quality": {"q": 1}, "pools": {}, "players": {}}))
    xml = tmp_path / "items.xml"
    xml.write_text(ITEMS_XML, encoding="utf-8")
    monkeypatch.setattr(script, "SOURCES", sources)

    script.import_item_facts(xml)
    written = json.loads((sources / "game-facts.json").read_text(encoding="utf-8"))
    assert written["quality"] == {"q": 1}
    assert written["itemFacts"]["items"]["105"] == {"charge": 6, "unlock": True}


def test_import_sources_keeps_the_item_facts(script: Any, tmp_path: Path, monkeypatch: Any) -> None:
    sources, facts_dir, tracker = tmp_path / "sources", tmp_path / "facts", tmp_path / "tracker"
    for folder in (sources, facts_dir, tracker / "collectibles"):
        folder.mkdir(parents=True)
    (sources / "game-facts.json").write_text(
        json.dumps({"quality": {}, "itemFacts": {"items": {"1": {"unlock": True}}}})
    )
    for name in ("quality", "players", "pools"):
        (facts_dir / f"{name}.json").write_text("{}")
    (tracker / "items.json").write_text("{}")
    (tracker / "LICENSE.txt").write_text("BSD")
    monkeypatch.setattr(script, "SOURCES", sources)
    monkeypatch.setattr(script, "SPRITES", tmp_path / "sprites")
    monkeypatch.setattr(script, "CHARACTERS", [])

    script.import_sources(tracker, facts_dir)
    written = json.loads((sources / "game-facts.json").read_text(encoding="utf-8"))
    assert written["itemFacts"] == {"items": {"1": {"unlock": True}}}


def test_import_sources_keeps_what_the_game_files_import_wrote(script: Any, tmp_path: Path, monkeypatch: Any) -> None:
    """contracts/repentance-plus-facts.md: refreshing the tracker once dropped every part but itemFacts, so it
    would have dropped Repentance+'s `plus`. Without --facts it keeps quality, pools and players too."""
    sources, facts_dir, tracker = tmp_path / "sources", tmp_path / "facts", tmp_path / "tracker"
    for folder in (sources, facts_dir, tracker / "collectibles"):
        folder.mkdir(parents=True)
    previous = {"quality": {"q": 1}, "pools": {"p": 1}, "players": {"x": 1}, "itemFacts": {}, "plus": {"source": "s"}}
    (sources / "game-facts.json").write_text(json.dumps(previous))
    for name in ("quality", "players", "pools"):
        (facts_dir / f"{name}.json").write_text(json.dumps({"new": name}))
    (tracker / "items.json").write_text("{}")
    (tracker / "LICENSE.txt").write_text("BSD")
    monkeypatch.setattr(script, "SOURCES", sources)
    monkeypatch.setattr(script, "SPRITES", tmp_path / "sprites")
    monkeypatch.setattr(script, "CHARACTERS", [])

    script.import_sources(tracker, facts_dir)
    written = json.loads((sources / "game-facts.json").read_text(encoding="utf-8"))
    assert written["plus"] == {"source": "s"}
    assert written["quality"] == {"new": "quality"}

    (sources / "game-facts.json").write_text(json.dumps(previous))
    script.import_sources(tracker)
    assert json.loads((sources / "game-facts.json").read_text(encoding="utf-8")) == previous


def test_build_gives_a_devil_price_to_devil_room_items_only(script: Any) -> None:
    tags = {("item", "transformations"): {}, ("item", "transformationsPlus"): {}}
    raw = {"name": "Thing", "text": "does a thing"}
    devil = script.build_record(1, raw, None, ["devil", "treasure"], "item", tags, {"charge": 3})
    assert devil["devilPrice"] == 1 and devil["charge"] == 3
    priced = script.build_record(2, raw, None, ["devil"], "item", tags, {"devilPrice": 2})
    assert priced["devilPrice"] == 2
    elsewhere = script.build_record(3, raw, None, ["treasure"], "item", tags, {"devilPrice": 2})
    assert "devilPrice" not in elsewhere


def test_build_says_the_charge_varies_where_the_wiki_does(script: Any) -> None:
    """PR #19 review: D infinity's file says 2, Blank Card, Placebo and Clear Rune 4, but in Repentance each
    one's recharge changes with what it last used (the wiki's infoboxes: `recharge = … variable`)."""
    tags = {("item", "transformations"): {}, ("item", "transformationsPlus"): {}}
    raw = {"name": "Thing", "text": "does a thing"}
    for game_id in (489, 286, 348, 263):
        assert script.build_record(game_id, raw, None, [], "item", tags, {"charge": 4})["charge"] == "varies"
    # Control: any other active keeps the file's count.
    assert script.build_record(105, raw, None, [], "item", tags, {"charge": 6})["charge"] == 6


def test_effects_write_dmg_out_and_nothing_else(script: Any) -> None:
    assert script.sentence("+1 dmg, Dmg up") == "+1 damage, Damage up"
    assert script.sentence("dmg") == "Damage"
    assert script.sentence("dmgs, admg, dmg2") == "Dmgs, admg, dmg2"


def item(**fields: Any) -> dict[str, Any]:
    return {"name": "Thing", "effect": "Does it", "type": "active", "pools": [], **fields}


@pytest.mark.parametrize(
    ("record", "problem"),
    [
        (item(effect="+1 dmg"), "still says 'dmg'"),
        (item(charge=0), "charge 0"),
        (item(charge="slow"), "charge 'slow'"),
        (item(charge=2, type="passive"), "not active"),
        (item(pools=["devil"]), "devil price must be 1 or 2, not None"),
        (item(pools=["devil"], devilPrice=3), "not 3"),
        (item(devilPrice=1), "outside the Devil Room pool"),
        (item(pickups={}), "pickups must"),
        (item(pickups={"hearts": 1}), "pickups must"),
        (item(pickups={"bombs": 0}), "pickups must"),
        (item(familiar=False), "familiar must"),
        (item(unlock="yes"), "unlock must"),
        # PR #19 review: an explicit null slipped past, and True or 1.0 passed for a price of 1.
        (item(charge=None), "charge None"),
        (item(pickups=None), "pickups must"),
        (item(devilPrice=None), "outside the Devil Room pool"),
        (item(pools=["devil"], devilPrice=True), "not True"),
        (item(pools=["devil"], devilPrice=1.0), "not 1.0"),
        (item(charge=True), "charge True"),
        # A varying charge belongs to the four items the wiki marks variable, and they must say so.
        (item(charge="varies"), "only D infinity, Blank Card, Placebo and Clear Rune"),
        ({**item(charge=2), "id": 489}, "its charge varies"),
    ],
)
def test_validate_names_each_bad_shape(script: Any, record: dict[str, Any], problem: str) -> None:
    found = script.validate_game_facts("item", record)
    assert any(problem in p for p in found), found


def test_validate_passes_good_facts_and_keeps_trinkets_to_their_own(script: Any) -> None:
    good = item(charge="timed", pools=["devil"], devilPrice=2, pickups={"keys": 99}, familiar=True, unlock=True)
    assert script.validate_game_facts("item", good) == []
    assert script.validate_game_facts("item", {**item(charge="varies"), "id": 489}) == []
    assert script.validate_game_facts("trinket", {"name": "Penny", "effect": "x", "unlock": True}) == []
    assert "only apply to items" in script.validate_game_facts("trinket", {"name": "P", "effect": "x", "charge": 2})[0]
