"""Writes data/tests/parity.json: what the server computes for a fixed set of pages and builds.

    python -m app.parity          # rewrite the snapshot
    python -m app.parity --check  # exit 1 if it is out of date

The web app's test suite computes the same things in TypeScript and compares them to this file, so the
browser and the server cannot disagree about a title, a description or which synergies a build has.
"""

from __future__ import annotations

import json
import sys
from typing import Any

from .gamedata import Build, GameData
from .pages import describe
from .server_copy import mod_file
from .settings import Settings

DOMAIN = "isaac.toys"

PATHS = [
    "/",
    "/items",
    "/items/brimstone",
    "/items/the-sad-onion",
    "/items/odd-mushroom-thick",
    "/items/broken-shovel-second-piece",
    "/trinkets",
    "/trinkets/cancer",
    "/trinkets/swallowed-penny",
    "/trinkets/petrified-poop",
    "/trinkets/store-credit",
    "/items/pyro",
    "/items/the-battery",
    "/items/1up",
    "/items/abel",
    "/characters",
    "/characters/azazel",
    "/characters/tainted-lost",
    "/characters/tainted-cain",
    "/characters/apollyon",
    "/synergies",
    "/pools",
    "/pools/devil-room",
    "/pools/moms-chest",
    "/transformations",
    "/transformations/guppy",
    "/transformations/necromancer",
    "/transformations/stompy",
    "/cards",
    "/cards/the-fool",
    "/cards/justice-reversed",
    "/cards/hagalaz",
    "/cards/question-mark-card",
    "/cards/soul-of-jacob-and-esau",
    "/pills",
    "/pills/question-marks",
    "/pills/range-down",
    "/pills/experimental-pill",
    "/pills/somethings-wrong",
    "/unlocks",
    "/abyss-locusts",
    "/book-of-virtues-wisps",
    "/birthright",
    "/strategies",
    "/strategies/azazel",
    "/strategies/jacob-and-esau",
    "/strategies/tainted-blue-baby",
    "/strategies/moms-heart",
    "/strategies/cathedral-and-chest",
    "/strategies/greed-mode",
    "/rooms",
    "/rooms/sacrifice-room",
    "/rooms/boss-challenge-room",
    "/rooms/curses",
    "/bosses",
    "/bosses/monstro",
    "/bosses/the-duke-of-flies",
    "/bosses/hush",
    "/challenges",
    "/challenges/pitch-black",
    "/challenges/when-life-gives-you-lemons",
    "/mods",
    "/mods/pawn-shop",
    "/mods/loan-shark",
    "/mods/Pawn-Shop",
    "/mods/pawn-shop/x",
    "/about",
    "/admin",
    "/pools/devil",
    "/Cards",
    "/cards/the-fool/x",
    "/pills/hagalaz",
    "/runes",
    "/transformations/Guppy",
    "/Birthright",
    "/birthright/isaac",
    "/Strategies",
    "/strategies/azazel/mother",
    "/strategies/the-void",
    "/Rooms",
    "/rooms/room",
    "/bosses/monstro/ii",
    "/challenges/1",
    "/items/no-such-item",
    "/nowhere/at/all",
]

BUILDS: list[dict[str, Any]] = [
    {"character": None, "items": [], "trinkets": []},
    {"character": None, "items": [118], "trinkets": []},
    {"character": None, "items": [118, 38], "trinkets": []},
    {"character": "azazel", "items": [118, 38, 68, 114], "trinkets": [39]},
    {"character": "lilith", "items": [247], "trinkets": []},
    {"character": None, "items": [619], "trinkets": []},
    {"character": "bethany", "items": [619], "trinkets": []},
    {"character": None, "items": [], "trinkets": [39]},
    {"character": "tainted-cain", "items": [114, 168, 52, 149, 169], "trinkets": [39, 1]},
]

# Pickups whose "Counts toward" line both sides must write the same way (decision 0006): Repentance only,
# Repentance+ only, both at once, one dropped (Guardian Angel), and the trinkets that count.
PICKUPS: list[tuple[str, int]] = [
    ("item", 118),  # Brimstone: Leviathan
    ("item", 148),  # Infestation: Beelzebub in Repentance+ only
    ("item", 390),  # Seraphim: Conjoined, and Seraphim in Repentance+ only
    ("item", 9),  # Skatole: Beelzebub and Oh Crap
    ("item", 35),  # The Necronomicon: Bookworm, and Necromancer in Repentance+ only
    ("item", 302),  # Leo: Stompy
    ("item", 112),  # Guardian Angel: Conjoined only (it stopped counting toward Seraphim in Repentance)
    ("trinket", 169),  # Kid's Drawing: Guppy
    ("trinket", 71),  # Bob's Bladder: Bob in Repentance+ only
]

