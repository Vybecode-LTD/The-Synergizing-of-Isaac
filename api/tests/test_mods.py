"""The mods made here (dev plans/contracts/mods.md): the data and its checks, the command that puts a zip on the
site, the server's copy of the list and of each page, and the download itself."""

from __future__ import annotations

import copy
import hashlib
import io
import json
import re
import shutil
import zipfile
from collections.abc import Callable
from datetime import date
from html import unescape
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.gamedata import GameData
from app.pages import all_paths, describe
from app.server_copy import mod_file, mods_tag, render_copy, structured_data

from .test_browse_pages import json_ld, main
from .test_core import REPO, load_gamedata_script

DATA = REPO / "data"


def read(name: str) -> Any:
    return json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))


INDEX: list[dict[str, Any]] = read("mod-index")
TEXT: dict[str, dict[str, Any]] = read("mods")
WORDS: dict[str, Any] = read("content/pages")["modWords"]
READY = [mod["slug"] for mod in INDEX if "size" in mod]
TESTING = [mod["slug"] for mod in INDEX if "size" not in mod]


@pytest.fixture(scope="module")
def script() -> Any:
    return load_gamedata_script()


@pytest.fixture
def folder(tmp_path: Path) -> Path:
    """The parts of data/ the mods need, to spoil."""
    out = tmp_path / "data"
    for name in ("mods", "sprites/mods"):
        shutil.copytree(DATA / name, out / name)
    (out / "content").mkdir()
    for name in ("content/pages.json", "mod-index.json", "mods.json"):
        shutil.copyfile(DATA / name, out / name)
    return out


def metadata(name: str = "Loan Shark", directory: str = "loan-shark", version: str = "0.2") -> str:
    return f"<metadata><name>{name}</name><directory>{directory}</directory><version>{version}</version></metadata>"


def package(path: Path, files: dict[str, str]) -> Path:
    with zipfile.ZipFile(path, "w") as out:
        for name, text in files.items():
            out.writestr(name, text)
    return path


SOUND = {"loan-shark/metadata.xml": metadata(), "loan-shark/main.lua": "-- a mod"}


# ---------------------------------------------------------------- the data, and what validate refuses


Change = Callable[[list[dict[str, Any]], dict[str, dict[str, Any]]], object]


def problems(script: Any, folder: Path, change: Change) -> list[str]:
    """What `validate_mods` says once `change` has spoilt the index or the texts. Pawn Shop comes first in both."""
    index, texts = copy.deepcopy(INDEX), copy.deepcopy(TEXT)
    change(index, texts)
    (folder / "mod-index.json").write_text(json.dumps(index), encoding="utf-8")
    (folder / "mods.json").write_text(json.dumps(texts), encoding="utf-8")
    found: list[str] = script.validate_mods(folder)
    return found


def test_the_data_as_it_stands_has_no_problem(script: Any, folder: Path) -> None:
    """The control for every refusal below: nothing changed, nothing refused."""
    assert INDEX[0]["slug"] == "pawn-shop"
    assert problems(script, folder, lambda i, t: None) == []


