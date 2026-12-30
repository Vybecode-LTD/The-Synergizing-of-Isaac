"""What each public page is called and says about itself.

Fills the templates in data/content/pages.json. web/src/seo.ts does the same in the browser; both are
checked against data/tests/parity.json.
"""

from __future__ import annotations

import datetime
import re
from dataclasses import dataclass
from typing import Any

from .gamedata import GameData, stat_texts

GAME = "The Binding of Isaac: Repentance"
TITLE_LIMIT = 60
DESCRIPTION_LIMIT = 160


def fill(template: str, values: dict[str, Any]) -> str:
    return re.sub(r"\{(\w+)\}", lambda m: str(values.get(m.group(1), m.group(0))), template)


def fit_title(titles: list[str], values: dict[str, Any]) -> str:
    """The first title that fits the limit, or the last (shortest) one."""
    filled = [fill(t, values) for t in titles]
    return next((t for t in filled if len(t) <= TITLE_LIMIT), filled[-1])


def clamp(text: str, limit: int = DESCRIPTION_LIMIT) -> str:
    """Cut at a word boundary and mark the cut."""
    if len(text) <= limit:
        return text
    cut = text[: limit - 1]
    if " " in cut:
        cut = cut[: cut.rindex(" ")]
    return cut.rstrip(" ,;:.") + "\N{HORIZONTAL ELLIPSIS}"


def join_names(names: list[str]) -> str:
    if len(names) <= 1:
        return "".join(names)
    return ", ".join(names[:-1]) + " and " + names[-1]


def long_date(iso: str) -> str:
    d = datetime.date.fromisoformat(iso)
    return f"{d.day} {d:%B} {d.year}"


@dataclass(frozen=True)
class Page:
    # home | items | item | trinkets | trinket | characters | character | synergies | pools | pool |
    # transformations | transformation | cards | card | pills | pill | unlocks | abyssLocusts | virtuesWisps |
    # birthright | strategies | strategy (a character's) | path | rooms | room | bosses | boss | challenges |
    # challenge | mods | mod | about | admin | notFound
    kind: str
    path: str
    title: str
    description: str
    h1: str
    lede: str
    answer: str = ""
    subject: Any = None  # the item, trinket, character, pool, transformation, card, pill, path, guide or mod record

    @property
    def found(self) -> bool:
        return self.kind != "notFound"

    @property
    def indexable(self) -> bool:
        """Whether search engines may list it: every page that exists, except the owner's inbox."""
        return self.found and self.kind != "admin"


def site_values(data: GameData, domain: str) -> dict[str, Any]:
    return {
        "domain": domain,
        "game": GAME,
        "items": len(data.items),
        "trinkets": len(data.trinkets),
        "characters": len(data.characters),
        "synergies": len(data.synergies),
        "pools": len(data.content["pages"]["poolNames"]),
        "transformations": len(data.transformations),
        "cards": len(data.cards),
        "pills": len(data.pills),
        "routes": len(data.paths),
        "challenges": len(data.guide_index["challenges"]),
        "achievements": len(data.achievements),
        "achievementsBase": sum(1 for a in data.achievements if not a.get("plus")),
        "achievementsHow": sum(1 for a in data.achievements if a.get("how")),
        "updated": long_date(data.meta["updated"]),
    }


def _subject_values(data: GameData, kind: str, record: dict[str, Any]) -> dict[str, Any]:
    key = record["slug"] if kind == "character" else record["id"]
    count = len(data.synergies_for(kind, key))
    top = data.top_partners(kind, key)
    fallbacks = data.content["pages"]["fallbacks"]
    words = data.content["pages"]["meta"]
    # An item with no words of its own is all numbers: "Tears +0.72" says what it does.
    effect = (
        (record.get("effect") or "").rstrip(".") or ", ".join(stat_texts(record)) or fallbacks.get(f"{kind}Effect", "")
    )
    pools = data.pool_names(record)
    start = [data.item_by_id[i]["name"] for i in starting_items(record)]
    return {
        "name": record["name"],
        "effect": effect,
        "quality": record.get("quality", ""),
        "n": count,
        "synergyWord": "synergy" if count == 1 else "synergies",
        "isAre": "is" if len(top) == 1 else "are",
        "top": join_names(top),
        "itemKind": words["itemKind"].get(record.get("type", ""), ""),
        "poolsText": fill(words["pools"][0 if len(pools) == 1 else 1], {"pools": join_names(pools)}) if pools else "",
        "startsWith": fill(words["startsWith"], {"items": join_names(start)}) if start else "",
        "unlockText": _unlock_text(data, record),
    }


