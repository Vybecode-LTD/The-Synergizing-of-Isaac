"""Cards, runes and pills as data (dev plans/contracts/cards-runes-pills-pages.md): what the import reads from
the game's files, what build makes of it, and what validate catches."""

from __future__ import annotations

import json
import shutil
from collections.abc import Callable
from pathlib import Path
from typing import Any

import pytest

from .test_achievements import ACHIEVEMENTS, PLUS, write
from .test_core import REPO, load_gamedata_script
from .test_details import CHARACTERS, INFO, WORDS

# pocketitems.xml as Repentance+ ships it: a NULL card, names that are keys into the string table, runes as
# elements of their own, and the soul stones as cards of type rune.
POCKET = """<pocketitems>
\t<card id="0" name="NULL" />
\t<card type="tarot" pickup="1" description="#THE_FOOL_DESCRIPTION" id="1" name="#THE_FOOL_NAME" mimiccharge="2" />
\t<rune type="rune" achievement="89" description="#HAGALAZ_DESCRIPTION" id="32" name="#HAGALAZ_NAME" />
\t<card type="tarot_reverse" achievement="82" description="#THE_FOOL_R_DESCRIPTION" id="56" name="#THE_FOOL_R_NAME" />
\t<!-- Soul stones -->
\t<card type="rune" achievement="618" description="#SOUL_OF_ISAAC_DESCRIPTION" id="81" name="#SOUL_OF_ISAAC_NAME" />
\t<pilleffect id="0" name="#BAD_GAS_NAME" class="1+" />
\t<pilleffect id="8" name="#I_FOUND_PILLS_NAME" description="#I_FOUND_PILLS_DESCRIPTION" class="0" />
\t<pilleffect id="28" achievement="75" name="#PERCS_NAME" class="2+" />
</pocketitems>
"""
# stringtable.sta: a language list, then a category per kind of text. "#HAGALAZ_NAME" is in two categories.
STRINGS = """<?xml version="1.0" encoding="UTF-8"?>
<stringtable>
    <languages>
        <language id="21" index="0" name="Key"/>
        <language id="0" index="1" name="English"/>
        <language id="6" index="2" name="German"/>
    </languages>
    <category name="Items">
        <key name="HAGALAZ_NAME"><string>Not this one</string><string>Nicht das</string></key>
    </category>
    <category name="PocketItems">
        <key name="THE_FOOL_NAME"><string>0 - The Fool</string><string>0 - Der Narr</string></key>
        <key name="THE_FOOL_DESCRIPTION"><string>Where journey begins</string><string>Wo die Reise</string></key>
        <key name="THE_FOOL_R_NAME"><string>0 - The Fool?</string><string>0 - Der Narr?</string></key>
        <key name="THE_FOOL_R_DESCRIPTION"><string>Let go and move on</string><string>Lass los</string></key>
        <key name="HAGALAZ_NAME"><string>Hagalaz</string><string>Hagalaz</string></key>
        <key name="HAGALAZ_DESCRIPTION"><string>Destruction</string><string>Zerstorung</string></key>
        <key name="SOUL_OF_ISAAC_NAME"><string>Soul of Isaac</string><string>Isaacs Seele</string></key>
        <key name="SOUL_OF_ISAAC_DESCRIPTION"><string>Reroll... or not</string><string>Neu</string></key>
        <key name="BAD_GAS_NAME"><string>Bad Gas</string><string>Gase</string></key>
        <key name="I_FOUND_PILLS_NAME"><string>I Found Pills</string><string>Pillen</string></key>
        <key name="I_FOUND_PILLS_DESCRIPTION"><string>...and ate them</string><string>...gegessen</string></key>
        <key name="PERCS_NAME"><string>Percs!</string><string>Percs!</string></key>
    </category>
</stringtable>
"""
ITEMS = [
    {"id": 75, "name": "PHD"},
    {"id": 286, "name": "Blank Card"},
    {"id": 348, "name": "Placebo"},
    {"id": 451, "name": "Tarot Cloth"},
    {"id": 654, "name": "False PHD"},
]
TRINKETS = [{"id": 61, "name": "The Left Hand"}, {"id": 63, "name": "Safety Scissors"}]


