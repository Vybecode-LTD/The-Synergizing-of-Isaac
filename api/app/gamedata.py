"""The game data and the synergy rules, server side.

The rules mirror web/src/engine/synergy.ts. `data/tests/parity.json` is produced from this module and
checked by both test suites, so the two cannot drift apart unnoticed.
"""

from __future__ import annotations

import json
import math
import re
from collections.abc import Iterable
from dataclasses import dataclass, field, replace
from functools import cached_property
from pathlib import Path
from typing import Any

RATING_ORDER = {"S": 0, "A": 1, "B": 2, "C": 3, "D": 4}
STAT_LABELS = {
    "damage": "Damage",
    "damageMult": "Damage",
    "tears": "Tears",
    "tearsMult": "Tears",
    "range": "Range",
    "speed": "Speed",
    "shotSpeed": "Shot speed",
    "luck": "Luck",
    "redHearts": "Red hearts",
    "soulHearts": "Soul hearts",
    "blackHearts": "Black hearts",
    "boneHearts": "Bone hearts",
}
# How many neighbours a pickup's page links to on each side of it. Mirrors NEIGHBOURS in browse.ts.
NEIGHBOURS = 3


@dataclass(frozen=True)
class Synergy:
    id: str
    item_ids: tuple[int, ...]
    trinket_ids: tuple[int, ...]
    character_slugs: tuple[str, ...]
    rating: str
    description: str
    # Sent by a visitor and approved by the owner: live from the database, not from data/ (decision 0008).
    community: bool = False

    @property
    def combo(self) -> str:
        return combo_key(self.item_ids, self.trinket_ids, self.character_slugs)

    @property
    def requirements(self) -> int:
        """Separate requirements. A list of alternative characters is one requirement."""
        return len(self.item_ids) + len(self.trinket_ids) + (1 if self.character_slugs else 0)


@dataclass(frozen=True)
class Build:
    character: str | None = None
    items: tuple[int, ...] = ()
    trinkets: tuple[int, ...] = ()

    def canonical(self) -> Build:
        """The same build whatever order it was picked in."""
        return Build(self.character, tuple(sorted(self.items)), tuple(sorted(self.trinkets)))


def _strength(s: Synergy) -> tuple[int, int, str]:
    return (RATING_ORDER[s.rating], -s.requirements, s.id)


def combo_key(items: Iterable[int], trinkets: Iterable[int], characters: Iterable[str]) -> str:
    """One combination, however it was picked: "i:38.118|t:|c:azazel"."""
    return (
        f"i:{'.'.join(str(i) for i in sorted(items))}"
        f"|t:{'.'.join(str(t) for t in sorted(trinkets))}"
        f"|c:{'.'.join(sorted(characters))}"
    )


def pool_slug(name: str) -> str:
    """Mom's Chest -> moms-chest: the address of a pool's page. Mirrors `poolSlug` in browse.ts."""
    return re.sub(r"[^a-z0-9]+", "-", re.sub(r"['\N{RIGHT SINGLE QUOTATION MARK}]", "", name.lower())).strip("-")


def _trim(value: float) -> str:
    """Two decimal places at most, halves rounded up: what trim() in web/src/engine/summary.ts prints."""
    return f"{math.floor(value * 100 + 0.5) / 100:g}"


def stat_texts(record: dict[str, Any]) -> list[str]:
    """ "Tears +0.72", "Damage \N{MULTIPLICATION SIGN}2": one per stat a pickup changes, in a fixed order.
    Mirrors `statLines` in web/src/engine/summary.ts."""
    out = []
    stats = record.get("stats") or {}
    for key, label in STAT_LABELS.items():
        value = stats.get(key)
        if not value:
            continue
        if key.endswith("Mult"):
            out.append(f"{label} \N{MULTIPLICATION SIGN}{_trim(value)}")
        else:
            out.append(f"{label} {'+' if value > 0 else '\N{MINUS SIGN}'}{_trim(abs(value))}")
    return out


