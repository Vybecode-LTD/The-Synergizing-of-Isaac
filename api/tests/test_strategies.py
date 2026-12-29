"""How to beat every path with every character (dev plans/contracts/strategies.md): the data and its checks, the
unlock each path gives, and the server's copy of the 45 pages."""

from __future__ import annotations

import copy
import json
import re
import shutil
from collections.abc import Callable
from html import unescape
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.gamedata import GameData
from app.pages import all_paths, describe

from .test_browse_pages import main
from .test_core import REPO, load_gamedata_script

DATA = REPO / "data"
PATHS: list[dict[str, Any]] = json.loads((DATA / "paths.json").read_text(encoding="utf-8"))
STRATEGIES: dict[str, Any] = json.loads((DATA / "strategies.json").read_text(encoding="utf-8"))
CHARACTERS: list[dict[str, Any]] = json.loads((DATA / "characters.json").read_text(encoding="utf-8"))
SLUGS = [f"/strategies/{r['slug']}" for r in [*CHARACTERS, *PATHS]]


@pytest.fixture(scope="module")
def script() -> Any:
    return load_gamedata_script()


# ---------------------------------------------------------------- the data, and what validate refuses


Change = Callable[[list[dict[str, Any]], dict[str, Any], list[dict[str, Any]]], None]


def problems(script: Any, tmp_path: Path, change: Change) -> list[str]:
    """What `validate_strategies` says once `change` has spoilt the paths, the strategies or the roster."""
    paths, doc, characters = copy.deepcopy(PATHS), copy.deepcopy(STRATEGIES), copy.deepcopy(CHARACTERS)
    change(paths, doc, characters)
    for name in ("cards.json", "pills.json"):
        shutil.copyfile(DATA / name, tmp_path / name)
    (tmp_path / "paths.json").write_text(json.dumps(paths), encoding="utf-8")
    (tmp_path / "strategies.json").write_text(json.dumps(doc), encoding="utf-8")
    read = {n: json.loads((DATA / f"{n}.json").read_text(encoding="utf-8")) for n in ("items", "trinkets")}
    achievements = json.loads((DATA / "achievements.json").read_text(encoding="utf-8"))
    found: list[str] = script.validate_strategies(tmp_path, read["items"], read["trinkets"], characters, achievements)
    return found


def test_the_data_as_it_stands_has_no_problem(script: Any, tmp_path: Path) -> None:
    """The control for every refusal below: nothing changed, nothing refused."""
    assert problems(script, tmp_path, lambda paths, doc, roster: None) == []


def azazel(doc: dict[str, Any]) -> dict[str, Any]:
    found: dict[str, Any] = doc["characters"]["azazel"]
    return found


def hush(doc: dict[str, Any]) -> dict[str, Any]:
    found: dict[str, Any] = doc["paths"]["hush"]
    return found


FAULTS: list[tuple[str, Change]] = [
    ("strategies: every character, in order (missing ['eve'], unknown [])", lambda p, d, c: d["characters"].pop("eve")),
    ("strategies: every path, in order (missing ['hush'], unknown [])", lambda p, d, c: d["paths"].pop("hush")),
    ("strategies for azazel: needs a note for every path, in order", lambda p, d, c: azazel(d)["paths"].pop("mother")),
    ("strategies for azazel: mother: is empty", lambda p, d, c: azazel(d)["paths"].update(mother=" ")),
    ("strategies for azazel: short: is empty", lambda p, d, c: azazel(d).pop("short")),
    ("strategies for azazel: strengths: needs 2 or more", lambda p, d, c: azazel(d).update(strengths=["Flies."])),
    ("strategies for azazel: needs two to four approaches", lambda p, d, c: azazel(d).update(approaches=[])),
    (
        "strategies for azazel: approach '': has no name",
        lambda p, d, c: azazel(d)["approaches"][0].update(name=""),
    ),
    (
        "strategies for azazel: approach 'Make it longer': unknown item 'Tiny Plant'",
        lambda p, d, c: azazel(d)["approaches"][0]["items"].append("Tiny Plant"),
    ),
    (
        "strategies for azazel: approach 'Make it longer': repeated name in items",
        lambda p, d, c: azazel(d)["approaches"][0]["items"].append("Tiny Planet"),
    ),
    (
        "strategies for azazel: unknown path 'the-void' in suits or hard",
        lambda p, d, c: azazel(d)["suits"].append("the-void"),
    ),
    (
        "strategies for azazel: mother both suits them and is hard",
        lambda p, d, c: azazel(d).update(hard=["mother"]),
    ),
    ("strategies for azazel: names no source", lambda p, d, c: azazel(d).update(sources=[])),
    (
        "strategies for azazel: a source needs a page and a revision number",
        lambda p, d, c: azazel(d)["sources"][0].update(revision="latest"),
    ),
    ("strategies for path hush: fight: needs 2 or more", lambda p, d, c: hush(d).update(fight=[])),
    ("strategies for path hush: unknown card 'Ace of Herts'", lambda p, d, c: hush(d).update(cards=["Ace of Herts"])),
    ("strategies for path hush: avoid: unknown item 'Ipecak'", lambda p, d, c: hush(d).update(avoid=["Ipecak"])),
    ("path 'azazel': is a character's address too", lambda p, d, c: p[2].update(slug="azazel")),
    ("path 'Hush!': bad slug", lambda p, d, c: p[2].update(slug="Hush!")),
    ("paths: a slug is used twice", lambda p, d, c: p[2].update(slug="mother")),
    ("path 'hush': no place", lambda p, d, c: p[2].update(place="")),
    ("path 'hush': needs a picture (an item)", lambda p, d, c: p[2].update(items=[])),
    ("path 'hush': unknown mark 'Hushh'", lambda p, d, c: p[2].update(marks=["Hushh"])),
    (
        "characters.json: marks are not what build makes (Azazel): run build",
        lambda p, d, c: next(r for r in c if r["slug"] == "azazel")["marks"].update(mother=[1]),
    ),
]