# Pickups whose facts from the game's files both sides must write the same way (contracts/item-facts.md).
FACTS: list[tuple[str, int]] = [
    ("item", 105),  # The D6: 6 charges, unlock
    ("item", 164),  # The Candle: recharges over time
    ("item", 323),  # Isaac's Tears: charges its own way
    ("item", 489),  # D infinity: changes with each use (the file says 2; the wiki says variable)
    ("item", 118),  # Brimstone: 2 heart containers
    ("item", 8),  # Brother Bobby: a familiar, 1 heart container
    ("item", 106),  # Mr. Mega: 5 bombs, unlock
    ("item", 17),  # Skeleton Key: 99 keys
    ("item", 1),  # The Sad Onion: nothing to say
    ("trinket", 1),  # Swallowed Penny: unlock
    ("trinket", 106),  # Lost Cork: nothing to say
    # What Repentance+ changes (contracts/repentance-plus-facts.md); Brother Bobby above leaves the Devil Room.
    ("item", 265),  # Dry Baby: devil deal price, joins the Devil Room
    ("item", 477),  # Void: quality and charge
    ("item", 606),  # Ocular Rift: quality and devil deal price
    ("item", 177),  # Portable Slot: leaves two pools
    ("item", 111),  # The Bean: a timed charge opens the line, with a capital
    ("item", 421),  # Kidney Bean: the same words in lower case after its quality
]


# Pickups whose "What the game says" both sides must write the same way (contracts/game-descriptions.md).
DETAILS: list[tuple[str, int]] = [
    ("item", 2),  # The Inner Eye: a line, "With another copy", an Abyss locust
    ("item", 1),  # The Sad Onion: the locust alone
    ("item", 105),  # The D6: a locust and a wisp
    ("item", 135),  # IV Bag: "As Keeper or Tainted Keeper"
    ("item", 63),  # The Battery: "With Jacob's Ladder and 120 Volt"
    ("item", 619),  # Birthright: a note per character
    ("item", 706),  # Abyss: its own locust line
    ("item", 713),  # Sumptorium: a wisp line that needs a character
    ("trinket", 23),  # Missing Poster: golden and Mom's Box
    ("trinket", 48),  # Black Lipstick: three steps
    ("trinket", 27),  # a trinket the game's file has no entry for
    ("card", 15),  # XIV - Temperance: Tarot Cloth, Greed Mode, both
    ("card", 64),  # VIII - Justice?: Tarot Cloth and The Left Hand
    ("pill", 11),  # Range Down: a horse pill, False PHD, both
    ("pill", 49),  # Experimental Pill: "With PhD" is what is left of its lines
]
BIRTHRIGHT = ["isaac", "judas", "jacob-and-esau", "tainted-lazarus", "tainted-forgotten"]


# Characters whose Unlock line both sides must write the same way (contracts/unlock-checklist.md): none for
# Isaac; a condition from the game's files (Magdalene, Azazel); one from the wiki (The Lost, Bethany, Tainted Lost).
CHARACTER_UNLOCKS = ["isaac", "magdalene", "azazel", "the-lost", "bethany", "tainted-lost"]


# Pickups whose "More ... items" both sides must fill the same way: both ends and the middle of a pool's list,
# an item no pool holds, and the ends and middle of the trinkets.
RELATED: list[tuple[str, int]] = [
    ("item", 118),
    ("item", 1),
    ("item", 90),  # the Crane Game's only one of its own: too few to fill a list
    ("item", 105),
    ("item", 477),
    ("item", 550),
    ("item", 668),
    ("trinket", 1),
    ("trinket", 10),
    ("trinket", 189),
]


# Cards and pills whose "More tarot cards" both sides must fill the same way: the start, middle and end of a
# type, the type with too few to fill it, and the pills' two ends. Then pickups that link a list, or neither.
POCKET_RELATED: list[tuple[str, int]] = [
    ("card", 1),
    ("card", 10),
    ("card", 22),
    ("card", 32),
    ("card", 49),
    ("card", 97),
    ("pill", 0),
    ("pill", 49),
]
POCKET_LISTS: list[tuple[str, int]] = [
    ("item", 451),
    ("item", 348),
    ("item", 75),
    ("item", 118),
    ("trinket", 61),
    ("trinket", 63),
    ("trinket", 1),
]


# Characters whose unlocks on every path both sides must name the same way (contracts/strategies.md): one per
# mark, the character whose first mark the sources word differently, and a tainted one, who earns fewer.
REWARDS = ["isaac", "keeper", "tainted-isaac"]


def strategy_rewards(data: GameData, slug: str) -> dict[str, Any]:
    character = data.character_by_slug[slug]
    return {
        "slug": slug,
        "paths": {p["slug"]: [[label, a["id"]] for label, a in data.path_rewards(character, p)] for p in data.paths},
    }


def strategy_pickups(data: GameData) -> dict[str, list[str]]:
    """The addresses each path's "What helps" links, in order."""
    return {
        slug: [f"/{kind}/{r['slug']}" for kind, r in data.strategy_pickups(entry)]
        for slug, entry in data.strategies["paths"].items()
    }


def guide_pickups(data: GameData) -> dict[str, list[str]]:
    """The addresses each guide's "What helps" links, in order."""
    return {
        f"/{section}/{slug}": [f"/{kind}/{r['slug']}" for kind, r in data.strategy_pickups(guide)]
        for section, guides in data.guides.items()
        for slug, guide in guides.items()
    }


