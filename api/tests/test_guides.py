"""The guides to the rooms, the bosses and the challenges (dev plans/contracts/guides.md): the data and its checks,
and the server's copy of the three lists and of every page."""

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
from app.pages import GUIDES, all_paths, describe

from .test_browse_pages import main
from .test_core import REPO, load_gamedata_script

DATA = REPO / "data"


def read(name: str) -> Any:
    return json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))


INDEX: dict[str, list[dict[str, Any]]] = read("guide-index")
TEXT: dict[str, dict[str, dict[str, Any]]] = read("guides")
WORDS: dict[str, Any] = read("content/pages")["guideWords"]
EVERY = [(section, entry) for section, entries in INDEX.items() for entry in entries]
URLS = [f"/{section}/{entry['slug']}" for section, entry in EVERY]
KINDS = ("items", "trinkets", "cards", "pills")


@pytest.fixture(scope="module")
def script() -> Any:
    return load_gamedata_script()


# ---------------------------------------------------------------- the data, and what validate refuses


Change = Callable[[dict[str, list[dict[str, Any]]], dict[str, dict[str, dict[str, Any]]]], object]


def problems(script: Any, tmp_path: Path, change: Change) -> list[str]:
    """What `validate_guides` says once `change` has spoilt the index or the guides."""
    index, doc = copy.deepcopy(INDEX), copy.deepcopy(TEXT)
    change(index, doc)
    (tmp_path / "content").mkdir(exist_ok=True)
    for name in ("cards.json", "pills.json", "content/pages.json"):
        shutil.copyfile(DATA / name, tmp_path / name)
    (tmp_path / "guide-index.json").write_text(json.dumps(index), encoding="utf-8")
    (tmp_path / "guides.json").write_text(json.dumps(doc), encoding="utf-8")
    shutil.copytree(DATA / "sprites" / "own", tmp_path / "sprites" / "own", dirs_exist_ok=True)
    known = [read(name) for name in ("items", "trinkets", "characters", "achievements")]
    found: list[str] = script.validate_guides(tmp_path, *known)
    return found


def test_the_data_as_it_stands_has_no_problem(script: Any, tmp_path: Path) -> None:
    """The control for every refusal below: nothing changed, nothing refused."""
    assert problems(script, tmp_path, lambda index, doc: None) == []


def test_the_bosses_badge_must_be_there(script: Any, tmp_path: Path) -> None:
    """One picture stands in for all of them (decision 0012), so a missing one would blank the whole list."""
    problems(script, tmp_path, lambda index, doc: None)
    (tmp_path / "sprites" / "own" / "boss-badge.svg").unlink()
    known = [read(name) for name in ("items", "trinkets", "characters", "achievements")]
    assert script.validate_guides(tmp_path, *known) == [
        "bosses: no sprite 'boss-badge.svg': draw_boss_badge.py draws it"
    ]