def beside(ids: list[int], own: int) -> list[int]:
    """The NEIGHBOURS on each side of `own` in a list, moved along at its ends so the count holds.
    Mirrors `beside` in browse.ts."""
    at = ids.index(own)
    size = 2 * NEIGHBOURS + 1
    start = max(0, min(at - NEIGHBOURS, len(ids) - size))
    return [i for i in ids[start : start + size] if i != own]


def around(ids: list[int], own: int) -> list[int]:
    """The NEIGHBOURS on each side of `own` in a list that runs round from its end to its start, in the list's
    order: every link is returned, at the ends too. All the others where the list is that short. Mirrors
    `around` in web/src/engine/browse.ts."""
    at, size = ids.index(own), len(ids)
    near = {(at + step) % size for step in range(-NEIGHBOURS, NEIGHBOURS + 1)} - {at}
    return [ids[i] for i in sorted(near)]


@dataclass
class GameData:
    items: list[dict[str, Any]]
    trinkets: list[dict[str, Any]]
    characters: list[dict[str, Any]]
    synergies: list[Synergy]
    meta: dict[str, str]
    content: dict[str, Any]
    item_by_id: dict[int, dict[str, Any]] = field(default_factory=dict)
    item_by_slug: dict[str, dict[str, Any]] = field(default_factory=dict)
    trinket_by_id: dict[int, dict[str, Any]] = field(default_factory=dict)
    trinket_by_slug: dict[str, dict[str, Any]] = field(default_factory=dict)
    character_by_slug: dict[str, dict[str, Any]] = field(default_factory=dict)
    transformations: list[dict[str, Any]] = field(default_factory=list)
    # data/achievements.json, by id (dev plans/contracts/unlock-checklist.md).
    achievements: list[dict[str, Any]] = field(default_factory=list)
    achievement_by_id: dict[int, dict[str, Any]] = field(default_factory=dict)
    # Where transformations.json's lists were read: the wiki's address.
    transformations_source: str = ""
    # data/details.json: the game's own description of each pickup (dev plans/contracts/game-descriptions.md).
    details: dict[str, Any] = field(default_factory=dict)
    # data/cards.json (the cards, runes and soul stones) and data/pills.json, in the game's order
    # (dev plans/contracts/cards-runes-pills-pages.md).
    cards: list[dict[str, Any]] = field(default_factory=list)
    pills: list[dict[str, Any]] = field(default_factory=list)
    # data/paths.json: the ten ways a run can end, and data/strategies.json: how to play each of them, and each
    # character, on them (dev plans/contracts/strategies.md).
    paths: list[dict[str, Any]] = field(default_factory=list)
    strategies: dict[str, Any] = field(default_factory=dict)
    # data/guide-index.json: every room, boss and challenge with a page, and data/guides.json: what the page says
    # (dev plans/contracts/guides.md).
    guide_index: dict[str, list[dict[str, Any]]] = field(default_factory=dict)
    guides: dict[str, dict[str, dict[str, Any]]] = field(default_factory=dict)
    # data/mod-index.json: every mod with a page, and data/mods.json: what the page says (dev plans/contracts/mods.md).
    mods: list[dict[str, Any]] = field(default_factory=list)
    mod_texts: dict[str, dict[str, Any]] = field(default_factory=dict)
    # The curated entries by their pickups, sorted, whatever characters they need.
    synergies_by_pieces: dict[tuple[tuple[int, ...], tuple[int, ...]], list[str]] = field(default_factory=dict)

    def __post_init__(self) -> None:
        for s in self.synergies:
            key = (tuple(sorted(s.item_ids)), tuple(sorted(s.trinket_ids)))
            self.synergies_by_pieces.setdefault(key, []).append(s.id)

    def with_community(self, community: list[Synergy]) -> GameData:
        """The same data with the live community synergies added after the curated ones."""
        if not community:
            return self
        return replace(self, synergies=[*self.synergies, *community], synergies_by_pieces={})

    @classmethod
    def load(cls, path: Path) -> GameData:
        def read(name: str) -> Any:
            with (path / name).open(encoding="utf-8") as f:
                return json.load(f)

        items, trinkets, characters = read("items.json"), read("trinkets.json"), read("characters.json")
        transformations = read("transformations.json")
        achievements = read("achievements.json")
        item_by_name = {i["name"]: i["id"] for i in items}
        trinket_by_name = {t["name"]: t["id"] for t in trinkets}
        character_by_name = {c["name"]: c["slug"] for c in characters}
        synergies = [
            Synergy(
                id=r["id"],
                item_ids=tuple(item_by_name[n] for n in r["items"]),
                trinket_ids=tuple(trinket_by_name[n] for n in r["trinkets"]),
                character_slugs=tuple(character_by_name[n] for n in r["characters"]),
                rating=r["rating"],
                description=r["description"],
            )
            for r in read("synergies.json")
        ]
        return cls(
            items=items,
            trinkets=trinkets,
            characters=characters,
            synergies=synergies,
            meta=read("meta.json"),
            content={"about": read("content/about.json"), "pages": read("content/pages.json")},
            item_by_id={i["id"]: i for i in items},
            item_by_slug={i["slug"]: i for i in items},
            trinket_by_id={t["id"]: t for t in trinkets},
            trinket_by_slug={t["slug"]: t for t in trinkets},
            character_by_slug={c["slug"]: c for c in characters},
            transformations=transformations["transformations"],
            transformations_source=transformations["source"],
            achievements=achievements,
            achievement_by_id={a["id"]: a for a in achievements},
            details=read("details.json"),
            cards=read("cards.json"),
            pills=read("pills.json"),
            paths=read("paths.json"),
            strategies=read("strategies.json"),
            guide_index=read("guide-index.json"),
            guides=read("guides.json"),
            mods=read("mod-index.json"),
            mod_texts=read("mods.json"),
        )

    # ------------------------------------------------------------ pools and transformations
    # dev plans/contracts/pool-and-transformation-pages.md; mirrors web/src/engine/browse.ts.

    @cached_property
    def _pools(self) -> list[dict[str, Any]]:
        """Every item pool, in the order pages.json names them: its items in Repentance, highest quality first
        and then by name, and the items Repentance+ adds to it or takes out (from each item's `plus`)."""

        def ordered(records: list[dict[str, Any]]) -> list[int]:
            return [r["id"] for r in sorted(records, key=lambda r: (-r["quality"], r["name"]))]

        out = []
        for pool, name in self.content["pages"]["poolNames"].items():
            out.append(
                {
                    "id": pool,
                    "slug": pool_slug(name),
                    "name": name,
                    "items": ordered([i for i in self.items if pool in i.get("pools", [])]),
                    "plusAdded": ordered([i for i in self.items if pool in i.get("plus", {}).get("poolsAdded", [])]),
                    "plusRemoved": ordered(
                        [i for i in self.items if pool in i.get("plus", {}).get("poolsRemoved", [])]
                    ),
                }
            )
        return out

    @cached_property
    def _main_pools(self) -> list[tuple[str | None, list[int]]]:
        """Every item once, under its main pool (see `related`). Last, by number, the ones no pool holds, with
        any whose main pool has too few of its own to fill a page's list (the Crane Game has one)."""
        placed: set[int] = set()
        groups: list[tuple[str | None, list[int]]] = []
        for pool in self._pools:
            own = [i for i in pool["items"] if i not in placed]
            if len(own) > 2 * NEIGHBOURS:
                groups.append((pool["name"], own))
                placed.update(own)
        return [*groups, (None, [i["id"] for i in self.items if i["id"] not in placed])]

    def pool_list(self) -> list[dict[str, Any]]:
        """Every item pool (`_pools`), worked out once: the items never change while the server runs."""
        return self._pools

    def pool_by_slug(self, slug: str) -> dict[str, Any] | None:
        return next((p for p in self.pool_list() if p["slug"] == slug), None)

    def transformation_by_slug(self, slug: str) -> dict[str, Any] | None:
        return next((t for t in self.transformations if t["id"] == slug), None)

    def transformation_members(self, t: dict[str, Any]) -> list[tuple[str, dict[str, Any], bool]]:
        """(kind, record, Repentance+ only) for every pickup that counts: items, then trinkets, Repentance's
        before Repentance+'s, each group in the file's order."""
        return (
            [("item", self.item_by_id[i], False) for i in t["items"]]
            + [("trinket", self.trinket_by_id[i], False) for i in t["trinkets"]]
            + [("item", self.item_by_id[i], True) for i in t["plusItems"]]
            + [("trinket", self.trinket_by_id[i], True) for i in t["plusTrinkets"]]
        )

    def related(self, kind: str, record: dict[str, Any]) -> tuple[str | None, list[dict[str, Any]]]:
        """(pool name, records): what a pickup's page offers next, so that no page is a dead end and each is
        linked from several others. An item's neighbours, best quality first, among the items with the same
        main pool: the first that holds it, in the order the pages name them, so the links run both ways.
        With no pool, and for a trinket, the ones beside it by number (pool name None).
        Mirrors `related` in browse.ts."""
        if kind == "trinket":
            return None, [self.trinket_by_id[i] for i in beside([t["id"] for t in self.trinkets], record["id"])]
        pool, ids = next(g for g in self._main_pools if record["id"] in g[1])
        return pool, [self.item_by_id[i] for i in beside(ids, record["id"])]

    # ------------------------------------------------------------ cards, runes and pills
    # dev plans/contracts/cards-runes-pills-pages.md; mirrors web/src/engine/browse.ts.

    def pocket_by_slug(self, kind: str, slug: str) -> dict[str, Any] | None:
        """A card, rune or soul stone ("card") or a pill ("pill") by its address."""
        return next((r for r in (self.cards if kind == "card" else self.pills) if r["slug"] == slug), None)

    def card_groups(self) -> list[dict[str, Any]]:
        """The cards by type, in the order pages.json names the types: /cards' sections."""
        types = self.content["pages"]["cardTypes"]
        return [{"type": t, "cards": [c for c in self.cards if c["type"] == t]} for t in types]

    def pocket_related(self, kind: str, record: dict[str, Any]) -> list[dict[str, Any]]:
        """What a card's or pill's page offers next: the ones around it among its type, or among the pills."""
        records = self.pills if kind == "pill" else [c for c in self.cards if c["type"] == record["type"]]
        by_id = {r["id"]: r for r in records}
        return [by_id[i] for i in around([r["id"] for r in records], record["id"])]

    def pocket_lists(self, kind: str, pickup: int) -> list[str]:
        """Which of the two lists has something an item or trinket changes: "cards", "pills", or neither."""
        lists = {"cards": self.cards, "pills": self.pills}
        return [name for name, records in lists.items() if any(pickup in r.get(f"{kind}s", []) for r in records)]

    # ------------------------------------------------------------ strategies
    # dev plans/contracts/strategies.md; mirrors web/src/engine/strategies.ts.

    def path_by_slug(self, slug: str) -> dict[str, Any] | None:
        return next((p for p in self.paths if p["slug"] == slug), None)

    def path_rewards(self, character: dict[str, Any], path: dict[str, Any]) -> list[tuple[str, dict[str, Any]]]:
        """(what it is for, achievement) for each unlock a character earns on a path: "Isaac" and "???" on one
        path, or one for both where the character is tainted. "" where it would only repeat the path's name.
        None where the game gives none."""
        numbers = character["marks"].get(path["slug"], [])
        labels = [path["taintedMark"]] if character["tainted"] and numbers else path["marks"]
        return [
            ("" if label == path["name"] else label, self.achievement_by_id[n])
            for label, n in zip(labels, numbers, strict=False)
        ]

    @cached_property
    def _by_name(self) -> dict[str, dict[str, dict[str, Any]]]:
        lists = {"items": self.items, "trinkets": self.trinkets, "cards": self.cards, "pills": self.pills}
        return {kind: {r["name"]: r for r in records} for kind, records in lists.items()}

    def strategy_pickups(self, record: dict[str, Any]) -> list[tuple[str, dict[str, Any]]]:
        """(list, record) for every pickup a strategy names: its items, trinkets, cards, then pills."""
        return [(kind, known[name]) for kind, known in self._by_name.items() for name in record.get(kind, [])]

    # ------------------------------------------------------------ guides
    # dev plans/contracts/guides.md; mirrors web/src/engine/guides.ts.

    def guide(self, section: str, slug: str) -> dict[str, Any] | None:
        """A room, boss or challenge by its address, or None."""
        return next((g for g in self.guide_index.get(section, []) if g["slug"] == slug), None)

    def guide_groups(self, section: str) -> list[tuple[str, list[dict[str, Any]]]]:
        """(heading, entries) for each group of a section, in the order its page lists them."""
        groups = self.content["pages"]["guideWords"][section]["groups"]
        return [(name, [g for g in self.guide_index[section] if g["group"] == key]) for key, name in groups.items()]

    # ------------------------------------------------------------ mods
    # dev plans/contracts/mods.md; mirrors web/src/engine/mods.ts.

    def mod(self, slug: str) -> dict[str, Any] | None:
        """A mod by its address, or None. One with a `size` has a download; the others are in testing."""
        return next((m for m in self.mods if m["slug"] == slug), None)

    def pool_names(self, record: dict[str, Any]) -> list[str]:
        """The pools an item is found in, by the names the pages show, A to Z."""
        names = self.content["pages"]["poolNames"]
        return sorted((names.get(p, p) for p in record.get("pools", [])), key=str.lower)

    # ------------------------------------------------------------ rules

    def transformation_names(self, record: dict[str, Any]) -> str:
        """What a pickup counts toward, as both sides write it: "Conjoined, Seraphim (Repentance+ only)".

        Mirrors `transformationNames` in web/src/engine/summary.ts."""
        names = {t["id"]: t["name"] for t in self.transformations}
        plus_only = self.content["pages"]["copy"]["repentancePlusOnly"]
        parts = [names.get(t, t) for t in record.get("transformations", [])]
        parts += [plus_only.replace("{name}", names.get(t, t)) for t in record.get("transformationsPlus", [])]
        return ", ".join(parts)

    def detail(self, kind: str, pickup: int) -> dict[str, Any] | None:
        """What the game itself says about an item, trinket, card or pill, or None where it says nothing."""
        found: dict[str, Any] | None = self.details.get(f"{kind}s", {}).get(str(pickup))
        return found

    def detail_texts(self, kind: str, pickup: int) -> list[str]:
        """A detail as plain lines, in the order the pages show it: the lines, each note as "Label: line",
        then "Abyss locust: line" and "Book of Virtues wisp: line". Mirrors `detailTexts` in
        web/src/engine/details.ts."""
        detail = self.detail(kind, pickup)
        if not detail:
            return []
        words = self.content["pages"]["details"]
        out: list[str] = list(detail.get("lines", []))
        for note in detail.get("notes", []):
            out += [f"{note['label']}: {line}" for line in note["lines"]]
        out += [f"{words['abyss']}: {line}" for line in detail.get("abyss", [])]
        out += [f"{words['wisp']}: {line}" for line in detail.get("wisp", [])]
        return out

    def birthright_lines(self, slug: str) -> list[str]:
        """What Birthright does for a character, or nothing. Mirrors `birthrightLines` in details.ts."""
        return list(self.details.get("birthright", {}).get(slug, []))

    def detail_rows(self, part: str) -> list[dict[str, Any]]:
        """Every item that has an Abyss locust ("abyss") or a Book of Virtues wisp ("wisp"), by name, with
        that part's lines: the rows of the two list pages (dev plans/contracts/game-lines-and-lookups.md).
        Mirrors `detailRows` in web/src/engine/details.ts."""
        details = self.details.get("items", {})
        rows: list[dict[str, Any]] = []
        for item in sorted(self.items, key=lambda i: i["name"]):
            lines = details.get(str(item["id"]), {}).get(part)
            if lines:
                rows.append({"id": item["id"], "lines": list(lines)})
        return rows

    def birthright_rows(self) -> list[dict[str, Any]]:
        """What Birthright does for every character, in the roster's order. Mirrors `birthrightRows`."""
        birthright = self.details.get("birthright", {})
        return [
            {"slug": c["slug"], "lines": list(birthright[c["slug"]])}
            for c in self.characters
            if birthright.get(c["slug"])
        ]

    def unlock_groups(self) -> list[dict[str, Any]]:
        """The checklist's groups in order: an achievement sits in the first of characters, items and trinkets it
        unlocks, else in everything else; each group by number. Mirrors `unlockGroups` in web/src/engine/unlocks.ts."""
        order = ("characters", "items", "trinkets", "other")
        groups: dict[str, list[dict[str, Any]]] = {g: [] for g in order}
        for a in sorted(self.achievements, key=lambda a: a["id"]):
            groups[next((g for g in order[:3] if a.get(g)), "other")].append(a)
        return [{"id": g, "achievements": groups[g]} for g in order]

    def unlock_line(self, n: int) -> tuple[str, str]:
        """The Unlock line: how to earn achievement `n` and its number ("Beat Chest with Cain (achievement 75)"),
        or its number alone where the game's files don't say how (dev plans/contracts/unlock-checklist.md).
        Mirrors `unlockLine` in web/src/engine/summary.ts."""
        words = self.content["pages"]["facts"]
        how = self.achievement_by_id.get(n, {}).get("how")
        template = words["unlockHow"] if how else words["unlockUnknown"]
        return words["unlock"], template.replace("{how}", how or "").replace("{n}", str(n))

    def fact_lines(self, record: dict[str, Any]) -> list[tuple[str, str]]:
        """What the game's files say about a pickup beyond its effect (dev plans/contracts/item-facts.md):
        Charge, Devil deal price, Gives, Unlock, In Repentance+ (contracts/repentance-plus-facts.md), each
        only when it applies.

        Mirrors `factLines` in web/src/engine/summary.ts."""
        words = self.content["pages"]["facts"]

        def counted(pair: list[str], n: int) -> str:
            return (pair[0] if n == 1 else pair[1]).replace("{n}", str(n))

        def charge_value(charge: int | str) -> str:
            if charge == "timed":
                return str(words["chargeTimed"])
            if charge == "special":
                return str(words["chargeSpecial"])
            if charge == "varies":
                return str(words["chargeVaries"])
            return counted(words["charges"], int(charge))

        lines: list[tuple[str, str]] = []
        charge = record.get("charge")
        if charge is not None:
            lines.append((words["charge"], charge_value(charge)))
        if record.get("devilPrice") is not None:
            lines.append((words["devilPrice"], counted(words["hearts"], record["devilPrice"])))
        pickups = record.get("pickups", {})
        given = [counted(words[kind], pickups[kind]) for kind in ("bombs", "keys", "coins") if pickups.get(kind)]
        if given:
            lines.append((words["gives"], ", ".join(given)))
        if record.get("unlock") is not None:
            lines.append(self.unlock_line(record["unlock"]))
        plus = record.get("plus")
        if plus:
            pool_names = self.content["pages"]["poolNames"]

            def pools(ids: list[str]) -> str:
                return ", ".join(pool_names.get(p, p) for p in ids)

            parts: list[str] = []
            if "quality" in plus:
                parts.append(words["plusQuality"].replace("{n}", str(plus["quality"])))
            if "charge" in plus:
                text = charge_value(plus["charge"])
                parts.append(words["plusCharge"].replace("{charge}", text[:1].lower() + text[1:]))
            if "devilPrice" in plus:
                parts.append(words["plusDevilPrice"].replace("{hearts}", counted(words["hearts"], plus["devilPrice"])))
            if plus.get("poolsAdded"):
                parts.append(words["plusPoolsAdded"].replace("{pools}", pools(plus["poolsAdded"])))
            if plus.get("poolsRemoved"):
                parts.append(words["plusPoolsRemoved"].replace("{pools}", pools(plus["poolsRemoved"])))
            value = "; ".join(parts)
            lines.append((words["plus"], value[:1].upper() + value[1:]))
        return lines

    def effective_items(self, build: Build) -> set[int]:
        """What the build really has: the picks plus what the character starts with."""
        owned = set(build.items)
        character = self.character_by_slug.get(build.character or "")
        if character:
            owned.update(character.get("startingItems", []))
            if character.get("pocketActive") is not None:
                owned.add(character["pocketActive"])
        return owned

    def _gap(self, s: Synergy, build: Build, items: set[int], trinkets: set[int]) -> tuple[list[int], list[int], bool]:
        missing_items = [i for i in s.item_ids if i not in items]
        missing_trinkets = [t for t in s.trinket_ids if t not in trinkets]
        character_ok = not s.character_slugs or (build.character is not None and build.character in s.character_slugs)
        return missing_items, missing_trinkets, character_ok

    def find_synergies(self, build: Build) -> list[Synergy]:
        items, trinkets = self.effective_items(build), set(build.trinkets)
        out = []
        for s in self.synergies:
            missing_items, missing_trinkets, character_ok = self._gap(s, build, items, trinkets)
            if not missing_items and not missing_trinkets and character_ok:
                out.append(s)
        return sorted(out, key=_strength)

    def awaiting_character(self, build: Build) -> list[Synergy]:
        if build.character is not None:
            return []
        items, trinkets = self.effective_items(build), set(build.trinkets)
        out = []
        for s in self.synergies:
            missing_items, missing_trinkets, _ = self._gap(s, build, items, trinkets)
            if s.character_slugs and not missing_items and not missing_trinkets:
                out.append(s)
        return sorted(out, key=_strength)

    def suggest_additions(self, build: Build) -> list[tuple[str, int, str, list[Synergy]]]:
        """(kind, id, best rating, completes), strongest first. See suggestAdditions in synergy.ts."""
        items, trinkets = self.effective_items(build), set(build.trinkets)
        found: dict[tuple[str, int], list[Synergy]] = {}
        for s in self.synergies:
            missing_items, missing_trinkets, character_ok = self._gap(s, build, items, trinkets)
            if not character_ok or len(missing_items) + len(missing_trinkets) != 1:
                continue
            held = len(s.item_ids) + len(s.trinket_ids) - 1
            if held == 0 and not s.character_slugs:
                continue
            key = ("item", missing_items[0]) if missing_items else ("trinket", missing_trinkets[0])
            found.setdefault(key, []).append(s)
        out = []
        for (kind, pickup), completes in found.items():
            completes.sort(key=_strength)
            best = min((c.rating for c in completes), key=RATING_ORDER.__getitem__)
            out.append((kind, pickup, best, completes))
        out.sort(key=lambda s: (RATING_ORDER[s[2]], -len(s[3]), s[1]))
        return out

    def synergies_for(self, kind: str, key: int | str) -> list[Synergy]:
        if kind == "item":
            out = [s for s in self.synergies if key in s.item_ids]
        elif kind == "trinket":
            out = [s for s in self.synergies if key in s.trinket_ids]
        else:
            out = [s for s in self.synergies if key in s.character_slugs]
        return sorted(out, key=_strength)

    # ------------------------------------------------------------ names

    def piece_names(self, s: Synergy) -> list[str]:
        return [self.item_by_id[i]["name"] for i in s.item_ids] + [self.trinket_by_id[t]["name"] for t in s.trinket_ids]

    def character_names(self, s: Synergy) -> list[str]:
        return [self.character_by_slug[c]["name"] for c in s.character_slugs]

    def top_partners(self, kind: str, key: int | str, limit: int = 3) -> list[str]:
        """Names of the other pieces in this subject's strongest synergies, without repeats."""
        own = (
            self.item_by_id[key]["name"]  # type: ignore[index]
            if kind == "item"
            else self.trinket_by_id[key]["name"]  # type: ignore[index]
            if kind == "trinket"
            else None
        )
        names: list[str] = []
        for s in self.synergies_for(kind, key):
            partners = [n for n in self.piece_names(s) if n != own]
            if kind != "character":
                partners += self.character_names(s)
            for name in partners:
                if name not in names:
                    names.append(name)
                if len(names) == limit:
                    return names
        return names