@pytest.mark.parametrize(("said", "change"), FAULTS, ids=[said for said, _ in FAULTS])
def test_validate_names_each_fault(script: Any, tmp_path: Path, said: str, change: Change) -> None:
    assert said in problems(script, tmp_path, change)


def test_validate_refuses_a_sentence_used_twice(script: Any, tmp_path: Path) -> None:
    """The same advice for two characters is advice for neither."""

    def repeat(paths: list[dict[str, Any]], doc: dict[str, Any], roster: list[dict[str, Any]]) -> None:
        doc["characters"]["eve"]["paths"]["hush"] = azazel(doc)["paths"]["hush"]

    found = problems(script, tmp_path, repeat)
    assert found == ["strategies for azazel: hush: says the same as strategies for eve: hush"]


def test_validate_reads_the_strategies_and_misses_them_when_gone(script: Any, tmp_path: Path) -> None:
    folder = tmp_path / "data"
    shutil.copytree(DATA, folder)
    assert script.validate(folder) == []
    (folder / "strategies.json").unlink()
    assert "paths.json or strategies.json is missing" in script.validate(folder)


# ---------------------------------------------------------------- what each path unlocks


def test_every_character_s_marks_are_that_character_s_own_unlocks(data: GameData) -> None:
    """Read from the other side: each achievement says who and what it is for."""
    seen: list[int] = []
    for c in data.characters:
        for path in data.paths:
            for _, achievement in data.path_rewards(c, path):
                assert re.search(rf"\bwith {re.escape(c['name'])}\b", achievement["how"]), (c["name"], achievement)
                seen.append(achievement["id"])
    # Thirteen marks for each of the 17; a tainted character's come in seven, two of them for two paths each.
    assert len(set(seen)) == 17 * 13 + 17 * 7
    assert len(seen) == 17 * 13 + 17 * 9


def test_a_reward_says_which_boss_it_is_for_only_where_the_path_has_more_than_one(data: GameData) -> None:
    keeper, tainted = data.character_by_slug["keeper"], data.character_by_slug["tainted-isaac"]

    def labels(character: dict[str, Any], slug: str) -> list[str]:
        return [label for label, _ in data.path_rewards(character, next(p for p in data.paths if p["slug"] == slug))]

    assert labels(keeper, "mother") == [""]
    assert labels(keeper, "cathedral-and-chest") == ["Isaac", "???"]
    assert labels(keeper, "moms-heart") == ["Mom's Heart, on Hard"]
    assert labels(tainted, "cathedral-and-chest") == labels(tainted, "sheol-and-dark-room")
    assert labels(tainted, "cathedral-and-chest") == ["Isaac, ???, Satan and The Lamb"]
    assert labels(tainted, "moms-heart") == []  # the game gives a tainted character nothing for it