@pytest.fixture(scope="module")
def script() -> Any:
    return load_gamedata_script()


@pytest.fixture
def pocket(script: Any, tmp_path: Path) -> dict[str, Any]:
    found: dict[str, Any] = script.extract_pocket(
        write(tmp_path / "pocketitems.xml", POCKET), write(tmp_path / "stringtable.sta", STRINGS)
    )
    return found


# ---------------------------------------------------------------- reading the files


def test_the_import_reads_each_name_quote_type_and_unlock_in_english(pocket: dict[str, Any]) -> None:
    assert pocket == {
        "cards": {
            "1": {"name": "0 - The Fool", "quote": "Where journey begins", "type": "tarot"},
            "32": {"name": "Hagalaz", "quote": "Destruction", "type": "rune", "unlock": 89},
            "56": {"name": "0 - The Fool?", "quote": "Let go and move on", "type": "tarot_reverse", "unlock": 82},
            # A soul stone is a rune to the game; the file writes it as a card, which is how it is told apart.
            "81": {
                "name": "Soul of Isaac",
                "quote": "Reroll... or not",
                "type": "rune",
                "unlock": 618,
                "soulStone": True,
            },
        },
        "pills": {
            "0": {"name": "Bad Gas"},
            "8": {"name": "I Found Pills", "quote": "...and ate them"},
            "28": {"name": "Percs!", "unlock": 75},
        },
    }


@pytest.mark.parametrize(
    ("before", "after", "message"),
    [
        ("#PERCS_NAME", "#PERCS_GONE", "PERCS_GONE"),
        ("#PERCS_NAME", "Percs!", "pilleffect 28: its name is not a key"),
        ("<pilleffect id", "<potion id", "no words for: potion"),
    ],
)
def test_something_the_import_cannot_read_stops_it(
    script: Any, tmp_path: Path, before: str, after: str, message: str
) -> None:
    xml = write(tmp_path / "pocketitems.xml", POCKET.replace(before, after))
    with pytest.raises(SystemExit, match=message):
        script.extract_pocket(xml, write(tmp_path / "stringtable.sta", STRINGS))


def test_a_string_table_whose_first_language_is_not_english_stops_it(script: Any, tmp_path: Path) -> None:
    swapped = STRINGS.replace('index="1" name="English"', 'index="1" name="Japanese"')
    with pytest.raises(SystemExit, match="Japanese"):
        script.extract_pocket(write(tmp_path / "pocketitems.xml", POCKET), write(tmp_path / "stringtable.sta", swapped))


def test_the_import_of_both_games_adds_them_and_says_where_they_came_from(
    script: Any, tmp_path: Path, monkeypatch: Any, capsys: Any
) -> None:
    rep, plus, sources = tmp_path / "rep", tmp_path / "plus", tmp_path / "sources"
    for folder in (rep, plus, sources):
        folder.mkdir()
    for folder in (rep, plus):
        write(folder / "items_metadata.xml", "<items />")
        write(folder / "itempools.xml", "<ItemPools />")
        write(folder / "items.xml", "<items />")
    write(rep / "players.xml", "<players />")
    write(rep / "achievements.xml", ACHIEVEMENTS)
    write(plus / "achievements.xml", PLUS)
    write(sources / "game-facts.json", json.dumps({"pocket": {"cards": "as they were"}}))
    monkeypatch.setattr(script, "SOURCES", sources)

    def imported() -> dict[str, Any]:
        script.import_game_files(rep, "mirror rep", plus, "mirror plus")
        facts: dict[str, Any] = json.loads((sources / "game-facts.json").read_text(encoding="utf-8"))
        return facts

    assert imported()["pocket"] == {"cards": "as they were"}
    assert "no pocketitems.xml" in capsys.readouterr().out
    write(plus / "pocketitems.xml", POCKET)
    write(plus / "stringtable.sta", STRINGS)
    facts = imported()
    assert facts["pocket"]["source"] == "mirror plus/pocketitems.xml, stringtable.sta"
    assert len(facts["pocket"]["cards"]) == 4 and len(facts["pocket"]["pills"]) == 3