FAULTS: list[tuple[str, Change]] = [
    ("guides.json: needs rooms, bosses, challenges, in order", lambda i, d: d.pop("rooms")),
    ("bosses: a slug is used twice", lambda i, d: i["bosses"][1].update(slug="monstro")),
    ("guides: every one of the bosses, in order (missing ['hush'], unknown [])", lambda i, d: d["bosses"].pop("hush")),
    ("bosses: every group of pages.json has entries, and they come in its order", lambda i, d: i["bosses"].reverse()),
    (
        "bosses: group 'corpse' needs two or more",
        lambda i, d: [e.update(group="ch4") for e in i["bosses"] if e["slug"] in ("chimera", "the-scourge")],
    ),
    ("rooms 'Shop!': bad slug", lambda i, d: i["rooms"][2].update(slug="Shop!")),
    ("bosses 'monstro': no note", lambda i, d: named(i, "bosses", "monstro").update(note=" ")),
    ("bosses 'monstro': unknown group 'ch9'", lambda i, d: named(i, "bosses", "monstro").update(group="ch9")),
    ("bosses 'monstro': health must be a number", lambda i, d: named(i, "bosses", "monstro").update(health="250")),
    (
        "rooms 'cellar': no sprite 'rooms/cellar': draw_own_art.py draws them",
        lambda i, d: named(i, "rooms", "shop").update(slug="cellar"),
    ),
    (
        "challenges 'ping': no sprite 'challenges/ping': draw_own_art.py draws them",
        lambda i, d: named(i, "challenges", "pong").update(slug="ping"),
    ),
    (
        "challenges 'pong': unknown character 'edith'",
        lambda i, d: named(i, "challenges", "pong").update(character="edith"),
    ),
    ("challenges 'pong': unknown achievement 9999", lambda i, d: named(i, "challenges", "pong").update(unlock=9999)),
    ("challenges: need the numbers 1 to 45, in order", lambda i, d: named(i, "challenges", "pong").update(number=36)),
    ("guide to monstro: short: is empty", lambda i, d: d["bosses"]["monstro"].update(short="")),
    ("guide to monstro: no beat", lambda i, d: d["bosses"]["monstro"]["parts"].pop("beat")),
    ("guide to monstro: unknown part 'loot'", lambda i, d: d["bosses"]["monstro"]["parts"].update(loot=["A coin."])),
    ("guide to monstro: beat is empty", lambda i, d: d["bosses"]["monstro"]["parts"].update(beat=[])),
    ("guide to monstro: beat 1: is empty", lambda i, d: d["bosses"]["monstro"]["parts"].update(beat=[" "])),
    ("guide to monstro: a fact is a label and a value", lambda i, d: d["bosses"]["monstro"]["facts"].append(["Where"])),
    ("guide to monstro: the fact 'Where' is there twice", lambda i, d: twice(d["bosses"]["monstro"]["facts"])),
    (
        "guide to sacrifice-room: the table's rows do not match its head",
        lambda i, d: d["rooms"]["sacrifice-room"]["table"]["rows"][0].append("more"),
    ),
    ("guide to monstro: unknown item 'Brimstome'", lambda i, d: d["bosses"]["monstro"].update(items=["Brimstome"])),
    (
        "guide to pong: start: unknown item 'Cupids Arrow'",
        lambda i, d: d["challenges"]["pong"]["start"].update(items=["Cupids Arrow"]),
    ),
    ("guide to dogma: avoid: unknown item 'Censor'", lambda i, d: d["bosses"]["dogma"].update(avoid=["Censor"])),
    ("guide to monstro: names no source", lambda i, d: d["bosses"]["monstro"].update(sources=[])),
    (
        "guide to monstro: a source needs a page and a revision number",
        lambda i, d: d["bosses"]["monstro"]["sources"][0].update(revision="latest"),
    ),
]


def named(index: dict[str, list[dict[str, Any]]], section: str, slug: str) -> dict[str, Any]:
    return next(e for e in index[section] if e["slug"] == slug)


def twice(facts: list[list[str]]) -> None:
    facts.append(["Where", "Somewhere else"])


@pytest.mark.parametrize(("said", "change"), FAULTS, ids=[said for said, _ in FAULTS])
def test_validate_names_each_fault(script: Any, tmp_path: Path, said: str, change: Change) -> None:
    assert said in problems(script, tmp_path, change)


def test_validate_refuses_a_sentence_used_twice(script: Any, tmp_path: Path) -> None:
    line = TEXT["bosses"]["monstro"]["parts"]["beat"][0]
    found = problems(script, tmp_path, lambda i, d: d["bosses"]["hush"]["parts"]["beat"].append(line))
    n = len(TEXT["bosses"]["hush"]["parts"]["beat"]) + 1
    assert found == [f"guide to hush: beat {n}: says the same as guide to monstro: beat 1"]


def test_validate_reads_the_guides_and_misses_them_when_gone(script: Any, tmp_path: Path) -> None:
    folder = tmp_path / "data"
    shutil.copytree(DATA, folder)
    assert script.validate(folder) == []
    (folder / "guides.json").unlink()
    assert "guide-index.json or guides.json is missing" in script.validate(folder)


def test_each_challenge_unlocks_what_its_own_achievement_says() -> None:
    """Read from the other side: the achievement names the challenge by its number."""
    how = {a["id"]: a["how"] for a in read("achievements")}
    unlocks = [(e["number"], e["unlock"]) for e in INDEX["challenges"]]
    assert len({unlock for _, unlock in unlocks}) == 45
    for number, unlock in unlocks:
        assert re.match(rf"Beat Challenge #?{number}\b", how[unlock]), (number, how[unlock])


def test_every_address_a_guide_leads_to_is_a_page_and_not_its_own(data: GameData) -> None:
    known = set(all_paths(data))
    for section, slug, guide in [(s, slug, g) for s, guides in TEXT.items() for slug, g in guides.items()]:
        see = guide.get("see", [])
        assert set(see) <= known - {f"/{section}/{slug}"}, slug
        assert len(set(see)) == len(see), slug