def _unlock_text(data: GameData, record: dict[str, Any]) -> str:
    """How to unlock it, for a description: only where the game's files explain it, since "Achievement 476"
    alone helps nobody in a search result."""
    if not data.achievement_by_id.get(record.get("unlock", 0), {}).get("how"):
        return ""
    label, value = data.unlock_line(record["unlock"])
    return fill(data.content["pages"]["meta"]["unlock"], {"label": label, "value": value})


def _pocket_values(data: GameData, record: dict[str, Any]) -> dict[str, Any]:
    """A card's or pill's page (dev plans/contracts/cards-runes-pills-pages.md). The game's lines are not in it:
    the browser fills the same words before it has them."""
    pages = data.content["pages"]
    words = pages["meta"]
    type_words = pages["cardTypes"].get(record.get("type", ""), {"one": "", "title": ""})
    reverse = record.get("type") == "tarot_reverse"
    names = [r["name"] for _, r in works_with(data, record)]
    return {
        "name": record["name"],
        # "0 - The Fool" and "0 - The Fool?" are two cards: a title says which.
        "titleName": fill(words["reversed"], {"name": record["name"]}) if reverse else record["name"],
        "typeTitle": type_words["title"],
        "typeLower": type_words["one"].lower(),
        "changesText": fill(words["changes"], {"names": join_names(names)}) if names else "",
        "unlockText": _unlock_text(data, record),
    }


def works_with(data: GameData, record: dict[str, Any]) -> list[tuple[str, dict[str, Any]]]:
    """(kind, record) for each item, then each trinket, that a card's or pill's own lines name."""
    return [("item", data.item_by_id[i]) for i in record.get("items", [])] + [
        ("trinket", data.trinket_by_id[t]) for t in record.get("trinkets", [])
    ]


def starting_items(character: dict[str, Any]) -> list[int]:
    """What a character's page lists under "Starts with": the table's items, then the pocket active."""
    pocket = character.get("pocketActive")
    return [*character.get("startingItems", []), *([] if pocket is None else [pocket])]


def _pool_values(pool: dict[str, Any]) -> dict[str, Any]:
    return {"name": pool["name"], "n": len(pool["items"])}


def transformation_count(t: dict[str, Any]) -> tuple[int, bool]:
    """How many pickups its page lists, and whether only Repentance+ counts it (Necromancer: its page counts
    what Repentance+ counts). Mirrors `transformationCount` in web/src/engine/browse.ts."""
    counted = len(t["items"]) + len(t["trinkets"])
    return (counted, False) if counted else (len(t["plusItems"]) + len(t["plusTrinkets"]), True)


def transformation_needs(data: GameData, t: dict[str, Any], key: str) -> str:
    """ "Any 3 of 8", or, when the list is shorter than what it needs (Stompy: 2 items, and pills make up the
    rest), "3 in all, from 2 and more". `key` is transformationNeeds or transformationChoose."""
    n, _ = transformation_count(t)
    copy = data.content["pages"]["copy"]
    return fill(copy[key + ("More" if n < t["needs"] else "")], {"needs": t["needs"], "n": n})


def _transformation_values(data: GameData, t: dict[str, Any]) -> dict[str, Any]:
    n, plus_only = transformation_count(t)
    needs = transformation_needs(data, t, "transformationNeeds")
    return {
        "name": t["name"],
        "needs": t["needs"],
        "n": n,
        "versionLead": data.content["pages"]["copy"]["plusOnlyTag"] + ". " if plus_only else "",
        "needsText": needs[:1].lower() + needs[1:],
        "choose": transformation_needs(data, t, "transformationChoose"),
    }


def _page(
    data: GameData,
    domain: str,
    kind: str,
    path: str,
    record: dict[str, Any] | None = None,
    extra: dict[str, Any] | None = None,
) -> Page:
    """`record` is an item, trinket or character, whose synergies the page answers for; `extra` fills a pool's,
    a transformation's, a card's or a pill's page, which has no synergy answer."""
    template = data.content["pages"][kind]
    values = site_values(data, domain)
    answer = ""
    titles, description = template["titles"], template["description"]
    if extra is not None:
        values.update(extra)
    elif record is not None:
        values.update(_subject_values(data, kind, record))
        answer = fill(template["answer"] if values["n"] else template["answerNone"], values)
        if not values["n"]:
            titles, description = template["titlesNone"], template["descriptionNone"]
    return Page(
        kind=kind,
        path=path,
        title=fit_title(titles, values),
        description=clamp(fill(description, values)),
        h1=fill(template["h1"], values),
        lede=fill(template["lede"], values),
        answer=answer,
        subject=record,
    )


# The three list pages made of the game's own lines (dev plans/contracts/game-lines-and-lookups.md): every
# Abyss locust, every Book of Virtues wisp, Birthright for every character. Kind to address.
LOOKUPS = {
    "abyssLocusts": "/abyss-locusts",
    "virtuesWisps": "/book-of-virtues-wisps",
    "birthright": "/birthright",
}