def test_a_mark_no_achievement_answers_stops_the_build(script: Any) -> None:
    achievements = json.loads((DATA / "achievements.json").read_text(encoding="utf-8"))
    lost = [a for a in achievements if not re.search(r"\bwith Eve\b", a.get("how", ""))]
    with pytest.raises(SystemExit, match="marks: Eve needs one achievement for"):
        script.build_marks(PATHS, CHARACTERS, lost)


# ---------------------------------------------------------------- the pages


def words(html: str) -> str:
    return re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", main(html))))


def test_the_hub_links_every_path_and_every_character(client: TestClient) -> None:
    page = main(client.get("/strategies").text)
    assert page.count("<h1") == 1 and "<h1>Strategies</h1>" in page
    links = re.findall(r'href="(/strategies/[^"]+)"', page)
    assert sorted(links) == sorted(SLUGS) and len(links) == 44


@pytest.mark.parametrize("slug", [c["slug"] for c in CHARACTERS])
def test_a_character_s_page_says_everything_written_for_them(client: TestClient, slug: str) -> None:
    html = client.get(f"/strategies/{slug}").text
    said, entry = words(html), STRATEGIES["characters"][slug]
    lines = [entry["short"], *entry["strengths"], *entry["dangers"], *entry["paths"].values()]
    lines += [part for approach in entry["approaches"] for part in (approach["name"], approach["text"])]
    assert [line for line in lines if line not in said] == []
    page = main(html)
    assert re.findall(r'<h3><a href="/strategies/([a-z-]+)"', page) == [p["slug"] for p in PATHS]
    assert f'href="/characters/{slug}"' in page
    assert page.count("<p>Good match</p>") == len(entry.get("suits", []))
    assert page.count("<p>Hard going</p>") == len(entry.get("hard", []))


@pytest.mark.parametrize("path", PATHS, ids=lambda p: p["slug"])
def test_a_path_s_page_says_everything_written_for_it(client: TestClient, path: dict[str, Any]) -> None:
    html = client.get(f"/strategies/{path['slug']}").text
    said, entry = words(html), STRATEGIES["paths"][path["slug"]]
    lines = [entry["short"], path["place"], *entry["reach"], *entry["fight"], *entry["tips"]]
    lines += [entry["paths"][path["slug"]] for entry in STRATEGIES["characters"].values()]
    lines += [name for kind in ("items", "trinkets", "cards", "pills", "avoid") for name in entry.get(kind, [])]
    assert [line for line in lines if line not in said] == []
    page = main(html)
    assert re.findall(r'<h3><a href="/strategies/([a-z-]+)"', page) == [c["slug"] for c in CHARACTERS]
    assert ("<h2>What to leave alone</h2>" in page) == ("avoid" in entry)


def test_a_page_links_its_pickups_its_unlocks_and_its_sources(client: TestClient) -> None:
    page = main(client.get("/strategies/azazel").text)
    assert 'Look for: <a href="/items/number-one">Number One</a>' in page
    assert re.search(r'Unlocks: <a href="/unlocks#achievement-\d+">Devil&#x27;s Crown</a>\.', page)
    assert re.search(r'Facts read on the wiki: <a href="https://[^"]+/Azazel">Azazel \(revision \d+\)</a>', page)
    beast = main(client.get("/strategies/the-beast").text)
    for link in ('"/items/plan-c"', '"/trinkets/broken-padlock"', '"/cards/era-walk"', '"/items/ipecac"'):
        assert f"href={link}" in beast


def test_every_link_on_the_pages_answers(client: TestClient, data: GameData) -> None:
    known, seen = set(all_paths(data)), set()
    for url in ["/strategies", *SLUGS]:
        for href in re.findall(r'href="(/[^"]*)"', main(client.get(url).text)):
            seen.add(href.split("#")[0])
    assert seen - known == set() and len(seen) > 200


def test_titles_and_descriptions_are_unique_and_fit(data: GameData) -> None:
    described = [describe(url, data, "isaac.toys") for url in ["/strategies", *SLUGS]]
    assert [page.kind for page in described] == ["strategies", *["strategy"] * 34, *["path"] * 10]
    titles = [page.title for page in described]
    descriptions = [page.description for page in described]
    assert len(set(titles)) == len(set(descriptions)) == 45
    assert max(map(len, titles)) <= 60 and max(map(len, descriptions)) <= 160
    # Written to fit, not cut off mid-thought.
    assert [d for d in descriptions if d.endswith("…")] == []