# ---------------------------------------------------------------- what build makes of them


def lines(*said: Any) -> list[dict[str, Any]]:
    return [{"text": text, **conditions} for text, conditions in said]


NONE: dict[str, list[dict[str, Any]]] = {"1": [], "32": [], "56": [], "81": []}


def test_a_record_has_its_type_its_address_and_what_it_works_with(script: Any, pocket: dict[str, Any]) -> None:
    said = {
        **NONE,
        "56": lines(
            ("2 chests", {"notItems": [451], "notTrinkets": [61]}),
            ("4 chests", {"items": [451], "notTrinkets": [61]}),
            ("2 red chests", {"notItems": [451], "trinkets": [61]}),
            ("4 red chests", {"items": [451], "trinkets": [61]}),
            ("Recharge 12", {"items": [286]}),
        ),
    }
    cards = script.build_pocket(pocket["cards"], said, "card")
    assert cards[2] == {
        "id": 56,
        "name": "0 - The Fool?",
        "slug": "the-fool-reversed",
        "type": "tarot_reverse",
        "quote": "Let go and move on",
        "unlock": 82,
        "items": [451, 286],
        "trinkets": [61],
    }
    assert [(c["slug"], c["type"]) for c in cards] == [
        ("the-fool", "tarot"),
        ("hagalaz", "rune"),
        ("the-fool-reversed", "tarot_reverse"),
        ("soul-of-isaac", "soul"),
    ]
    assert "items" not in cards[0] and "unlock" not in cards[0]
    pills = script.build_pocket(pocket["pills"], {"0": [], "8": [], "28": []}, "pill")
    assert pills[1] == {"id": 8, "name": "I Found Pills", "slug": "i-found-pills", "quote": "...and ate them"}


def test_a_clash_an_empty_address_and_a_missing_entry_stop_the_build(script: Any) -> None:
    def build(*names: str) -> Any:
        records = {str(n): {"name": name} for n, name in enumerate(names)}
        return script.build_pocket(records, {n: [] for n in records}, "pill")

    with pytest.raises(SystemExit, match="slug 'percs' used by 0 and 1"):
        build("Percs!", "Percs?")
    with pytest.raises(SystemExit, match="no slug for 0"):
        build("...")
    with pytest.raises(SystemExit, match=r"pills: only one of the two files has \['1'\]"):
        script.build_pocket({"0": {"name": "A"}}, {"0": [], "1": []}, "pill")


def details(script: Any, cards: dict[str, Any], pills: dict[str, Any]) -> dict[str, Any]:
    source = {"source": "mirror 1.9.7.15.J374/info_display.xml", "items": {}, "trinkets": {}}
    built: dict[str, Any] = script.build_details(
        {**source, "cards": cards, "pills": pills}, ITEMS, TRINKETS, CHARACTERS, WORDS
    )
    return built


def test_a_pill_says_what_a_horse_pill_does_apart(script: Any) -> None:
    entry = lines(
        ("-1 range", {"tag": 2}),
        ("-2 range", {"tag": 1}),
        ("Recharge 4", {"items": [348]}),
        ("+0.6 damage", {"items": [654], "tag": 2}),
        ("+1.2 damage", {"items": [654], "tag": 1}),
    )
    assert details(script, {}, {"11": entry})["pills"]["11"] == {
        "lines": ["-1 range"],
        "notes": [
            {"label": "Horse pill", "lines": ["-2 range"]},
            {"label": "With Placebo", "lines": ["Recharge 4"]},
            {"label": "With False PHD", "lines": ["+0.6 damage"]},
            {"label": "Horse pill and with False PHD", "lines": ["+1.2 damage"]},
        ],
    }


