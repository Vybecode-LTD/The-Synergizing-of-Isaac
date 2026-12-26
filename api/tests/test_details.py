"""The game's own descriptions, and how to earn every unlock (dev plans/contracts/game-descriptions.md)."""

from __future__ import annotations

import json
import re
import shutil
from collections.abc import Callable
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.gamedata import GameData
from app.settings import Settings

from .test_achievements import ACHIEVEMENTS, PLUS, write
from .test_browse_pages import main
from .test_core import REPO, load_gamedata_script

# info_display.xml as Repentance+ ships it: four root elements, colour markup, conditions as attributes.
INFO = """<collectibles>
\t<collectible id="2">
\t\t<info notcollectible="2" text="Fires 3 tears in a cone shape"/>
\t\t<info collectible="2" text="Fires 1 additional tear"/>
\t\t<info collectible="706" text="&lt;color=0xFFc30404&gt;x3 locusts 1.5x Isaac's damage"/>
\t</collectible>
\t<collectible id="34">
\t\t<info text="Grants 1 black heart"/>
\t\t<info notplayer="14, 33" text="Deals   self damage to   spawn coins"/>
\t\t<info player="3, 12" text="Stronger as Judas"/>
\t\t<info collectible="2, 34" text="Needs both"/>
\t\t<info collectible="706" text="&lt;color=0xFFc30404&gt;x1 locust"/>
\t\t<info collectible="584" text="&lt;color=0xFF4bb3e4&gt;x1 outer wisp"/>
\t\t<info collectible="584" player="26" text="&lt;color=0xFF4bb3e4&gt;A wisp per clot"/>
\t</collectible>
\t<collectible id="419">
\t\t<info text="&lt;rooms=86&gt;&gt;&lt;rooms=9&gt;"/>
\t</collectible>
\t<collectible id="619">
\t\t<info player="0" text="Items cycle between 2"/>
\t\t<info player="3, 12" text="Grants the Book of Belial"/>
\t\t<info player="3, 12" text="And a damage boost"/>
\t\t<info collectible="706" text="&lt;color=0xFFc30404&gt;x1 locust"/>
\t</collectible>
\t<collectible id="706">
\t\t<info text="Abyss consumes pedestal items"/>
\t\t<info collectible="706" text="&lt;color=0xFFc30404&gt;x16 special locusts"/>
\t</collectible>
\t<collectible id="999">
\t\t<info text="An item the roster does not have"/>
\t</collectible>
</collectibles>
<trinkets>
\t<trinket id="23">
\t\t<info text="A sacrificial offering"/>
\t\t<info notcollectible="439" tag="2" text="33% chance"/>
\t\t<info notcollectible="439" tag="1" text="66% chance"/>
\t\t<info collectible="439" tag="2" text="66% chance"/>
\t\t<info collectible="439" tag="1" text="100% chance"/>
\t</trinket>
\t<trinket id="6">
\t\t<info notcollectible="439" tag="2" text="Pulls coins"/>
\t\t<info notcollectible="439" tag="1" text="Pulls coins"/>
\t\t<info collectible="439" tag="2" text="Pulls everything"/>
\t</trinket>
\t<trinket id="10">
\t\t<info notcollectible="439" tag="2" text="Tears wiggle"/>
\t\t<info notcollectible="439" tag="1" text="Tears wiggle more"/>
\t\t<info collectible="439" tag="2" text="Tears wiggle more"/>
\t\t<info collectible="439" tag="1" text="Tears wiggle more"/>
\t</trinket>
\t<trinket id="48">
\t\t<info notcollectible="439, 262" tag="2" text="80 damage"/>
\t\t<info notcollectible="439, 262" tag="1" text="120 damage"/>
\t\t<info collectible="439" notcollectible="262" tag="2" text="120 damage"/>
\t\t<info collectible="262" notcollectible="439" tag="2" text="120 damage"/>
\t\t<info collectible="439" notcollectible="262" tag="1" text="160 damage"/>
\t\t<info collectible="262" notcollectible="439" tag="1" text="160 damage"/>
\t\t<info collectible="439, 262" tag="2" text="160 damage"/>
\t\t<info collectible="439, 262" tag="1" text="200 damage"/>
\t</trinket>
</trinkets>
<pills>
\t<pill id="1">
\t\t<info tag="1" text="Deals 2 hearts of damage"/>
\t\t<info trinket="63" text="Bombs defuse"/>
\t</pill>
</pills>
<cards>
\t<card id="64">
\t\t<info notcollectible="451" nottrinket="61" text="Spawns 2-4 locked chests"/>
\t</card>
</cards>
"""