@pytest.mark.parametrize(
    "path", ["/Strategies", "/strategies/Azazel", "/strategies/the-void", "/strategies/azazel/mother"]
)
def test_an_address_with_no_strategy_is_a_real_404(client: TestClient, path: str) -> None:
    answer = client.get(path)
    assert answer.status_code == 404 and '<meta name="robots" content="noindex"' in answer.text


def test_the_sitemap_llms_txt_home_and_the_character_s_page_lead_here(client: TestClient) -> None:
    sitemap = client.get("/sitemap.xml").text
    for url in ["/strategies", *SLUGS]:
        assert f"<loc>https://isaac.toys{url}</loc>" in sitemap
    assert "(https://isaac.toys/strategies)" in client.get("/llms.txt").text
    assert 'href="/strategies"' in main(client.get("/").text)
    assert '<a href="/strategies/azazel">How to win as Azazel</a>' in main(client.get("/characters/azazel").text)


# ---------------------------------------------------------------- the page's own strategy, sent with it


BLOCK = re.compile(r'<script type="application/json" id="page-strategies" data-path="([^"]*)">(.*?)</script>', re.S)


def sent(html: str) -> tuple[str, dict[str, Any]] | None:
    found = BLOCK.search(html)
    # No block under any other spelling either: a tag this pattern missed would pass for "no block".
    assert (found is None) == ('id="page-strategies"' not in html)
    return (found.group(1), json.loads(found.group(2))) if found else None


def test_a_character_s_page_carries_their_whole_entry_and_no_one_else_s(client: TestClient) -> None:
    entry = STRATEGIES["characters"]["azazel"]
    assert sent(client.get("/strategies/azazel").text) == (
        "/strategies/azazel",
        {"paths": {}, "characters": {"azazel": entry}},
    )


def test_a_path_s_page_carries_the_path_and_each_character_s_note_for_it_alone(client: TestClient) -> None:
    block = sent(client.get("/strategies/mother").text)
    assert block is not None and block[0] == "/strategies/mother"
    assert block[1]["paths"] == {"mother": STRATEGIES["paths"]["mother"]}
    notes = block[1]["characters"]
    assert list(notes) == [c["slug"] for c in CHARACTERS]
    assert notes["azazel"] == {
        "paths": {"mother": STRATEGIES["characters"]["azazel"]["paths"]["mother"]},
        "suits": ["mother"],
    }
    assert notes["keeper"].get("hard") == ["mother"] and "suits" not in notes["keeper"]
    assert "short" not in notes["isaac"] and set(notes["isaac"]) == {"paths"}


@pytest.mark.parametrize("path", ["/strategies", "/characters/azazel", "/", "/strategies/the-void"])
def test_no_other_page_carries_one(client: TestClient, path: str) -> None:
    assert sent(client.get(path).text) is None


def test_plan_c_comes_with_what_makes_it_lose_the_run() -> None:
    """Plan C kills the player seconds later: before Delirium's win counts, and before a slowed Beast's."""
    paths = STRATEGIES["paths"]
    tips = {slug: " ".join(tip for tip in paths[slug]["tips"] if "Plan C" in tip) for slug in paths}
    assert "come back in the same room" in tips["delirium"]
    assert "I'm Drowsy" in tips["the-beast"]
    lazarus = STRATEGIES["characters"]["lazarus"]["paths"]["delirium"]
    assert "Plan C" in lazarus and "same room" in lazarus


def approach(slug: str, name: str) -> dict[str, Any]:
    found = [a for a in STRATEGIES["characters"][slug]["approaches"] if a["name"] == name]
    assert len(found) == 1, f"{slug} has no approach called {name!r}"
    return found[0]


def listed(record: dict[str, Any]) -> list[str]:
    return [name for kind in ("items", "trinkets", "cards", "pills") for name in record.get(kind, [])]


@pytest.mark.parametrize(
    ("slug", "name", "pickup"),
    [
        ("azazel", "Make it longer", "Number One"),  # shortens his beam, and charges it faster
        ("azazel", "Make it longer", "Mom's Eye"),  # a second beam behind him, no longer
        ("the-lost", "Stand still and let them work", "Rotten Baby"),  # its flies come only while he fires
        ("magdalene", "Spend the hearts", "Sharp Plug"),  # costs two hearts to refill a heal of one
        ("tainted-eden", "Choose the pool", "Mercurius"),  # held items are rolled away
        ("tainted-eden", "Choose the pool", "Venus"),
        ("tainted-judas", "Free rooms first", "A Missing Page"),  # only strengthens a blast he needs Converter for
        ("tainted-keeper", "Take what is free", "The Virus"),  # neither free nor about what is
        ("tainted-blue-baby", "A shelf of twenty-nine", "Mr. Boom"),  # opens walls, holds no poop
    ],
)
def test_an_approach_leaves_out_what_the_pickup_s_own_page_rules_out(slug: str, name: str, pickup: str) -> None:
    assert pickup not in listed(approach(slug, name))