def test_an_item_that_only_takes_a_line_away_says_what_is_left(script: Any) -> None:
    """Experimental Pill: with PHD the game shows the good line alone. No line says "with PHD"; the bad one
    says "not with it"."""
    entry = lines(
        ("Random stat up", {"notItems": [654]}),
        ("Random stat down", {"notItems": [75]}),
        ("Random stat up", {"items": [654, 75]}),
        ("Random stat down", {"items": [654, 75]}),
    )
    assert details(script, {}, {"49": entry})["pills"]["49"] == {
        "lines": ["Random stat up", "Random stat down"],
        "notes": [
            {"label": "With False PHD", "lines": ["Random stat down"]},
            {"label": "With PHD", "lines": ["Random stat up"]},
        ],
    }
    # "Not with Tarot Cloth" beside a "with Tarot Cloth" line is only the ordinary case: nothing is added.
    twin = lines(("2 hearts", {"notItems": [451]}), ("3 hearts", {"items": [451]}))
    assert details(script, {"6": twin}, {})["cards"]["6"] == {
        "lines": ["2 hearts"],
        "notes": [{"label": "With Tarot Cloth", "lines": ["3 hearts"]}],
    }


def test_only_temperance_s_tagged_lines_are_greed_mode_s(script: Any) -> None:
    """The file marks two lines of card 15 as it marks a horse pill's. The wiki's page of the card names the
    case (read 2026-12-26); any other card with that mark must be read before it is shown."""
    entry = lines(
        ("Spawns a blood donation machine", {"notItems": [451]}),
        ("Spawns 2 blood donation machines", {"items": [451]}),
        ("Spawns a devil beggar", {"notItems": [451], "tag": 1}),
        ("Spawns 2 devil beggars", {"items": [451], "tag": 1}),
    )
    assert details(script, {"15": entry}, {})["cards"]["15"] == {
        "lines": ["Spawns a blood donation machine"],
        "notes": [
            {"label": "With Tarot Cloth", "lines": ["Spawns 2 blood donation machines"]},
            {"label": "In Greed Mode", "lines": ["Spawns a devil beggar"]},
            {"label": "In Greed Mode and with Tarot Cloth", "lines": ["Spawns 2 devil beggars"]},
        ],
    }
    with pytest.raises(SystemExit, match="card 16 has a line with tag 1"):
        details(script, {"16": entry}, {})


def test_the_fixture_of_the_details_tests_gives_its_card_and_pill_too(script: Any, tmp_path: Path) -> None:
    found = script.extract_descriptions(write(tmp_path / "info_display.xml", INFO))
    built = details(script, found["cards"], found["pills"])
    assert built["cards"] == {"64": {"lines": ["Spawns 2-4 locked chests"]}}
    assert built["pills"]["1"]["notes"] == [
        {"label": "Horse pill", "lines": ["Deals 2 hearts of damage"]},
        {"label": "With Safety Scissors", "lines": ["Bombs defuse"]},
    ]


# ---------------------------------------------------------------- the shipped data


def shipped(name: str) -> Any:
    return json.loads((REPO / "data" / name).read_text(encoding="utf-8"))


def test_the_shipped_cards_and_pills_are_the_game_s() -> None:
    cards, pills = shipped("cards.json"), shipped("pills.json")
    assert [c["id"] for c in cards] == list(range(1, 98)) and [p["id"] for p in pills] == list(range(50))
    counts = {kind: sum(1 for c in cards if c["type"] == kind) for kind in {c["type"] for c in cards}}
    assert counts == {
        "tarot": 22,
        "tarot_reverse": 22,
        "suit": 10,
        "special": 12,
        "object": 3,
        "rune": 11,
        "soul": 17,
    }
    assert all(c["quote"] for c in cards) and [p["name"] for p in pills if "quote" in p] == ["I Found Pills"]
    by_slug = {r["slug"]: r["name"] for r in [*cards, *pills]}
    assert len(by_slug) == 147  # no card shares an address with a pill either
    for slug, name in {
        "the-fool": "0 - The Fool",
        "the-fool-reversed": "0 - The Fool?",
        "wheel-of-fortune-reversed": "X - Wheel of Fortune?",
        "2-of-hearts": "2 of Hearts",
        "question-mark-card": "? Card",
        "soul-of-blue-baby": "Soul of ???",
        "infested": "Infested!",
        "infested-question": "Infested?",
        "question-marks": "???",
        "48-hour-energy": "48 Hour Energy!",
    }.items():
        assert by_slug[slug] == name