FAULTS: list[tuple[str, Change]] = [
    ("mods: a slug is used twice", lambda i, t: i.append(i[0])),
    ("mods.json: needs the mods of mod-index.json, in order", lambda i, t: t.pop("mute-button")),
    ("mod 'Pawn Shop': bad slug", lambda i, t: i[0].update(slug="Pawn Shop")),
    ("mod 'pawn-shop': no note", lambda i, t: i[0].update(note=" ")),
    ("mod 'pawn-shop': no version", lambda i, t: i[0].pop("version")),
    (
        "mod 'pawn-shop': workshop is the number at the end of its Steam address",
        lambda i, t: i[0].update(workshop="https://steamcommunity.com/sharedfiles/filedetails/?id=1"),
    ),
    ("mod 'pawn-shop': no short", lambda i, t: t["pawn-shop"].update(short="")),
    ("mod 'pawn-shop': no credit", lambda i, t: t["pawn-shop"].pop("credit")),
    ("mod 'pawn-shop': does not say how it works", lambda i, t: t["pawn-shop"]["parts"].pop("how")),
    ("mod 'pawn-shop': unknown part 'lore'", lambda i, t: t["pawn-shop"]["parts"].update(lore=["He is old."])),
    ("mod 'pawn-shop': fine has an empty line", lambda i, t: t["pawn-shop"]["parts"]["fine"].append(" ")),
    (
        "mod 'pawn-shop': the table's rows do not match its head",
        lambda i, t: t["pawn-shop"]["table"]["rows"][0].append("more"),
    ),
    ("mod 'pawn-shop': updated must be a date", lambda i, t: i[0].update(updated="Christmas")),
    ("mod 'loan-shark': mods/loan-shark.zip is missing", lambda i, t: i[1].update(size=1, updated="2026-12-30")),
    (
        "mod 'pawn-shop': mods/pawn-shop.zip is not the size the list says: run add-mod",
        lambda i, t: i[0].update(size=1),
    ),
    (
        f"mod 'pawn-shop': mods/pawn-shop.zip has version '{INDEX[0]['version']}', not '99'",
        lambda i, t: i[0].update(version="99"),
    ),
    ("mod 'pawn-shop': mods/pawn-shop.zip has name 'Pawn Shop', not 'Pawn'", lambda i, t: i[0].update(name="Pawn")),
    # Back in testing: its zip has to leave the public repository too.
    (
        "mod 'pawn-shop': in testing, but mods/pawn-shop.zip is here: run add-mod, or take it out",
        lambda i, t: i[0].pop("size"),
    ),
]


@pytest.mark.parametrize(("said", "change"), FAULTS, ids=[said for said, _ in FAULTS])
def test_validate_names_each_fault(script: Any, folder: Path, said: str, change: Change) -> None:
    assert said in problems(script, folder, change)


def test_validate_names_a_missing_picture_and_a_stray_file(script: Any, folder: Path) -> None:
    (folder / "sprites" / "mods" / "mute-button.png").unlink()
    (folder / "mods" / "forger.zip").write_bytes(b"")
    (folder / "mods" / "pawn-shop.7z").write_bytes(b"")
    assert problems(script, folder, lambda i, t: None) == [
        "mod 'mute-button': no sprite in sprites/mods",
        "mods/forger.zip: no mod of that name",
        "mods/pawn-shop.7z: no mod of that name",
    ]


def test_validate_reads_the_mods_and_misses_them_when_gone(script: Any, folder: Path) -> None:
    (folder / "mods.json").unlink()
    assert script.validate_mods(folder) == ["mod-index.json or mods.json is missing"]


# ---------------------------------------------------------------- what a zip must be, and add-mod


def test_a_sound_zip_is_read(script: Any, tmp_path: Path) -> None:
    found, wrong = script.read_mod_package(package(tmp_path / "a.zip", SOUND))
    assert found == {"name": "Loan Shark", "directory": "loan-shark", "version": "0.2"}
    assert wrong == []


REFUSED: list[tuple[str, dict[str, str]]] = [
    ("needs one folder with metadata.xml in it", {}),
    ("needs one folder with metadata.xml in it", {"metadata.xml": metadata(), "main.lua": ""}),
    ("needs one folder with metadata.xml in it", {**SOUND, "read me.txt": ""}),
    ("needs one folder with metadata.xml in it", {"loan-shark/loan-shark/metadata.xml": metadata()}),
    ("metadata.xml has no version", {**SOUND, "loan-shark/metadata.xml": metadata(version="")}),
    (
        "its folder is 'loan-shark', and metadata.xml says 'shark'",
        {**SOUND, "loan-shark/metadata.xml": metadata(directory="shark")},
    ),
    ("loan-shark/run.exe is not a kind of file a mod has", {**SOUND, "loan-shark/run.exe": "MZ"}),
    ("loan-shark/setup.BAT is not a kind of file a mod has", {**SOUND, "loan-shark/setup.BAT": ""}),
    ("loan-shark/Makefile is not a kind of file a mod has", {**SOUND, "loan-shark/Makefile": ""}),
    ("unsafe path 'loan-shark/../../main.lua'", {**SOUND, "loan-shark/../../main.lua": ""}),
    ("unsafe path '/etc/main.lua'", {**SOUND, "/etc/main.lua": ""}),
    ("unsafe path 'loan-shark/C:main.lua'", {**SOUND, "loan-shark/C:main.lua": ""}),
]