@pytest.mark.parametrize("name", ["guides", "guide-index", "strategies", "paths"])
def test_the_card_that_uses_the_bible_is_the_reversed_one(name: str) -> None:
    """XV - The Devil? kills Mom, and kills you in Satan's room. XV - The Devil only adds damage for the room. Both are
    cards in the data, so no other check can tell a page that names the wrong one."""
    text = (REPO / "data" / f"{name}.json").read_text(encoding="utf-8")
    assert re.findall(r".{0,40}XV - The Devil(?!\?).{0,20}", text) == []


def test_no_guide_recommends_what_it_says_to_leave_alone() -> None:
    both = {
        slug: set(g.get("avoid", [])) & set(g.get("items", []))
        for guides in TEXT.values()
        for slug, g in guides.items()
    }
    assert {slug: names for slug, names in both.items() if names} == {}
    # Host Hat stopped helping against most of what these guides would name it for when Repentance came out.
    assert [slug for guides in TEXT.values() for slug, g in guides.items() if "Host Hat" in g.get("items", [])] == []


# ---------------------------------------------------------------- the pages


def words(html: str) -> str:
    return re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", main(html))))


@pytest.mark.parametrize("section", GUIDES)
def test_a_list_links_every_page_of_its_kind_under_its_group(client: TestClient, section: str) -> None:
    html = client.get(f"/{section}").text
    page = main(html)
    assert page.count("<h1") == 1
    assert re.findall(rf'<li><a href="/{section}/([^"]+)"', page) == [e["slug"] for e in INDEX[section]]
    assert [unescape(h) for h in re.findall(r"<h2>([^<]+)</h2>", page)] == list(WORDS[section]["groups"].values())
    said = words(html)
    assert [e["note"] for e in INDEX[section] if e["note"] not in said] == []


@pytest.mark.parametrize("section", GUIDES)
def test_a_page_says_everything_written_for_it(client: TestClient, section: str) -> None:
    for entry in INDEX[section]:
        answer = client.get(f"/{section}/{entry['slug']}")
        assert answer.status_code == 200, entry["slug"]
        said, guide = words(answer.text), TEXT[section][entry["slug"]]
        lines = [guide["short"], *(line for part in guide["parts"].values() for line in part)]
        lines += [word for fact in guide.get("facts", []) for word in fact]
        lines += [name for kind in KINDS for name in [*guide.get(kind, []), *guide.get("start", {}).get(kind, [])]]
        lines += guide.get("avoid", [])
        lines += [cell for row in guide.get("table", {}).get("rows", []) for cell in row]
        lines += [str(entry["health"])] if "health" in entry else []
        assert [line for line in lines if line not in said] == [], entry["slug"]
        page = main(answer.text)
        headings = [unescape(h) for h in re.findall(r"<h2>([^<]+)</h2>", page)]
        parts = [title for part, title in WORDS[section]["parts"].items() if part in guide["parts"]]
        assert [h for h in headings if h in WORDS[section]["parts"].values()] == parts, entry["slug"]
        assert (WORDS["start"] in headings) == ("start" in guide)
        assert (WORDS[section]["avoid"] in headings) == ("avoid" in guide)


def test_a_challenge_links_its_character_its_unlock_and_its_start(client: TestClient) -> None:
    page = main(client.get("/challenges/darkness-falls").text)
    assert '<dt>You play as</dt><dd><a href="/characters/eve">Eve</a></dd>' in page
    assert '<dt>Unlocks</dt><dd><a href="/unlocks#achievement-92">Rune of Dagaz</a></dd>' in page
    assert '<a href="/items/whore-of-babylon">Whore of Babylon</a>' in page


def test_a_page_links_the_rest_of_its_group_what_goes_with_it_and_its_sources(client: TestClient) -> None:
    page = main(client.get("/bosses/rotgut").text)
    for slug in ("the-scourge", "chimera"):
        assert f'<a href="/bosses/{slug}">' in page
    assert '<a href="/strategies/mother">How to beat Mother</a>' in page
    assert re.search(r'<a href="https://[^"]+/Rotgut">Rotgut \(revision \d+\)</a>', page)


def test_every_link_on_the_pages_answers(client: TestClient, data: GameData) -> None:
    known, seen = set(all_paths(data)), set()
    for url in ["/rooms", "/bosses", "/challenges", *URLS]:
        for href in re.findall(r'href="(/[^"]*)"', main(client.get(url).text)):
            seen.add(href.split("#")[0])
    assert seen - known == set() and len(seen) > 400