@pytest.mark.parametrize(
    ("path", "pickup", "says"),
    [
        ("hush", "Emergency Contact", "doesn't fire back"),  # the armour is older versions only
        ("hush", "Eraser", "15 damage"),
        ("boss-rush", "Dark Bum", "spider"),
        ("the-beast", "Chaos Card", "Dogma"),
        ("sheol-and-dark-room", "Host Hat", "not the stomps"),
        ("moms-heart", "We Need To Go Deeper!", "past the heart"),
        ("cathedral-and-chest", "Kidney Stone", "first hit"),
    ],
)
def test_a_path_s_tip_says_what_the_pickup_s_own_page_says(path: str, pickup: str, says: str) -> None:
    tips = [tip for tip in STRATEGIES["paths"][path]["tips"] if pickup in tip]
    assert tips and any(says in tip for tip in tips)


@pytest.mark.parametrize(
    ("slug", "name", "pickup", "says"),
    [
        ("azazel", "Burst from up close", "Number One", "shortens"),
        ("azazel", "Make it wider", "Tech X", "less damage"),
        ("azazel", "Make it longer", "The Ludovico Technique", "half the damage"),
        ("the-lost", "Fight from far away", "Spoon Bender", "don't pair"),
        ("blue-baby", "Black and blue hearts", "Daemon's Tail", "keys"),
        ("keeper", "Leave change on the floor", "Gimpy", "blue flies"),
        ("jacob-and-esau", "One strong, one safe", "Luna", "either brother"),
        ("tainted-magdalene", "Money and blood", "Fanny Pack", "hit"),
        ("tainted-cain", "Cheap in, dear out", "Libra", "stat"),
        ("tainted-cain", "Shop by room", "Duality", "both deal rooms"),
        ("tainted-cain", "Break everything twice", "D4", "items you have crafted"),
        ("tainted-judas", "Attack the bullets", "Friend Finder", "no harm"),
        ("tainted-judas", "Safe between dashes", "Missing Page 2", "Converter"),
        ("tainted-blue-baby", "Throw it all", "Petrified Poop", "normal and corny"),
        ("tainted-azazel", "Sneeze, step back, fire", "Ipecac", "without hurting"),
        ("tainted-keeper", "Chase the change", "Door Stop", "come back"),
        ("tainted-apollyon", "Find a Library", "Hive Mind", "don't stack"),
        ("tainted-bethany", "Turn hearts into items", "2 of Hearts", "more than 12"),
    ],
)
def test_an_approach_says_what_the_pickup_s_own_page_says(slug: str, name: str, pickup: str, says: str) -> None:
    found = approach(slug, name)
    assert pickup in listed(found)
    assert pickup in found["text"] and says in found["text"]


def test_notes_for_a_path_follow_the_pickups_own_pages() -> None:
    notes = {slug: record["paths"] for slug, record in STRATEGIES["characters"].items()}
    # The D6 rerolls a key half that is still on the floor.
    assert notes["isaac"]["mega-satan"].index("pick up its key half") < notes["isaac"]["mega-satan"].index("The D6")
    assert "Full Health" in notes["magdalene"]["boss-rush"]  # a Speed Up only before Repentance
    assert "keys" in notes["blue-baby"]["boss-rush"]
    assert "Dogma refills" in notes["eve"]["the-beast"]


def test_what_only_one_version_does_says_which() -> None:
    """The wiki marks these for Repentance+ alone, or for every version but Repentance+."""
    keeper = STRATEGIES["characters"]["tainted-keeper"]
    ghosts = [approach("tainted-keeper", "Take what is free")["text"], keeper["paths"]["mother"]]
    assert all("Repentance+" in text for text in ghosts)
    eden = STRATEGIES["characters"]["tainted-eden"]
    assert "Repentance+" in approach("tainted-eden", "Choose the pool")["text"]
    assert any("last item that appeared" in text and "In Repentance " in text for text in eden["dangers"])