@pytest.mark.parametrize(("said", "files"), REFUSED)
def test_a_zip_that_is_not_one_clean_mod_folder_is_refused(
    script: Any, tmp_path: Path, said: str, files: dict[str, str]
) -> None:
    assert said in script.read_mod_package(package(tmp_path / "a.zip", files))[1]


def test_a_broken_file_is_refused(script: Any, tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    path = tmp_path / "a.zip"
    path.write_bytes(b"not a zip")
    assert script.read_mod_package(path)[1] == ["is not a zip file"]

    package(path, {**SOUND, "loan-shark/metadata.xml": "<metadata>"})
    assert script.read_mod_package(path)[1][0].startswith("metadata.xml cannot be read: ")

    package(path, SOUND)
    path.write_bytes(path.read_bytes().replace(b"-- a mod", b"-- a bad"))
    assert script.read_mod_package(path)[1] == ["loan-shark/main.lua is damaged"]

    package(path, SOUND)
    monkeypatch.setattr(script, "MOD_MAX_BYTES", 10)
    assert script.read_mod_package(path)[1] == ["unpacks to more than 0 MB"]


def test_add_mod_opens_the_download_of_one_that_was_in_testing(script: Any, folder: Path, tmp_path: Path) -> None:
    path = package(tmp_path / "loan-shark-install.zip", SOUND)
    added = script.add_mod(path, folder, today="2027-01-02")
    assert added == {**INDEX[1], "version": "0.2", "updated": "2027-01-02", "size": path.stat().st_size}
    assert json.loads((folder / "mod-index.json").read_text(encoding="utf-8")) == [INDEX[0], added, INDEX[2]]
    assert (folder / "mods" / "loan-shark.zip").read_bytes() == path.read_bytes()
    assert script.validate_mods(folder) == []


@pytest.mark.parametrize(
    ("said", "files"),
    [
        ("loan-shark/main.luac is not a kind of file a mod has", {**SOUND, "loan-shark/main.luac": ""}),
        ("mod-index.json has no mod 'forger'", {"forger/metadata.xml": metadata("Forger", "forger")}),
        (
            "metadata.xml calls it 'Shark', and mod-index.json 'Loan Shark'",
            {"loan-shark/metadata.xml": metadata("Shark")},
        ),
    ],
)
def test_add_mod_refuses_and_writes_nothing(
    script: Any, folder: Path, tmp_path: Path, said: str, files: dict[str, str]
) -> None:
    before = {p: p.read_bytes() for p in folder.rglob("*") if p.is_file()}
    with pytest.raises(SystemExit, match=re.escape(said)):
        script.add_mod(package(tmp_path / "x.zip", files), folder)
    assert {p: p.read_bytes() for p in folder.rglob("*") if p.is_file()} == before


# ---------------------------------------------------------------- what the page says is what the zip does


def lua(slug: str, name: str) -> str:
    with zipfile.ZipFile(DATA / "mods" / f"{slug}.zip") as zipped:
        return zipped.read(f"{slug}/{name}").decode("utf-8")


def test_the_pawn_shop_page_gives_the_mod_s_own_numbers() -> None:
    """A new version that changes a price or a chance has to change the page with it."""
    config = lua("pawn-shop", "scripts/config.lua")
    line = re.search(r"PAYOUT_BY_QUALITY = \{(.+?)\}", config)
    assert line
    assert TEXT["pawn-shop"]["table"]["rows"] == [list(p) for p in re.findall(r"\[(\d)\] = (\d+)", line[1])]
    numbers = dict(re.findall(r"^\s*([A-Z_]+) = (\d+),", config, re.M))
    assert numbers["PAWN_SHOP_CHANCE_PERCENT"] == "50"
    assert int(numbers["BASE_SHOP_PRICE"]) * int(numbers["BUYBACK_PERCENT"]) == 900
    how = " ".join(TEXT["pawn-shop"]["parts"]["how"])
    assert "About half the shops" in how and "usually for 9 coins each" in how
    # The second floor, Downpour I (1.5) as well as Basement II (2): 0.6 left the first of them out.
    assert re.search(r"^\s*MIN_DEPTH = 1\.5,", config, re.M) and "from floor 2 down" in how


# ---------------------------------------------------------------- the pages


def words(html: str) -> str:
    return re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", html)))


def test_the_list_links_every_mod_and_says_which_can_be_downloaded(client: TestClient) -> None:
    page = main(client.get("/mods").text)
    assert page.count("<h1") == 1
    assert re.findall(r'<li><a href="/mods/([^"]+)"', page) == [mod["slug"] for mod in INDEX]
    rows = [words(row).strip() for row in re.findall(r"<li>(.*?)</li>", page) if "/mods/" in row]
    assert rows == [f"{m['name']} : {m['note']}. {WORDS['ready' if 'size' in m else 'testing']}." for m in INDEX]


@pytest.mark.parametrize("mod", INDEX, ids=[mod["slug"] for mod in INDEX])
def test_a_page_says_everything_written_for_its_mod(client: TestClient, mod: dict[str, Any]) -> None:
    answer = client.get(f"/mods/{mod['slug']}")
    assert answer.status_code == 200
    page, text = main(answer.text), TEXT[mod["slug"]]
    said = words(page)
    lines = [text["short"], text["credit"], f"Version {mod['version']}"]
    lines += [line for part in text["parts"].values() for line in part]
    lines += [cell for row in text.get("table", {}).get("rows", []) for cell in row]
    lines += [cell for row in WORDS["facts"] for cell in row]
    assert [line for line in lines if line not in said] == []
    headings = [unescape(h) for h in re.findall(r"<h2>([^<]+)</h2>", page)]
    assert [h for h in headings if h in WORDS["parts"].values()] == [
        title for part, title in WORDS["parts"].items() if part in text["parts"]
    ]
    others = [m["slug"] for m in INDEX if m is not mod]
    assert re.findall(r'href="/mods/([^"]+)"', page.split(f"<h2>{WORDS['more']}</h2>")[1]) == others
    assert "{" not in said  # every blank was filled


def test_a_mod_that_is_ready_offers_its_download_and_how_to_install_it(client: TestClient) -> None:
    page = main(client.get("/mods/pawn-shop").text)
    size = (DATA / "mods" / "pawn-shop.zip").stat().st_size
    assert f'<a href="/downloads/pawn-shop.zip">Download Pawn Shop</a> ({int(size / 1000 + 0.5)} kB zip)' in page
    updated = date.fromisoformat(INDEX[0]["updated"])
    assert f"{updated.day} {updated:%B %Y}" in page
    steps = re.search(r"<ol>(.*?)</ol>", page)
    assert steps and len(re.findall("<li>", steps[1])) == len(WORDS["steps"]) == 5
    assert r"mods\pawn-shop\metadata.xml" in steps[1]
    assert f"<h2>{WORDS['bugs']}</h2>" in page and "/issues/new" in page
    assert WORDS["testingNote"] not in unescape(page) and "steamcommunity" not in page


@pytest.mark.parametrize("slug", TESTING)
def test_a_mod_in_testing_says_so_and_offers_nothing(client: TestClient, slug: str) -> None:
    html = client.get(f"/mods/{slug}").text
    page = unescape(main(html))
    assert WORDS["testingNote"] in page
    assert "/downloads/" not in html and "<ol>" not in page and WORDS["bugs"] not in page
    assert not (DATA / "mods" / f"{slug}.zip").exists()
    assert client.get(f"/downloads/{slug}.zip").status_code == 404


def with_workshop(data: GameData, slug: str) -> GameData:
    spoilt = copy.copy(data)
    spoilt.mods = [{**m, "workshop": "3400000001"} if m["slug"] == slug else m for m in data.mods]
    return spoilt


def test_a_mod_on_the_workshop_links_there_and_warns_against_having_both(data: GameData) -> None:
    link = '<a href="https://steamcommunity.com/sharedfiles/filedetails/?id=3400000001">Subscribe on Steam</a>'
    for slug, both in (("pawn-shop", True), ("loan-shark", False)):
        view = with_workshop(data, slug)
        page = unescape(render_copy(describe(f"/mods/{slug}", view, "isaac.toys"), view, "isaac.toys"))
        assert link in page
        assert (WORDS["steamNote"] in page) == both


@pytest.mark.parametrize("path", ["/mods/nope", "/mods/Pawn-Shop", "/mods/pawn-shop/x", "/Mods"])
def test_an_address_with_no_mod_is_a_404(client: TestClient, path: str) -> None:
    assert client.get(path).status_code == 404


def test_the_home_page_the_sitemap_and_llms_txt_lead_to_them(client: TestClient, data: GameData) -> None:
    assert '<a href="/mods">Mods</a>' in main(client.get("/").text)
    assert "/mods" in main(client.get("/about").text)
    sitemap = client.get("/sitemap.xml").text
    urls = ["/mods", *(f"/mods/{mod['slug']}" for mod in INDEX)]
    assert set(urls) <= set(all_paths(data))
    assert [url for url in urls if f"<loc>https://isaac.toys{url}</loc>" not in sitemap] == []
    assert "- [Mods](https://isaac.toys/mods): " in client.get("/llms.txt").text


def test_search_engines_are_told_of_a_download_only_where_there_is_one(client: TestClient, data: GameData) -> None:
    def software(path: str) -> list[dict[str, Any]]:
        blocks = structured_data(describe(path, data, "isaac.toys"), data, "https://isaac.toys", "isaac.toys")
        assert blocks == json_ld(client.get(path).text)
        return [block for block in blocks if block["@type"] == "SoftwareApplication"]

    [found] = software("/mods/pawn-shop")
    assert found["softwareVersion"] == INDEX[0]["version"]
    assert found["downloadUrl"] == "https://isaac.toys/downloads/pawn-shop.zip"
    assert found["offers"]["price"] == "0"
    assert software("/mods/loan-shark") == [] == software("/mods")


# ---------------------------------------------------------------- the page's own words, sent with it


BLOCK = re.compile(r'<script type="application/json" id="page-mods" data-path="([^"]*)">(.*?)</script>', re.S)


def test_a_page_carries_its_own_words_and_no_other(client: TestClient, data: GameData) -> None:
    for slug, text in TEXT.items():
        found = BLOCK.findall(client.get(f"/mods/{slug}").text)
        assert [(path, json.loads(block)) for path, block in found] == [(f"/mods/{slug}", {slug: text})]
    for path in ("/mods", "/", "/mods/nope", "/bosses/hush"):
        assert 'id="page-mods"' not in client.get(path).text
        assert mods_tag(describe(path, data, "isaac.toys"), data) == ""


# ---------------------------------------------------------------- the download


@pytest.mark.parametrize("slug", READY)
def test_the_download_is_the_zip_named_with_its_version(client: TestClient, slug: str) -> None:
    mod = next(m for m in INDEX if m["slug"] == slug)
    answer = client.get(f"/downloads/{slug}.zip")
    assert answer.status_code == 200
    assert answer.headers["content-type"] == "application/zip"
    assert answer.headers["content-disposition"] == f'attachment; filename="{slug}-{mod["version"]}.zip"'
    assert answer.headers["cache-control"] == "no-cache"
    assert answer.headers["x-content-type-options"] == "nosniff"
    assert (
        hashlib.sha256(answer.content).digest() == hashlib.sha256((DATA / "mods" / f"{slug}.zip").read_bytes()).digest()
    )
    with zipfile.ZipFile(io.BytesIO(answer.content)) as zipped:
        assert f"{slug}/metadata.xml" in zipped.namelist()
    # Something that only asks about the file (a link preview, a download manager) gets the same answer, without it.
    asked = client.head(f"/downloads/{slug}.zip")
    assert (asked.status_code, asked.content) == (200, b"")
    assert asked.headers["content-length"] == str(mod["size"])


@pytest.mark.parametrize(
    "path",
    [
        "/downloads/pawn-shop",
        "/downloads/pawn-shop.7z",
        "/downloads/Pawn-Shop.zip",
        "/downloads/.zip",
        "/downloads/nope.zip",
        "/downloads/..%2Fmods%2Fpawn-shop.zip",
        "/downloads/..%2Fmod-index.json",
        "/downloads/",
    ],
)
def test_no_other_address_gives_a_file(client: TestClient, path: str) -> None:
    assert client.get(path).status_code == 404


def test_a_size_is_said_in_whole_kilobytes(data: GameData) -> None:
    assert [mod_file(data, {"size": n}) for n in (28317, 28499, 28500, 499, 1_234_567)] == [
        "28 kB zip",
        "28 kB zip",
        "29 kB zip",
        "0 kB zip",
        "1235 kB zip",
    ]