def test_titles_and_descriptions_are_unique_and_fit(data: GameData) -> None:
    described = [describe(url, data, "isaac.toys") for url in ["/rooms", "/bosses", "/challenges", *URLS]]
    assert [page.kind for page in described[:3]] == ["rooms", "bosses", "challenges"]
    assert [page.kind for page in described[3:]] == [GUIDES[section] for section, _ in EVERY]
    titles, descriptions = [p.title for p in described], [p.description for p in described]
    assert len(set(titles)) == len(set(descriptions)) == len(EVERY) + 3
    assert max(map(len, titles)) <= 60 and max(map(len, descriptions)) <= 160
    # Written to fit, not cut off mid-thought.
    assert [d for d in descriptions if d.endswith("…")] == []


@pytest.mark.parametrize("path", ["/Rooms", "/rooms/room", "/bosses/Monstro", "/bosses/monstro/ii", "/challenges/35"])
def test_an_address_with_no_guide_is_a_real_404(client: TestClient, path: str) -> None:
    answer = client.get(path)
    assert answer.status_code == 404 and '<meta name="robots" content="noindex"' in answer.text


def test_the_sitemap_llms_txt_home_and_the_strategies_lead_here(client: TestClient) -> None:
    sitemap, llms = client.get("/sitemap.xml").text, client.get("/llms.txt").text
    home, strategies = main(client.get("/").text), main(client.get("/strategies").text)
    for url in ["/rooms", "/bosses", "/challenges", *URLS]:
        assert f"<loc>https://isaac.toys{url}</loc>" in sitemap
    for section in GUIDES:
        assert f"(https://isaac.toys/{section})" in llms
        assert f'href="/{section}"' in home and f'href="/{section}"' in strategies


# ---------------------------------------------------------------- costs the wiki gives, and one it does not


def test_the_curse_room_door_says_what_it_costs_on_each_floor() -> None:
    """The wiki's Health page: half a heart in Chapters 1 to 3, a full heart from Chapter 4 on (found by a review)."""
    page = TEXT["rooms"]["curse-room"]
    facts = dict(page["facts"])
    lines = [page["short"], facts["To open"], *page["parts"]["enter"]]
    dear = [
        line
        for line in lines
        if re.search(r"\b(full|whole|a|another) heart\b", line.lower().replace("half a heart", ""))
    ]
    assert dear, "no line gives the later floors' full heart"
    assert all("half a heart" in line.lower() and "Chapter" in line for line in dear), dear
    assert "full" not in facts["To leave"].lower()
    assert "Health" in [source["page"] for source in page["sources"]]


def test_the_sins_page_gives_no_touch_damage_for_envy() -> None:
    """Six of the seven sins' pages say a whole heart. Envy's says nothing."""
    touch = [line for line in TEXT["bosses"]["seven-deadly-sins"]["parts"]["careful"] if "whole heart" in line]
    assert len(touch) == 1 and "Envy" not in touch[0] and "ll of them" not in touch[0]
    assert all(sin in touch[0] for sin in ("Sloth", "Lust", "Wrath", "Gluttony", "Greed", "Pride"))


# ---------------------------------------------------------------- the page's own guide, sent with it


BLOCK = re.compile(r'<script type="application/json" id="page-guides" data-path="([^"]*)">(.*?)</script>', re.S)


def sent(html: str) -> tuple[str, dict[str, Any]] | None:
    found = BLOCK.search(html)
    # No block under any other spelling either: a tag this pattern missed would pass for "no block".
    assert (found is None) == ('id="page-guides"' not in html)
    return (found.group(1), json.loads(found.group(2))) if found else None


@pytest.mark.parametrize("path", ["/rooms/sacrifice-room", "/bosses/hush", "/challenges/pong"])
def test_a_page_carries_its_own_guide_and_no_other(client: TestClient, path: str) -> None:
    _, section, slug = path.split("/")
    expected: dict[str, Any] = {s: {} for s in GUIDES} | {section: {slug: TEXT[section][slug]}}
    assert sent(client.get(path).text) == (path, expected)


@pytest.mark.parametrize("path", ["/rooms", "/bosses", "/challenges", "/", "/strategies/hush", "/bosses/nobody"])
def test_no_other_page_carries_one(client: TestClient, path: str) -> None:
    assert sent(client.get(path).text) is None
