"""Achievements: what each unlocks and how, from the game's own files (dev plans/contracts/unlock-checklist.md)."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import pytest

from .test_core import REPO, load_gamedata_script

ACHIEVEMENTS = """<achievements gfxroot="gfx/ui/achievement/">
\t<!-- have 7 or more max red hearts at one time -->
\t<achievement id="1" text='You unlocked "Magdalene"' gfx="a.png" />
\t<!-- beat Mom for the 1st time -->
\t<achievement id="6" text='"A Cube of Meat" has appeared in the basement' gfx="b.png" />
\t<!-- beat Mom's Heart 3 times (A Noose = Transcendence) -->
\t<achievement id="8" text='"A Noose" has appeared in the basement' gfx="c.png" />
\t<!-- beat Boss Rush with Demon Isaac -->
\t<achievement id="9" text='"The Nail" has appeared in the basement' gfx="d.png" />
\t<achievement id="38" text='"Spelunker Boy" achieved' gfx="e.png" />
\t<achievement id="334" text='Samson feels healthy!' gfx="f.png" />
\t<!-- Afterbirth+ Booster #3 -->
\t<achievement id="371" text='"Mr. Me" has appeared in the basement' gfx="g.png" steam_name="Mr. Me" />
\t<!-- beat Challenge 24 (Pay to Play) unlocks Percs/Overdose -->
\t<achievement id="227" text="2 new pills" gfx="h.png" />
\t<!-- it's a secret... -->
\t<achievement id="390" text='You unlocked "The Forgotten"' gfx="i.png" steam_name="The Forgotten" />
\t<!-- Repentance -->
\t<achievement id="404" text='You unlocked "Bethany"' gfx="j.png" steam_name="Bethany" />
\t<achievement id="637" text="" gfx="k.png" steam_name="Dead God" steam_description="" steam_icon="k.png" />
</achievements>
"""

# Repentance+ keeps every Repentance entry and adds its own at the end.
PLUS = ACHIEVEMENTS.replace(
    "</achievements>",
    '\t<achievement id="638" text="Played Online" gfx="l.png" steam_name="Play Online" />\n</achievements>',
)


@pytest.fixture(scope="module")
def script() -> Any:
    return load_gamedata_script()


def write(path: Path, text: str) -> Path:
    path.write_text(text, encoding="utf-8")
    return path


# ---------------------------------------------------------------- reading the file


def test_names_come_from_steam_then_the_quoted_name_then_the_text(script: Any, tmp_path: Path) -> None:
    found = script.extract_achievements(write(tmp_path / "a.xml", ACHIEVEMENTS))
    assert found["1"]["name"] == "Magdalene"
    assert found["6"]["name"] == "A Cube of Meat"
    assert found["38"]["name"] == "Spelunker Boy"
    assert found["334"]["name"] == "Samson feels healthy!"
    assert found["371"]["name"] == "Mr. Me"
    assert found["637"]["name"] == "Dead God"
    assert list(found) == sorted(found, key=int)


def test_the_comment_above_an_entry_is_how_and_section_notes_are_not(script: Any, tmp_path: Path) -> None:
    found = script.extract_achievements(write(tmp_path / "a.xml", ACHIEVEMENTS))
    assert found["1"]["how"] == "have 7 or more max red hearts at one time"
    # The file's words, kept as written: the pages' words are made at build.
    assert found["8"]["how"] == "beat Mom's Heart 3 times (A Noose = Transcendence)"
    assert "how" not in found["38"]  # no comment
    # Section notes sit above the first entry of a section; they say nothing about how to earn it.
    for section_start in ("371", "390", "404"):
        assert "how" not in found[section_start], section_start


def test_an_entry_with_no_name_at_all_stops_the_import(script: Any, tmp_path: Path) -> None:
    bad = '<achievements><achievement id="5" text="" gfx="x.png" /></achievements>'
    with pytest.raises(SystemExit, match="achievement 5"):
        script.extract_achievements(write(tmp_path / "a.xml", bad))


def test_items_trinkets_and_characters_carry_their_achievement(script: Any, tmp_path: Path) -> None:
    items = """<items>
        <active id="105" maxcharges="6" achievement="29" name="#D6_NAME" />
        <passive id="1" name="#SAD_ONION_NAME" />
        <trinket id="1" achievement="101" name="#PENNY_NAME" />
    </items>"""
    facts = script.extract_item_facts(write(tmp_path / "items.xml", items))
    assert facts["items"]["105"] == {"charge": 6, "unlock": 29}
    assert facts["trinkets"] == {"1": {"unlock": 101}}
    players = """<players>
        <player id="0" name="#ISAAC_NAME" />
        <player id="2" name="#CAIN_NAME" items="46" achievement="2" />
    </players>"""
    found = script.extract_players(write(tmp_path / "players.xml", players))
    assert found["0"] == {"items": [], "pocketActive": None}
    assert found["2"] == {"items": [46], "pocketActive": None, "achievement": 2}


def test_import_keeps_repentance_whole_and_repentance_plus_only_for_its_own(
    script: Any, tmp_path: Path, monkeypatch: Any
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
    written = json.loads((sources / "game-facts.json").read_text(encoding="utf-8"))
    assert written["achievements"]["source"] == "mirror rep/achievements.xml"
    assert set(written["achievements"]["achievements"]) == {
        "1",
        "6",
        "8",
        "9",
        "38",
        "227",
        "334",
        "371",
        "390",
        "404",
        "637",
    }
    assert written["plus"]["achievements"] == {"638": {"name": "Play Online"}}


def test_import_stops_when_repentance_plus_renames_an_achievement(
    script: Any, tmp_path: Path, monkeypatch: Any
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
    write(plus / "achievements.xml", ACHIEVEMENTS.replace("Dead God", "Deader God"))
    write(sources / "game-facts.json", "{}")
    monkeypatch.setattr(script, "SOURCES", sources)
    with pytest.raises(SystemExit, match="637"):
        script.import_game_files(rep, "mirror rep", plus, "mirror plus")


# ---------------------------------------------------------------- the pages' words


@pytest.mark.parametrize(
    ("raw", "words"),
    [
        ("have 7 or more max red hearts at one time", "Have 7 or more max red hearts at one time"),
        # An old-name note in brackets is the file's history, not a condition.
        ("beat Mom's Heart 3 times (A Noose = Transcendence)", "Beat Mom's Heart 3 times"),
        ("beat Challenge 24 (Pay to Play) unlocks Percs/Overdose", "Beat Challenge 24 (Pay to Play)"),
        # A note that only names what is unlocked goes; one that explains the condition stays.
        ("beat the basement 40 times (Steven)", "Beat the basement 40 times"),
        ("donate 900 pennies to the store (blue candle)", "Donate 900 pennies to the store"),
        ("beat Challenge 21 (XXXXXXXXL)", "Beat Challenge 21 (XXXXXXXXL)"),
        ("become mom (collect 3 mom items in one playthrough)", "Become mom (collect 3 mom items in one playthrough)"),
        # Old names the wiki's Achievements page (rev 276012) gives as today's.
        ("beat Boss Rush with Demon Isaac", "Beat Boss Rush with Azazel"),
        ("kill Satan with Maggy", "Kill Satan with Magdalene"),
        ("beat Chest with ???", "Beat Chest with Blue Baby"),
        ("beat ??? with Lilith", "Beat ??? with Lilith"),  # the boss keeps its name
        (
            "collect 2 of Bob's Rotten Head, Dead Cat, Max's Head, Tammy's Head",
            "Collect 2 of Bob's Rotten Head, Dead Cat, Cricket's Head, Tammy's Head",
        ),
        ("become Lord of the Flies", "Become Beelzebub"),
        ("beat Boss Rush with lilith", "Beat Boss Rush with Lilith"),
    ],
)
def test_how_reads_as_the_pages_say_it(script: Any, raw: str, words: str) -> None:
    assert script.how_words(raw) == words


def test_build_lists_what_each_unlocks_and_leaves_out_what_the_wiki_contradicts(script: Any) -> None:
    facts = {
        "achievements": {
            "achievements": {
                "6": {"name": "A Cube of Meat", "how": "beat Mom for the 1st time"},
                "95": {"name": "Rune of Berkano", "how": "Beat Challenge #7"},
                "2": {"name": "Cain", "how": "hold 55 pennies at one time"},
                "300": {"name": "Something"},
            }
        },
        "plus": {"achievements": {"638": {"name": "Play Online"}}},
    }
    items = [{"id": 73, "unlock": 6}, {"id": 207, "unlock": 6}, {"id": 1}]
    trinkets = [{"id": 9, "unlock": 300}]
    characters = [{"slug": "cain", "unlock": 2}, {"slug": "isaac"}]
    built = script.build_achievements(facts, items, trinkets, characters)
    assert [a["id"] for a in built] == [2, 6, 95, 300, 638]
    by_id = {a["id"]: a for a in built}
    assert by_id[6] == {"id": 6, "name": "A Cube of Meat", "how": "Beat Mom for the 1st time", "items": [73, 207]}
    assert by_id[2] == {"id": 2, "name": "Cain", "how": "Hold 55 pennies at one time", "characters": ["cain"]}
    assert by_id[300] == {"id": 300, "name": "Something", "trinkets": [9]}
    # The file's comment on Rune of Berkano is Suicide King's challenge: the wiki says Purist (#20).
    assert "how" not in by_id[95]
    assert by_id[638] == {"id": 638, "name": "Play Online", "plus": True}


def test_build_stops_on_an_unlock_with_no_achievement(script: Any) -> None:
    facts = {"achievements": {"achievements": {"6": {"name": "A Cube of Meat"}}}, "plus": {"achievements": {}}}
    with pytest.raises(SystemExit, match="item 73"):
        script.build_achievements(facts, [{"id": 73, "name": "Cube of Meat", "unlock": 7}], [], [])


# ---------------------------------------------------------------- validate


def test_validate_passes_the_shipped_data(script: Any) -> None:
    assert script.validate() == []


def test_validate_names_an_unlock_the_achievements_do_not_list(script: Any) -> None:
    achievements = [{"id": 6, "name": "A Cube of Meat", "items": [73]}]
    items = [{"id": 73, "name": "Cube of Meat", "unlock": 6}, {"id": 74, "name": "The Quarter", "unlock": 6}]
    problems = script.validate_unlocks(achievements, items, [], [])
    assert problems == ["item 'The Quarter': achievement 6 does not list it"]


def test_validate_names_an_achievement_listing_what_it_does_not_unlock(script: Any) -> None:
    achievements = [{"id": 6, "name": "A Cube of Meat", "items": [73]}, {"id": 7, "name": "X", "trinkets": [2]}]
    items = [{"id": 73, "name": "Cube of Meat", "unlock": 6}]
    trinkets = [{"id": 2, "name": "Petrified Poop"}]
    characters = [{"slug": "cain", "name": "Cain", "unlock": 99}]
    problems = script.validate_unlocks(achievements, items, trinkets, characters)
    assert "achievement 7: lists trinket 2, which it does not unlock" in problems
    assert "character 'Cain': unlock 99 is not an achievement" in problems


@pytest.mark.parametrize("bad", [True, "6", 0, -1, 1.5])
def test_validate_wants_an_achievement_number(script: Any, bad: Any) -> None:
    problems = script.validate_game_facts("trinket", {"name": "Penny", "effect": "x", "unlock": bad})
    assert problems == ["trinket 'Penny': unlock must be an achievement number"]


# ---------------------------------------------------------------- the shipped data


def test_the_shipped_data_carries_the_checked_conditions() -> None:
    achievements = json.loads((REPO / "data" / "achievements.json").read_text(encoding="utf-8"))
    by_id = {a["id"]: a for a in achievements}
    assert len(achievements) == 641
    assert [a["id"] for a in achievements if a.get("plus")] == [638, 639, 640, 641]
    assert by_id[6]["items"] == [73, 207]  # Cube of Meat and Ball of Bandages
    assert by_id[9]["how"] == "Beat Boss Rush with Azazel"
    assert by_id[1]["characters"] == ["magdalene"]
    # The file's comments name another achievement's challenge for these three, so the words are the
    # wiki's, from data/unlock-conditions.json (tests/test_details.py covers that file).
    conditions = json.loads((REPO / "data" / "unlock-conditions.json").read_text(encoding="utf-8"))["conditions"]
    for shuffled in (95, 105, 120):
        assert by_id[shuffled]["how"] == conditions[str(shuffled)]
    assert by_id[95]["how"] == "Beat Challenge #20 (Purist)"
    assert sum(1 for a in achievements if "how" in a) == 641
    # Names read out of an unlock message are the wiki's where the message is a sentence or an old name;
    # Steam's own names stand.
    assert by_id[79]["name"] == "Azazel"
    assert by_id[82]["name"] == "The Lost"
    assert by_id[157]["name"] == "Darkness Falls"
    assert by_id[371]["name"] == "Mr. Me"
    assert not any(a["name"].startswith(("You unlocked", "You became", "You made")) for a in achievements)
    items = json.loads((REPO / "data" / "items.json").read_text(encoding="utf-8"))
    d6 = next(i for i in items if i["id"] == 105)
    assert by_id[d6["unlock"]]["items"].count(105) == 1


# ---------------------------------------------------------------- the pages crawlers read


def test_the_unlocks_page_lists_every_achievement_for_crawlers(client: Any) -> None:
    r = client.get("/unlocks")
    assert r.status_code == 200
    html = r.text
    assert "<h1>Unlocks checklist</h1>" in html
    assert html.count('<li id="achievement-') == 641
    cube = (
        '<li id="achievement-6">6. A Cube of Meat: unlocks <a href="/items/cube-of-meat">Cube of Meat</a>, '
        '<a href="/items/ball-of-bandages">Ball of Bandages</a>. Beat Mom for the 1st time.</li>'
    )
    assert cube in html
    # Conditions the game's files do not give come from data/unlock-conditions.json.
    assert '<li id="achievement-95">95. Rune of Berkano. Beat Challenge #20 (Purist).</li>' in html
    assert '<li id="achievement-638">638. Play Online (Repentance+ only). Play an online game.</li>' in html
    assert "say how to earn it" not in html
    assert '<a href="/characters/magdalene">Magdalene</a>. Have 7 or more max red hearts at one time.' in html
    for heading in ("Characters (33)", "Items (271)", "Trinkets (96)", "Everything else (241)"):
        assert f"<h2>{heading}</h2>" in html, heading
    assert '<a href="/unlocks">Unlocks checklist</a>' in client.get("/").text


def test_a_character_page_says_which_achievement_unlocks_it(client: Any) -> None:
    magdalene = client.get("/characters/magdalene").text
    assert "<p>Unlock: Have 7 or more max red hearts at one time (achievement 1).</p>" in magdalene
    bethany = client.get("/characters/bethany").text
    assert "Hard mode with Lazarus without dying once (achievement 404).</p>" in bethany
    # Isaac needs no achievement.
    assert "<p>Unlock:" not in client.get("/characters/isaac").text