ITEMS = [
    {"id": 2, "name": "The Inner Eye"},
    {"id": 34, "name": "The Book of Belial"},
    {"id": 262, "name": "Missing Page 2"},
    {"id": 419, "name": "Teleport 2.0"},
    {"id": 439, "name": "Mom's Box"},
    {"id": 584, "name": "Book of Virtues"},
    {"id": 619, "name": "Birthright"},
    {"id": 706, "name": "Abyss"},
]
TRINKETS = [
    {"id": 6, "name": "Broken Magnet"},
    {"id": 10, "name": "Wiggle Worm"},
    {"id": 23, "name": "Missing Poster"},
    {"id": 48, "name": "A Missing Page"},
    {"id": 63, "name": "Safety Scissors"},
]
CHARACTERS = [
    {"gameId": 0, "slug": "isaac", "name": "Isaac"},
    {"gameId": 3, "slug": "judas", "name": "Judas"},
    {"gameId": 14, "slug": "keeper", "name": "Keeper"},
    {"gameId": 26, "slug": "tainted-eve", "name": "Tainted Eve"},
    {"gameId": 33, "slug": "tainted-keeper", "name": "Tainted Keeper"},
]
WORDS: dict[str, str] = json.loads((REPO / "data" / "content" / "pages.json").read_text(encoding="utf-8"))["details"]


@pytest.fixture(scope="module")
def script() -> Any:
    return load_gamedata_script()


@pytest.fixture
def found(script: Any, tmp_path: Path) -> dict[str, Any]:
    descriptions: dict[str, Any] = script.extract_descriptions(write(tmp_path / "info_display.xml", INFO))
    return descriptions


def built(script: Any, descriptions: dict[str, Any], **roster: Any) -> dict[str, Any]:
    source = {"source": "mirror 1.9.7.15.J374 resources/info_display.xml", **descriptions}
    details: dict[str, Any] = script.build_details(
        source,
        roster.get("items", ITEMS),
        roster.get("trinkets", TRINKETS),
        roster.get("characters", CHARACTERS),
        roster.get("words", WORDS),
    )
    return details


# ---------------------------------------------------------------- reading the file


def test_every_section_is_read_with_its_conditions_and_without_markup(found: dict[str, Any]) -> None:
    assert list(found) == ["items", "trinkets", "pills", "cards"]
    assert found["items"]["2"] == [
        {"text": "Fires 3 tears in a cone shape", "notItems": [2]},
        {"text": "Fires 1 additional tear", "items": [2]},
        {"text": "x3 locusts 1.5x Isaac's damage", "items": [706]},
    ]
    # Runs of spaces close up; lists of ids are numbers; a golden trinket's line carries its tag.
    assert found["items"]["34"][1] == {"text": "Deals self damage to spawn coins", "notPlayers": [14, 33]}
    assert found["items"]["34"][6] == {"text": "A wisp per clot", "items": [584], "players": [26]}
    assert found["trinkets"]["23"][2] == {"text": "66% chance", "notItems": [439], "tag": 1}
    assert found["pills"]["1"] == [
        {"text": "Deals 2 hearts of damage", "tag": 1},
        {"text": "Bombs defuse", "trinkets": [63]},
    ]
    assert found["cards"]["64"] == [{"text": "Spawns 2-4 locked chests", "notItems": [451], "notTrinkets": [61]}]
    assert list(found["items"]) == sorted(found["items"], key=int)


def test_a_line_that_is_markup_alone_is_dropped(found: dict[str, Any]) -> None:
    # Teleport 2.0's line is a row of room icons: nothing a page can print.
    assert found["items"]["419"] == []


@pytest.mark.parametrize(
    ("xml", "message"),
    [
        (
            '<collectibles><collectible id="5"><info text="x" room="3"/></collectible></collectibles>',
            r"5: unknown \['room'\]",
        ),
        ('<bosses><boss id="1"><info text="x"/></boss></bosses>', "no words for: bosses"),
    ],
)
def test_something_the_import_has_no_words_for_stops_it(script: Any, tmp_path: Path, xml: str, message: str) -> None:
    with pytest.raises(SystemExit, match=message):
        script.extract_descriptions(write(tmp_path / "info_display.xml", xml))