def test_the_shipped_lines_cover_every_card_and_pill() -> None:
    said, cards, pills = shipped("details.json"), shipped("cards.json"), shipped("pills.json")
    assert [int(n) for n in said["cards"]] == [c["id"] for c in cards]
    assert [int(n) for n in said["pills"]] == [p["id"] for p in pills]
    assert all(entry["lines"] for entry in [*said["cards"].values(), *said["pills"].values()])
    assert said["cards"]["1"] == {
        "lines": ["Teleport to the starting room of the current floor"],
        "notes": [{"label": "With Blank Card", "lines": ["Recharge 2"]}],
    }
    # The items their pages link, and that link them back.
    named = {n for r in [*cards, *pills] for n in r.get("items", [])}
    names = {i["id"]: i["name"] for i in shipped("items.json")}
    assert sorted(names[n] for n in named) == [
        "Blank Card",
        "Clear Rune",
        "False PHD",
        "Midas Touch",
        "PhD",
        "Placebo",
        "Tarot Cloth",
    ]


# ---------------------------------------------------------------- validate


def _drop_a_line(copy: Path) -> None:
    path = copy / "sources" / "game-descriptions.json"
    said = json.loads(path.read_text(encoding="utf-8"))
    del said["pills"]["49"]
    path.write_text(json.dumps(said), encoding="utf-8")


def _edit(name: str, change: Callable[[list[dict[str, Any]]], None]) -> Callable[[Path], None]:
    def apply(copy: Path) -> None:
        records = json.loads((copy / name).read_text(encoding="utf-8"))
        change(records)
        (copy / name).write_text(json.dumps(records), encoding="utf-8")

    return apply


def _undraw(name: str) -> Callable[[Path], None]:
    return lambda copy: (copy / "sprites" / "own" / f"{name}.png").unlink()


@pytest.mark.parametrize(
    ("fault", "problem"),
    [
        (_drop_a_line, "pills: only one of the two files has ['49']"),
        (_edit("cards.json", lambda c: c[1].update(slug="the-fool")), "card: duplicate slug: the-fool"),
        (_edit("pills.json", lambda p: p[28].update(unlock=9999)), "pill 'Percs!': unlock 9999 is not an achievement"),
        (
            _edit("cards.json", lambda c: c[0].update(quote="Typed in by hand")),
            "cards.json is not what build makes of its sources: run build",
        ),
        (_undraw("cards/the-fool"), "no sprite for 'cards/the-fool': draw_own_art.py draws them"),
        (_undraw("pills/percs"), "no sprite for 'pills/percs': draw_own_art.py draws them"),
        # The pictures beside the game's conditions (dev plans/contracts/layout-polish.md).
        (_undraw("pictures/locust"), "no sprite for 'pictures/locust': draw_own_art.py draws them"),
        (_undraw("pictures/wisp"), "no sprite for 'pictures/wisp': draw_own_art.py draws them"),
        (_undraw("pictures/coin"), "no sprite for 'pictures/coin': draw_own_art.py draws them"),
        (lambda copy: (copy / "pills.json").unlink(), "pills.json is missing: run build"),
    ],
)
def test_validate_catches_each_fault(script: Any, tmp_path: Path, fault: Callable[[Path], None], problem: str) -> None:
    copy = tmp_path / "data"
    shutil.copytree(REPO / "data", copy)
    fault(copy)
    assert problem in script.validate(copy)