LISTS = {
    "/items": "items",
    "/trinkets": "trinkets",
    "/characters": "characters",
    "/synergies": "synergies",
    "/pools": "pools",
    "/transformations": "transformations",
    "/cards": "cards",
    "/pills": "pills",
    "/unlocks": "unlocks",
    **{path: kind for kind, path in LOOKUPS.items()},
    "/strategies": "strategies",
    "/rooms": "rooms",
    "/bosses": "bosses",
    "/challenges": "challenges",
    "/mods": "mods",
    "/about": "about",
    # The owner's inbox. A page like the others, but never indexed and never in the sitemap.
    "/admin": "admin",
}
DETAILS = {"items": "item", "trinkets": "trinket", "characters": "character"}
# The cards, runes and soul stones, and the pills.
POCKET = {"cards": "card", "pills": "pill"}
# The guides: rooms, bosses and challenges (dev plans/contracts/guides.md).
GUIDES = {"rooms": "room", "bosses": "boss", "challenges": "challenge"}


def describe(path: str, data: GameData, domain: str) -> Page:
    """The page at a path. An address the site does not have gets the notFound page, never a guess."""
    clean = path.rstrip("/") or "/"
    if clean == "/":
        return _page(data, domain, "home", "/")
    if clean in LISTS:
        return _page(data, domain, LISTS[clean], clean)
    parts = clean.strip("/").split("/")
    if len(parts) == 2 and parts[0] in DETAILS:
        kind = DETAILS[parts[0]]
        table = {"item": data.item_by_slug, "trinket": data.trinket_by_slug, "character": data.character_by_slug}[kind]
        record = table.get(parts[1])
        if record is not None:
            return _page(data, domain, kind, clean, record)
    if len(parts) == 2 and parts[0] == "pools" and (pool := data.pool_by_slug(parts[1])) is not None:
        return _page(data, domain, "pool", clean, pool, _pool_values(pool))
    if len(parts) == 2 and parts[0] == "transformations":
        t = data.transformation_by_slug(parts[1])
        if t is not None:
            return _page(data, domain, "transformation", clean, t, _transformation_values(data, t))
    if len(parts) == 2 and parts[0] in POCKET:
        kind = POCKET[parts[0]]
        record = data.pocket_by_slug(kind, parts[1])
        if record is not None:
            return _page(data, domain, kind, clean, record, _pocket_values(data, record))
    # A character's strategy and a path's share one address family: `validate` keeps their names apart.
    if len(parts) == 2 and parts[0] == "strategies":
        if (character := data.character_by_slug.get(parts[1])) is not None:
            return _page(data, domain, "strategy", clean, character, {"name": character["name"]})
        if (route := data.path_by_slug(parts[1])) is not None:
            return _page(data, domain, "path", clean, route, {"beat": route["beat"]})
    if len(parts) == 2 and parts[0] in GUIDES and (entry := data.guide(parts[0], parts[1])) is not None:
        return _page(
            data, domain, GUIDES[parts[0]], clean, entry, {k: entry.get(k, "") for k in ("name", "note", "number")}
        )
    if len(parts) == 2 and parts[0] == "mods" and (mod := data.mod(parts[1])) is not None:
        status = data.content["pages"]["modWords"]["status"]["ready" if "size" in mod else "testing"]
        return _page(data, domain, "mod", clean, mod, {"name": mod["name"], "note": mod["note"], "status": status})
    return _page(data, domain, "notFound", clean)


def all_paths(data: GameData) -> list[str]:
    """Every public URL, for the sitemap."""
    return (
        ["/", "/items", "/trinkets", "/characters", "/synergies", "/pools", "/transformations"]
        + ["/cards", "/pills", "/unlocks"]
        + list(LOOKUPS.values())
        + ["/strategies", "/rooms", "/bosses", "/challenges", "/mods", "/about"]
        + [f"/items/{i['slug']}" for i in data.items]
        + [f"/trinkets/{t['slug']}" for t in data.trinkets]
        + [f"/characters/{c['slug']}" for c in data.characters]
        + [f"/pools/{p['slug']}" for p in data.pool_list()]
        + [f"/transformations/{t['id']}" for t in data.transformations]
        + [f"/cards/{c['slug']}" for c in data.cards]
        + [f"/pills/{pill['slug']}" for pill in data.pills]
        + [f"/strategies/{route['slug']}" for route in data.paths]
        + [f"/strategies/{c['slug']}" for c in data.characters]
        + [f"/{section}/{g['slug']}" for section in GUIDES for g in data.guide_index[section]]
        + [f"/mods/{mod['slug']}" for mod in data.mods]
    )