def test_the_import_writes_the_source_file_and_says_where_it_came_from(
    script: Any, tmp_path: Path, monkeypatch: Any, capsys: Any
) -> None:
    sources = tmp_path / "sources"
    sources.mkdir()
    monkeypatch.setattr(script, "SOURCES", sources)
    script.import_descriptions(write(tmp_path / "info_display.xml", INFO), "mirror 1.9.7.15")
    written = json.loads((sources / "game-descriptions.json").read_text(encoding="utf-8"))
    assert written["source"] == "mirror 1.9.7.15/info_display.xml"
    assert set(written) == {"source", "items", "trinkets", "pills", "cards"}
    assert "6 items, 4 trinkets, 1 pills, 1 cards" in capsys.readouterr().out


def test_both_games_import_reads_the_descriptions_when_repentance_plus_has_them(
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
    write(sources / "game-facts.json", "{}")
    monkeypatch.setattr(script, "SOURCES", sources)

    script.import_game_files(rep, "mirror rep", plus, "mirror plus")
    assert not (sources / "game-descriptions.json").exists()
    assert "no info_display.xml" in capsys.readouterr().out

    write(plus / "info_display.xml", INFO)
    script.import_game_files(rep, "mirror rep", plus, "mirror plus")
    written = json.loads((sources / "game-descriptions.json").read_text(encoding="utf-8"))
    assert written["source"] == "mirror plus/info_display.xml"


# ---------------------------------------------------------------- what build makes of it


def test_an_item_gets_its_lines_its_notes_its_locust_and_its_wisp(script: Any, found: dict[str, Any]) -> None:
    details = built(script, found)
    assert details["version"] == "1.9.7.15"
    # "Not holding it" is the ordinary case: a line, not a note. Holding it is "another copy".
    assert details["items"]["2"] == {
        "lines": ["Fires 3 tears in a cone shape"],
        "notes": [{"label": "With another copy", "lines": ["Fires 1 additional tear"]}],
        "abyss": ["x3 locusts 1.5x Isaac's damage"],
    }
    belial = details["items"]["34"]
    # "Not as Keeper" is the ordinary case too; Dark Judas is Judas; two items in one condition are both needed.
    assert belial["lines"] == ["Grants 1 black heart", "Deals self damage to spawn coins"]
    assert belial["notes"] == [
        {"label": "As Judas", "lines": ["Stronger as Judas"]},
        {"label": "With The Inner Eye and The Book of Belial", "lines": ["Needs both"]},
    ]
    assert belial["abyss"] == ["x1 locust"]
    assert belial["wisp"] == ["x1 outer wisp", "As Tainted Eve: A wisp per clot"]


def test_abyss_s_own_locust_line_is_its_locust_and_an_empty_entry_is_left_out(
    script: Any, found: dict[str, Any]
) -> None:
    details = built(script, found)
    assert details["items"]["706"] == {"lines": ["Abyss consumes pedestal items"], "abyss": ["x16 special locusts"]}
    assert "419" not in details["items"]  # nothing left to say
    assert "999" not in details["items"]  # not in the roster


def test_a_trinket_s_golden_and_mom_s_box_lines_share_a_label_when_they_say_the_same(
    script: Any, found: dict[str, Any]
) -> None:
    details = built(script, found)
    assert details["trinkets"]["23"] == {
        "lines": ["A sacrificial offering", "33% chance"],
        "notes": [
            {"label": "Golden or with Mom's Box", "lines": ["66% chance"]},
            {"label": "Golden and with Mom's Box", "lines": ["100% chance"]},
        ],
    }
    # A golden line that repeats the ordinary one changes nothing, so it is not a note.
    assert details["trinkets"]["6"] == {
        "lines": ["Pulls coins"],
        "notes": [{"label": "With Mom's Box", "lines": ["Pulls everything"]}],
    }


def test_conditions_that_say_the_same_lines_share_a_label_a_reader_can_tell_apart(
    script: Any, found: dict[str, Any]
) -> None:
    details = built(script, found)
    # Golden, Mom's Box, and the two together all say the one thing.
    assert details["trinkets"]["10"] == {
        "lines": ["Tears wiggle"],
        "notes": [{"label": "Golden or with Mom's Box, or both", "lines": ["Tears wiggle more"]}],
    }
    # A Missing Page's steps, as the game's file has them: each thing held adds one. A condition that is
    # itself "this and that" is set apart with "; or", so no comma can be read two ways.
    assert details["trinkets"]["48"] == {
        "lines": ["80 damage"],
        "notes": [
            {"label": "Golden or with Mom's Box or with Missing Page 2", "lines": ["120 damage"]},
            {
                "label": (
                    "Golden and with Mom's Box; or golden and with Missing Page 2; or with Mom's Box and Missing Page 2"
                ),
                "lines": ["160 damage"],
            },
            {"label": "Golden and with Mom's Box and Missing Page 2", "lines": ["200 damage"]},
        ],
    }
    # The real file's labels are all one of these shapes: no slash or comma list is left to puzzle over.
    real = json.loads((REPO / "data" / "details.json").read_text(encoding="utf-8"))
    labels = {
        note["label"] for kind in ("items", "trinkets") for e in real[kind].values() for note in e.get("notes", [])
    }
    assert "Golden or with Mom's Box, or both" in labels and len(labels) > 40
    assert not [label for label in labels if " / " in label or label != label.strip() or not label[0].isupper()]


def test_birthright_is_listed_for_each_character_it_names(script: Any, found: dict[str, Any]) -> None:
    details = built(script, found)
    assert details["birthright"] == {
        "isaac": ["Items cycle between 2"],
        "judas": ["Grants the Book of Belial", "And a damage boost"],
    }
    assert [note["label"] for note in details["items"]["619"]["notes"]] == ["As Isaac", "As Judas"]


def test_a_condition_build_cannot_say_stops_it(script: Any, found: dict[str, Any]) -> None:
    golden_item = {**found, "items": {"2": [{"text": "x", "tag": 1}]}}
    with pytest.raises(SystemExit, match="item 2 has a line with tag 1"):
        built(script, golden_item)
    with pytest.raises(SystemExit, match=r"item 34 names item \[2\]"):
        built(script, found, items=[i for i in ITEMS if i["id"] != 2])
    with pytest.raises(SystemExit, match=r"trinket 6 names item \[439\]"):
        built(script, found, items=[i for i in ITEMS if i["id"] != 439])
    with pytest.raises(SystemExit, match="names player 26"):
        built(script, found, characters=[c for c in CHARACTERS if c["gameId"] != 26])
    unknown_trinket = {**found, "items": {"2": [{"text": "x", "trinkets": [77]}]}}
    with pytest.raises(SystemExit, match=r"item 2 names trinket \[77\]"):
        built(script, unknown_trinket)
    with pytest.raises(SystemExit, match="no Repentance\\+ version"):
        script.build_details({"source": "somewhere", **found}, ITEMS, TRINKETS, CHARACTERS, WORDS)


def test_a_line_that_needs_a_trinket_says_so(script: Any, found: dict[str, Any]) -> None:
    with_trinket = {**found, "items": {"2": [{"text": "Stronger", "trinkets": [23, 6]}]}}
    assert built(script, with_trinket)["items"]["2"] == {
        "notes": [{"label": "With Missing Poster and Broken Magnet", "lines": ["Stronger"]}]
    }


# ---------------------------------------------------------------- how to earn an achievement


FACTS = {
    "achievements": {
        "achievements": {
            "1": {"name": "Magdalene", "how": "have 7 or more max red hearts at one time"},
            "58": {"name": "Dad's Key", "how": "pick up a golden key"},  # the wiki contradicts it
            "404": {"name": "Bethany"},
        }
    },
    "plus": {"achievements": {"638": {"name": "Play Online"}}},
}


def test_a_condition_comes_from_the_game_s_files_or_else_from_the_conditions_file(script: Any) -> None:
    conditions = {
        "58": " Pick up both Key Pieces ",
        "404": "Beat Mom's Heart with Lazarus",
        "638": "Play an online game",
    }
    achievements = {a["id"]: a for a in script.build_achievements(FACTS, [], [], [], conditions)}
    assert achievements[1]["how"] == "Have 7 or more max red hearts at one time"
    assert achievements[58]["how"] == "Pick up both Key Pieces"
    assert achievements[404]["how"] == "Beat Mom's Heart with Lazarus"
    assert achievements[638] == {"id": 638, "name": "Play Online", "plus": True, "how": "Play an online game"}
    # Without the file, only the game's own stand: the checklist's old state.
    assert [a["id"] for a in script.build_achievements(FACTS, [], [], []) if "how" in a] == [1]


@pytest.mark.parametrize(
    ("conditions", "message"),
    [
        ({"1": "Something else"}, "achievement 1 already has the game's own condition"),
        ({"999": "Beat it"}, "'999' is not an achievement"),
        ({"first": "Beat it"}, "'first' is not an achievement"),
        ({"404": "   "}, "achievement 404 has no words"),
    ],
)
def test_a_condition_with_two_sources_or_none_stops_the_build(
    script: Any, conditions: dict[str, str], message: str
) -> None:
    with pytest.raises(SystemExit, match=message):
        script.build_achievements(FACTS, [], [], [], conditions)


def test_every_achievement_says_how_and_the_conditions_file_fills_exactly_the_gaps(script: Any, data: GameData) -> None:
    assert len(data.achievements) == 641
    assert [a["id"] for a in data.achievements if not a.get("how")] == []
    conditions = json.loads((REPO / "data" / "unlock-conditions.json").read_text(encoding="utf-8"))["conditions"]
    facts = json.loads((REPO / "data" / "sources" / "game-facts.json").read_text(encoding="utf-8"))
    own = {
        int(key)
        for key, found in facts["achievements"]["achievements"].items()
        if "how" in found and int(key) not in script.HOW_UNCONFIRMED
    }
    assert len(own) == 245 and len(conditions) == 396
    assert own | {int(key) for key in conditions} == {a["id"] for a in data.achievements}
    assert not own & {int(key) for key in conditions}
    # A sample of each kind of row, word for word.
    by_id = data.achievement_by_id
    assert by_id[75]["how"] == "Beat Chest with Cain"  # the game's own
    assert by_id[82]["how"] == "Die in a Sacrifice Room while holding the Missing Poster"
    assert by_id[449]["how"] == "Beat The Beast with Blue Baby"  # the site's name for the character ???
    assert by_id[528]["how"] == "Beat Ultra Greedier with Tainted Blue Baby"
    assert by_id[548]["how"] == "Beat Isaac, ???, Satan and The Lamb with Tainted Isaac"  # the boss keeps its name
    assert by_id[232]["how"] == "Beat Challenge #29 (Onan's Streak)"


# ---------------------------------------------------------------- validate


def test_validate_catches_a_stale_details_file_a_missing_one_and_an_achievement_without_how(
    script: Any, tmp_path: Path
) -> None:
    copy = tmp_path / "data"
    shutil.copytree(REPO / "data", copy)
    assert script.validate(copy) == []

    details = json.loads((copy / "details.json").read_text(encoding="utf-8"))
    details["items"]["118"]["lines"].append("A line someone typed in by hand")
    (copy / "details.json").write_text(json.dumps(details), encoding="utf-8")
    achievements = json.loads((copy / "achievements.json").read_text(encoding="utf-8"))
    del achievements[81]["how"]
    (copy / "achievements.json").write_text(json.dumps(achievements), encoding="utf-8")
    problems = script.validate(copy)
    assert "details.json is not what build makes of sources/game-descriptions.json: run build" in problems
    assert "achievement 82 'The Lost': no way to earn it is written down" in problems

    # A reworded label in pages.json makes the built file stale too: build bakes the labels in.
    shutil.copy(REPO / "data" / "details.json", copy / "details.json")
    pages = json.loads((copy / "content" / "pages.json").read_text(encoding="utf-8"))
    pages["details"]["golden"] = "gold"
    (copy / "content" / "pages.json").write_text(json.dumps(pages), encoding="utf-8")
    assert "details.json is not what build makes of sources/game-descriptions.json: run build" in script.validate(copy)
    del pages["details"]
    (copy / "content" / "pages.json").write_text(json.dumps(pages), encoding="utf-8")
    assert "content/pages.json has no `details` words" in script.validate(copy)

    (copy / "details.json").unlink()
    assert any("details.json or sources/game-descriptions.json is missing" in p for p in script.validate(copy))


# ---------------------------------------------------------------- the pages


def test_the_real_data_describes_the_pickups_people_look_up(data: GameData) -> None:
    assert data.details["version"] == "1.9.7.15"
    assert len(data.details["items"]) == 719 and len(data.details["birthright"]) == 34
    assert data.detail_texts("item", 2) == [
        "Fires 3 tears in a cone shape",
        "With another copy: Fires 1 additional tear",
        "Abyss locust: x3 locusts 1.5x Isaac's damage",
    ]
    assert data.detail_texts("item", 105)[-1].startswith("Book of Virtues wisp: ")
    assert data.detail_texts("trinket", 23)[-1] == (
        "Golden and with Mom's Box: 100% chance to reveal the location of the super secret room"
    )
    assert data.detail("trinket", 27) is None and data.detail_texts("trinket", 27) == []
    assert data.birthright_lines("azazel") == ["Massively increases the width of Azazel's Brimstone beam"]
    assert data.birthright_lines("nobody") == []
    # No markup survives in any line.
    texts = [t for kind in ("items", "trinkets") for entry in data.details[kind].values() for t in _all_lines(entry)]
    assert len(texts) > 2500 and not [t for t in texts if "<" in t or ">" in t]


def _all_lines(entry: dict[str, Any]) -> list[str]:
    notes = [line for note in entry.get("notes", []) for line in note["lines"]]
    return [*entry.get("lines", []), *notes, *entry.get("abyss", []), *entry.get("wisp", [])]


def test_an_item_page_says_what_the_game_says(client: TestClient) -> None:
    body = main(client.get("/items/the-inner-eye").text)
    assert "<h2>What the game says</h2><ul><li>Fires 3 tears in a cone shape</li></ul>" in body
    assert "<dt>With another copy</dt><dd><ul><li>Fires 1 additional tear</li></ul></dd>" in body
    # The label opens the list of every item's locust (dev plans/contracts/game-lines-and-lookups.md).
    assert (
        '<dt><a href="/abyss-locusts">Abyss locust</a></dt>'
        "<dd><ul><li>x3 locusts 1.5x Isaac&#x27;s damage</li></ul></dd>"
    ) in body
    assert "as of Repentance+ 1.9.7.15. A number can differ in Repentance.</p>" in body
    # It sits above the synergies, as in the app.
    assert body.index("What the game says") < body.index("with The Inner Eye")
    d6 = main(client.get("/items/the-d6").text)
    assert '<dt><a href="/book-of-virtues-wisps">Book of Virtues wisp</a></dt>' in d6


def test_abyss_s_own_page_links_both_lists_and_never_itself(client: TestClient) -> None:
    abyss = main(client.get("/items/abyss").text)
    assert '<dt><a href="/abyss-locusts">Abyss locust</a></dt>' in abyss
    assert '<dt><a href="/book-of-virtues-wisps">Book of Virtues wisp</a></dt>' in abyss
    assert 'href="/items/abyss"' not in abyss


def test_a_trinket_page_says_what_changes_when_golden(client: TestClient) -> None:
    body = main(client.get("/trinkets/missing-poster").text)
    assert "<h2>What the game says</h2><ul><li>A sacrificial offering</li>" in body
    assert "<dt>Golden or with Mom&#x27;s Box</dt>" in body and "<dt>Golden and with Mom&#x27;s Box</dt>" in body
    assert "Abyss locust" not in body


def test_a_pickup_the_game_gives_no_line_has_no_such_section(client: TestClient, data: GameData) -> None:
    silent = data.trinket_by_id[27]
    assert "What the game says" not in main(client.get(f"/trinkets/{silent['slug']}").text)


def test_a_character_page_says_what_birthright_does_for_them(client: TestClient) -> None:
    body = main(client.get("/characters/azazel").text)
    assert (
        '<h2><a href="/birthright">Birthright</a></h2>'
        "<ul><li>Massively increases the width of Azazel&#x27;s Brimstone beam</li></ul>"
    ) in body


def test_every_row_of_the_checklist_and_every_unlock_line_says_how(client: TestClient, data: GameData) -> None:
    body = main(client.get("/unlocks").text)
    assert data.content["pages"]["copy"]["unlockHowUnknown"] not in body and "say how to earn it" not in body
    assert "Beat The Beast with Tainted Jacob." in body
    # Bethany's page said "Achievement 404 (the game's files don't say how to earn it)" before.
    bethany = main(client.get("/characters/bethany").text)
    how = "Beat Mom&#x27;s Heart or It Lives! on Hard mode with Lazarus without dying once"
    assert f"<p>Unlock: {how} (achievement 404).</p>" in bethany


def test_an_achievement_with_no_condition_still_reads_honestly(
    make_client: Callable[..., TestClient], settings: Settings, tmp_path: Path
) -> None:
    """`validate` refuses such data. If it shipped anyway, the pages would say so and not guess."""
    copy = tmp_path / "data"
    shutil.copytree(settings.data_path, copy, ignore=shutil.ignore_patterns("sprites", "sources", "tests"))
    path = copy / "achievements.json"
    achievements = json.loads(path.read_text(encoding="utf-8"))
    for achievement in achievements:
        if achievement["id"] in (95, 282, 404):
            del achievement["how"]
    path.write_text(json.dumps(achievements), encoding="utf-8")
    site = make_client(data_path=copy)
    q = "\N{RIGHT SINGLE QUOTATION MARK}"
    unknown = f"he game{q}s files don{q}t say how to earn it"
    assert f'<li id="achievement-95">95. Rune of Berkano. T{unknown}.</li>' in site.get("/unlocks").text
    assert f"<p>Unlock: Achievement 282 (t{unknown}).</p>" in site.get("/items/d-infinity").text
    assert f"<p>Unlock: Achievement 404 (t{unknown}).</p>" in site.get("/characters/bethany").text


# ---------------------------------------------------------------- the page's own lines, sent with it


BLOCK = re.compile(r'<script type="application/json" id="page-details" data-path="([^"]*)">(.*?)</script>', re.S)


def own_lines(html: str) -> dict[str, Any] | None:
    found = BLOCK.search(html)
    # No block under any other spelling either: a tag this pattern missed would pass for "no block".
    assert (found is None) == ('id="page-details"' not in html)
    if found is None:
        return None
    block: dict[str, Any] = json.loads(found.group(2))
    return block


def sent_for(html: str) -> str | None:
    """The page the block says it was sent for: the app reads it on that page only."""
    found = BLOCK.search(html)
    return found.group(1) if found else None


def test_a_page_carries_its_own_lines_and_no_other_page_s(client: TestClient, data: GameData) -> None:
    """The app's first paint reads this block, so nothing moves when the whole file arrives."""
    html = client.get("/items/the-inner-eye").text
    assert sent_for(html) == "/items/the-inner-eye"
    assert own_lines(html) == {
        "source": data.details["source"],
        "version": data.details["version"],
        "items": {"2": data.details["items"]["2"]},
        "trinkets": {},
        "birthright": {},
    }
    # It is in the head, beside the Community list, and outside the copy React replaces.
    head = html.split("<!--head-start-->", 1)[1].split("<!--head-end-->", 1)[0]
    assert 'id="page-details"' in head and 'id="community-synergies"' in head

    poster = own_lines(client.get("/trinkets/missing-poster").text)
    assert poster is not None and poster["trinkets"] == {"23": data.details["trinkets"]["23"]}
    assert poster["items"] == {} and poster["birthright"] == {}

    azazel = own_lines(client.get("/characters/azazel").text)
    assert azazel is not None and azazel["birthright"] == {"azazel": data.details["birthright"]["azazel"]}
    assert azazel["items"] == {} and azazel["trinkets"] == {}


def test_a_page_with_no_lines_of_its_own_carries_no_block(client: TestClient, data: GameData) -> None:
    silent = data.trinket_by_id[27]
    for path in ("/", "/items", "/unlocks", "/pools/devil-room", f"/trinkets/{silent['slug']}", "/items/no-such-item"):
        assert own_lines(client.get(path).text) is None, path


def test_the_block_cannot_close_its_own_element(data: GameData) -> None:
    from dataclasses import replace

    from app.pages import describe
    from app.server_copy import details_tag

    hostile = {**data.details["items"]["2"], "lines": ["</script><script>alert(1)</script>", "<!-- -->"]}
    doctored = replace(data, details={**data.details, "items": {**data.details["items"], "2": hostile}})
    tag = details_tag(describe("/items/the-inner-eye", doctored, "isaac.toys"), doctored)
    opening = '<script type="application/json" id="page-details" data-path="/items/the-inner-eye">'
    assert tag.startswith(opening) and tag.endswith("</script>")
    body = tag.removeprefix(opening).removesuffix("</script>")
    assert "<" not in body
    assert json.loads(body)["items"]["2"]["lines"] == hostile["lines"]