def pocket_related(data: GameData, kind: str, n: int) -> dict[str, Any]:
    record = next(r for r in (data.cards if kind == "card" else data.pills) if r["id"] == n)
    return {"kind": kind, "id": n, "ids": [r["id"] for r in data.pocket_related(kind, record)]}


def related(data: GameData, kind: str, pickup: int) -> dict[str, Any]:
    pool, records = data.related(kind, (data.item_by_id if kind == "item" else data.trinket_by_id)[pickup])
    return {"kind": kind, "id": pickup, "pool": pool, "ids": [r["id"] for r in records]}


def character_unlock(data: GameData, slug: str) -> list[str] | None:
    unlock = data.character_by_slug[slug].get("unlock")
    return None if unlock is None else list(data.unlock_line(unlock))


def snapshot(data: GameData) -> dict[str, Any]:
    pages = []
    for path in PATHS:
        page = describe(path, data, DOMAIN)
        pages.append(
            {
                "path": path,
                "kind": page.kind,
                "title": page.title,
                "description": page.description,
                "h1": page.h1,
                "lede": page.lede,
                "answer": page.answer,
            }
        )
    builds = []
    for raw in BUILDS:
        build = Build(character=raw["character"], items=tuple(raw["items"]), trinkets=tuple(raw["trinkets"]))
        builds.append(
            {
                "build": raw,
                "matched": [s.id for s in data.find_synergies(build)],
                "awaitingCharacter": [s.id for s in data.awaiting_character(build)],
                "suggestions": [
                    {"kind": kind, "id": pickup, "best": best, "completes": [s.id for s in completes]}
                    for kind, pickup, best, completes in data.suggest_additions(build)
                ],
            }
        )
    lookup = {"item": data.item_by_id, "trinket": data.trinket_by_id}
    counts_toward = [
        {"kind": kind, "id": pickup, "names": data.transformation_names(lookup[kind][pickup])}
        for kind, pickup in PICKUPS
    ]
    facts = [
        {"kind": kind, "id": pickup, "lines": [list(line) for line in data.fact_lines(lookup[kind][pickup])]}
        for kind, pickup in FACTS
    ]
    # Every pool's address and lists, and every transformation's members: browse.ts must agree on each.
    pools = [{k: p[k] for k in ("id", "slug", "name", "items", "plusAdded", "plusRemoved")} for p in data.pool_list()]
    members = [
        {"id": t["id"], "members": [[kind, r["id"], plus] for kind, r, plus in data.transformation_members(t)]}
        for t in data.transformations
    ]
    return {
        "domain": DOMAIN,
        "pages": pages,
        "builds": builds,
        "countsToward": counts_toward,
        "facts": facts,
        "pools": pools,
        "transformationMembers": members,
        "unlockGroups": [
            {"id": g["id"], "achievements": [a["id"] for a in g["achievements"]]} for g in data.unlock_groups()
        ],
        "related": [related(data, kind, pickup) for kind, pickup in RELATED],
        "characterUnlocks": [{"slug": slug, "line": character_unlock(data, slug)} for slug in CHARACTER_UNLOCKS],
        "details": [{"kind": kind, "id": pickup, "lines": data.detail_texts(kind, pickup)} for kind, pickup in DETAILS],
        "birthright": [{"slug": slug, "lines": data.birthright_lines(slug)} for slug in BIRTHRIGHT],
        # The list pages' rows, in order. The lines are details.json's own on both sides, so the ids say it all.
        "detailRows": {part: [row["id"] for row in data.detail_rows(part)] for part in ("abyss", "wisp")},
        "birthrightRows": [row["slug"] for row in data.birthright_rows()],
        "cardGroups": [{"type": g["type"], "cards": [c["id"] for c in g["cards"]]} for g in data.card_groups()],
        "pocketRelated": [pocket_related(data, kind, n) for kind, n in POCKET_RELATED],
        "pocketLists": [{"kind": kind, "id": n, "lists": data.pocket_lists(kind, n)} for kind, n in POCKET_LISTS],
        "strategyRewards": [strategy_rewards(data, slug) for slug in REWARDS],
        "strategyPickups": strategy_pickups(data),
        "guidePickups": guide_pickups(data),
        "modFiles": {m["slug"]: mod_file(data, m) for m in data.mods if "size" in m},
    }


def main() -> int:
    settings = Settings.from_env()
    target = settings.data_path / "tests" / "parity.json"
    text = json.dumps(snapshot(GameData.load(settings.data_path)), ensure_ascii=False, indent=1) + "\n"
    if "--check" in sys.argv:
        current = target.read_text(encoding="utf-8") if target.exists() else ""
        if current != text:
            print("data/tests/parity.json is out of date: run `python -m app.parity` in api/")
            return 1
        print("parity snapshot is current")
        return 0
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(text, encoding="utf-8", newline="\n")
    print(f"wrote {target}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
