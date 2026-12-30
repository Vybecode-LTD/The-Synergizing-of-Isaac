"""Real HTML for crawlers: the words of each page, its head tags, its JSON-LD, and the site-wide files.

AI crawlers do not run JavaScript, so the single-page app's empty shell tells them nothing. The API writes a
plain copy of each public page into the shell; React replaces it on its first render. Both read the same
data and the same templates (data/content/), so they describe the same thing.
"""

from __future__ import annotations

import json
from html import escape
from typing import Any
from urllib.parse import quote

from .gamedata import GameData, Synergy, pool_slug, stat_texts
from .pages import (
    GUIDES,
    LOOKUPS,
    POCKET,
    Page,
    all_paths,
    describe,
    fill,
    join_names,
    long_date,
    site_values,
    starting_items,
    transformation_count,
    transformation_needs,
    works_with,
)

RATING_MEANING = {
    "S": "run-defining",
    "A": "strong",
    "B": "good",
    "C": "minor",
    "D": "avoid: these work against each other",
}
# Every crawler may read the pages ("*" already says so); these are named so that nobody has to wonder. The
# tokens are the ones OpenAI, Anthropic and Perplexity publish (read 2026-12-16), and anthropic-ai, an old one.
AI_CRAWLERS = (
    "GPTBot",
    "OAI-SearchBot",
    "ChatGPT-User",
    "PerplexityBot",
    "Perplexity-User",
    "Google-Extended",
    "ClaudeBot",
    "Claude-SearchBot",
    "Claude-User",
    "anthropic-ai",
)
# Who makes the site, as the footer credits them (decision 0007).
MAKER = {"@type": "Organization", "name": "CarbonDSP", "url": "https://carbondsp.com/"}


def _a(href: str, text: str) -> str:
    return f'<a href="{escape(href, quote=True)}">{escape(text)}</a>'


def _pieces(data: GameData, s: Synergy) -> str:
    """ "Brimstone + Tammy's Head", each a link to its own page."""
    pieces = [_a(f"/items/{data.item_by_id[i]['slug']}", data.item_by_id[i]["name"]) for i in s.item_ids]
    pieces += [_a(f"/trinkets/{data.trinket_by_id[t]['slug']}", data.trinket_by_id[t]["name"]) for t in s.trinket_ids]
    return " + ".join(pieces)


def _synergy(data: GameData, s: Synergy) -> str:
    """No "Open in builder" link here: every /?i=... address is a copy of "/", and the request log showed
    almost three visits to them for each one to "/" (dev plans/seo-2026-12-16.md).
    The app has the link, marked nofollow."""
    out = [f"<h3>{_pieces(data, s)}</h3>"]
    if s.character_slugs:
        who = [_a(f"/characters/{c}", data.character_by_slug[c]["name"]) for c in s.character_slugs]
        out.append(f"<p>as {', '.join(who)}</p>")
    tier = f"{escape(s.rating)} tier, {escape(RATING_MEANING[s.rating])}."
    out.append(f"<p>{tier} Sent in by a visitor and approved.</p>" if s.community else f"<p>{tier}</p>")
    out.append(f"<p>{escape(s.description)}</p>")
    return "<article>" + "".join(out) + "</article>"


def _synergy_section(data: GameData, page: Page, heading: str, synergies: list[Synergy]) -> str:
    return f"<h2>{escape(heading)}</h2><p>{escape(page.answer)}</p>" + "".join(_synergy(data, s) for s in synergies)


def _count_heading(count: int, tail: str, none: str) -> str:
    return none if count == 0 else f"{count} {'synergy' if count == 1 else 'synergies'} {tail}"


def _item_list(data: GameData, ids: list[int]) -> str:
    """Items as links with their quality: a pool's list, best first."""
    rows = []
    for n in ids:
        item = data.item_by_id[n]
        rows.append(f"<li>{_a(f'/items/{item["slug"]}', item['name'])}, quality {item['quality']}</li>")
    return "<ul>" + "".join(rows) + "</ul>"


def _related(data: GameData, kind: str, record: dict[str, Any]) -> str:
    """What to open next: the app's "More Devil Room items" (GameData.related)."""
    copy = data.content["pages"]["copy"]
    pool, records = data.related(kind, record)
    if kind == "trinket":
        rows = "".join(f"<li>{_a(f'/trinkets/{r["slug"]}', r['name'])}</li>" for r in records)
        return f"<h2>{escape(copy['relatedTrinkets'])}</h2><ul>{rows}</ul>"
    heading = fill(copy["relatedPool"], {"pool": pool}) if pool else copy["relatedItems"]
    return f"<h2>{escape(heading)}</h2>" + _item_list(data, [r["id"] for r in records])


def _transformation_links(data: GameData, record: dict[str, Any]) -> str:
    """What a pickup counts toward, each name a link: the words transformation_names writes."""
    names = {t["id"]: t["name"] for t in data.transformations}
    plus_only = data.content["pages"]["copy"]["repentancePlusOnly"]
    links = [_a(f"/transformations/{t}", names.get(t, t)) for t in record.get("transformations", [])]
    links += [
        _a(f"/transformations/{t}", plus_only.replace("{name}", names.get(t, t)))
        for t in record.get("transformationsPlus", [])
    ]
    return ", ".join(links)


def wiki_page_url(data: GameData, page: str) -> str:
    """The wiki page a transformation's list was read from. Mirrors `wikiPageUrl` in browse.ts."""
    return data.transformations_source + "wiki/" + quote(page.replace(" ", "_"), safe="'()!*")


def _segments(segments: list[Any], values: dict[str, Any]) -> str:
    out = []
    for segment in segments:
        if isinstance(segment, str):
            out.append(escape(fill(segment, values)))
        else:
            out.append(_a(segment["href"], fill(segment["text"], values)))
    return "".join(out)


def _lines(lines: list[str]) -> str:
    return "<ul>" + "".join(f"<li>{escape(line)}</li>" for line in lines) + "</ul>"


# The two list pages that show one part of every item's detail: the part, and the item the page is about.
LOOKUP_PARTS = {"abyssLocusts": ("abyss", 706), "virtuesWisps": ("wisp", 584)}


def _game_words(data: GameData, kind: str, record: dict[str, Any]) -> str:
    """ "What the game says": the game's own description of an item, trinket, card or pill, as the app's
    `GameWords` shows it (dev plans/contracts/game-descriptions.md). Nothing for one the game gives no line."""
    detail = data.detail(kind, record["id"])
    if not detail:
        return ""
    words = data.content["pages"]["details"]
    out = [f"<h2>{escape(words['heading'])}</h2>"]
    if detail.get("lines"):
        out.append(_lines(detail["lines"]))
    rows = [(escape(note["label"]), note["lines"]) for note in detail.get("notes", [])]
    for lookup, (key, _item) in LOOKUP_PARTS.items():
        if detail.get(key):
            # The label opens the list of every item's locust, or wisp.
            rows.append((_a(LOOKUPS[lookup], words[key]), detail[key]))
    if rows:
        out.append("<dl>" + "".join(f"<dt>{label}</dt><dd>{_lines(lines)}</dd>" for label, lines in rows) + "</dl>")
    out.append(f"<p>{escape(fill(words['source'], {'version': data.details['version']}))}</p>")
    return "".join(out)


def _works_with(data: GameData, links: list[str]) -> str:
    """ "Works with: Tarot Cloth, Blank Card." on a card's page, and the list on theirs. Nothing with no links."""
    return f"<p>{escape(data.content['pages']['facts']['worksWith'])}: {', '.join(links)}.</p>" if links else ""


def _pocket_list(data: GameData, page: Page) -> str:
    """/cards, in sections by type, or /pills: a row each, with the lines the game always shows for it."""
    pages = data.content["pages"]
    source = f"<p>{escape(fill(pages['details']['source'], {'version': data.details['version']}))}</p>"

    def rows(records: list[dict[str, Any]]) -> str:
        kind = POCKET[page.kind]
        return (
            "<ul>"
            + "".join(
                f"<li>{_a(f'/{page.kind}/{r["slug"]}', r['name'])}"
                f"{_lines((data.detail(kind, r['id']) or {}).get('lines', []))}</li>"
                for r in records
            )
            + "</ul>"
        )

    if page.kind == "pills":
        return f"{source}<p>{len(data.pills)} pills</p>{rows(data.pills)}"
    return f"{source}<p>{len(data.cards)} cards and runes</p>" + "".join(
        f"<h2>{escape(pages['cardTypes'][group['type']]['many'])}</h2>{rows(group['cards'])}"
        for group in data.card_groups()
    )


def _pocket_item(data: GameData, page: Page) -> str:
    """A card's, rune's or pill's page: its type and quote, how to unlock it, the pickups its lines name, the
    lines themselves, and the ones around it (dev plans/contracts/cards-runes-pills-pages.md)."""
    pages = data.content["pages"]
    facts, copy, record = pages["facts"], pages["copy"], page.subject
    out = []
    if page.kind == "card":
        out.append(f"<p>{escape(facts['cardType'])}: {escape(pages['cardTypes'][record['type']]['one'])}.</p>")
    if record.get("quote"):
        out.append(f"<p>{escape(facts['quote'])}: {escape(fill(facts['quoted'], {'quote': record['quote']}))}.</p>")
    if record.get("unlock") is not None:
        label, value = data.unlock_line(record["unlock"])
        out.append(f"<p>{escape(label)}: {escape(value)}.</p>")
    out.append(_works_with(data, [_a(f"/{kind}s/{r['slug']}", r["name"]) for kind, r in works_with(data, record)]))
    out.append(_game_words(data, page.kind, record))
    if page.kind == "card":
        heading = fill(copy["relatedCards"], {"type": pages["cardTypes"][record["type"]]["many"].lower()})
    else:
        heading = copy["relatedPills"]
    links = [_a(f"/{page.kind}s/{r['slug']}", r["name"]) for r in data.pocket_related(page.kind, record)]
    out.append(f"<h2>{escape(heading)}</h2><ul>" + "".join(f"<li>{link}</li>" for link in links) + "</ul>")
    return "".join(out)


def lookup_item(data: GameData, kind: str) -> dict[str, Any] | None:
    """The item a list page is about: Abyss, Book of Virtues or Birthright."""
    if kind in LOOKUP_PARTS:
        return data.item_by_id.get(LOOKUP_PARTS[kind][1])
    return next((i for i in data.items if i["name"] == "Birthright"), None)


def _lookup(data: GameData, page: Page) -> str:
    """A list page's own words: its item, where the lines come from, and a row per item or character with
    the game's lines for it, as the app's `LookupPages` shows them."""
    pages = data.content["pages"]
    out = []
    item = lookup_item(data, page.kind)
    if item:
        more = fill(pages["copy"]["lookupMore"], {"name": item["name"]})
        out.append(f"<p>{_a('/items/' + item['slug'], more)}</p>")
    out.append(f"<p>{escape(fill(pages['details']['source'], {'version': data.details['version']}))}</p>")
    if page.kind == "birthright":
        rows = [
            (f"/characters/{row['slug']}", data.character_by_slug[row["slug"]]["name"], row["lines"])
            for row in data.birthright_rows()
        ]
        out.append(f"<p>{len(rows)} characters</p>")
    else:
        rows = [
            (f"/items/{data.item_by_id[row['id']]['slug']}", data.item_by_id[row["id"]]["name"], row["lines"])
            for row in data.detail_rows(LOOKUP_PARTS[page.kind][0])
        ]
        out.append(f"<p>{len(rows)} items</p>")
    out.append("<ul>" + "".join(f"<li>{_a(href, name)}{_lines(lines)}</li>" for href, name, lines in rows) + "</ul>")
    return "".join(out)


# ---------------------------------------------------------------- strategies (dev plans/contracts/strategies.md)


def _strategy_pickups(data: GameData, record: dict[str, Any], label: str = "") -> str:
    """ "Look for: Brimstone, Tammy's Head.", each a link. Nothing where a strategy names no pickup."""
    links = [_a(f"/{kind}/{r['slug']}", r["name"]) for kind, r in data.strategy_pickups(record)]
    lead = f"{escape(label)}: " if label else ""
    return f"<p>{lead}{', '.join(links)}.</p>" if links else ""


def _strategy_note(data: GameData, character: dict[str, Any], path: dict[str, Any], href: str, name: str) -> str:
    """One character on one path: what to do, whether it suits them, and what it unlocks. The same row on the
    character's page, under the path's name, and on the path's, under the character's."""
    words = data.content["pages"]["strategyWords"]
    strategy = data.strategies["characters"][character["slug"]]
    out = [f"<h3>{_a(href, name)}</h3>"]
    out += [f"<p>{escape(words[tag])}</p>" for tag in ("suits", "hard") if path["slug"] in strategy.get(tag, [])]
    out.append(f"<p>{escape(strategy['paths'][path['slug']])}</p>")
    rewards = [
        _a(f"/unlocks#achievement-{a['id']}", a["name"]) + (f" ({escape(label)})" if label else "")
        for label, a in data.path_rewards(character, path)
    ]
    if rewards:
        out.append(f"<p>{escape(words['unlocks'])}: {', '.join(rewards)}.</p>")
    return "<li>" + "".join(out) + "</li>"


def _strategy_sources(data: GameData, strategy: dict[str, Any]) -> str:
    words = data.content["pages"]["strategyWords"]
    links = [_a(wiki_page_url(data, s["page"]), fill(words["source"], s)) for s in strategy["sources"]]
    return f"<p>{escape(words['advice'])} {escape(words['sources'])}: {', '.join(links)}.</p>"


def _strategies_hub(data: GameData, values: dict[str, Any]) -> str:
    words = data.content["pages"]["strategyWords"]
    paths = "".join(f"<li>{_a(f'/strategies/{p["slug"]}', p['name'])}: {escape(p['place'])}</li>" for p in data.paths)
    out = [f"<h2>{escape(words['paths'])}</h2><p>{escape(words['pathsLede'])}</p><ul>{paths}</ul>"]
    for heading, tainted in (("characters", False), ("tainted", True)):
        rows = "".join(
            f"<li>{_a(f'/strategies/{c["slug"]}', c['name'])}</li>" for c in data.characters if c["tainted"] == tainted
        )
        lede = "" if tainted else f"<p>{escape(fill(words['charactersLede'], values))}</p>"
        out.append(f"<h2>{escape(words[heading])}</h2>{lede}<ul>{rows}</ul>")
    return "".join(out)


def _character_strategy(data: GameData, character: dict[str, Any]) -> str:
    words, named = data.content["pages"]["strategyWords"], {"name": character["name"]}
    strategy = data.strategies["characters"][character["slug"]]
    link = _a(f"/characters/{character['slug']}", fill(words["characterPage"], named))
    out = [f"<p>{escape(strategy['short'])}</p><p>{link}</p>"]
    out += [f"<h2>{escape(words[key])}</h2>{_lines(strategy[key])}" for key in ("strengths", "dangers")]
    out.append(f"<h2>{escape(fill(words['approaches'], named))}</h2>")
    for approach in strategy["approaches"]:
        out.append(f"<h3>{escape(approach['name'])}</h3><p>{escape(approach['text'])}</p>")
        out.append(_strategy_pickups(data, approach, words["lookFor"]))
    rows = [_strategy_note(data, character, p, f"/strategies/{p['slug']}", p["name"]) for p in data.paths]
    out.append(
        f"<h2>{escape(fill(words['everyPath'], named))}</h2><p>{escape(fill(words['everyPathLede'], named))}</p>"
    )
    out.append("<ul>" + "".join(rows) + "</ul>" + _strategy_sources(data, strategy))
    return "".join(out)


def _path_strategy(data: GameData, path: dict[str, Any]) -> str:
    words, named = data.content["pages"]["strategyWords"], {"path": path["name"]}
    strategy = data.strategies["paths"][path["slug"]]
    out = [
        f"<p>{escape(strategy['short'])}</p>",
        f"<p>{escape(words['where'])}: {escape(path['place'])}.</p>",
        f"<p>{escape(words['marks'])}: {escape(join_names(path['marks']))}.</p>",
    ]
    out += [f"<h2>{escape(words[key])}</h2>{_lines(strategy[key])}" for key in ("reach", "fight", "tips")]
    out.append(f"<h2>{escape(words['helps'])}</h2>{_strategy_pickups(data, strategy)}")
    if strategy.get("avoid"):
        out.append(f"<h2>{escape(words['avoid'])}</h2>{_strategy_pickups(data, {'items': strategy['avoid']})}")
    for heading, tainted in (("asCharacter", False), ("asTainted", True)):
        rows = [
            _strategy_note(data, c, path, f"/strategies/{c['slug']}", c["name"])
            for c in data.characters
            if c["tainted"] == tainted
        ]
        out.append(f"<h2>{escape(fill(words[heading], named))}</h2><ul>" + "".join(rows) + "</ul>")
    out.append(_strategy_sources(data, strategy))
    return "".join(out)


# ---------------------------------------------------------------- guides (dev plans/contracts/guides.md)


def _guide_links(data: GameData) -> str:
    """The three guides, as the strategies' page lists them."""
    words = data.content["pages"]["guideWords"]
    rows = "".join(f"<li>{_a(f'/{s}', words[s]['link'])}: {escape(words[s]['about'])}</li>" for s in GUIDES)
    return f"<h2>{escape(words['more'])}</h2><p>{escape(words['moreLede'])}</p><ul>{rows}</ul>"


def _guide_hub(data: GameData, section: str) -> str:
    """Every room, boss or challenge, group by group."""
    words = data.content["pages"]["guideWords"]
    out = []
    for heading, entries in data.guide_groups(section):
        rows = ""
        for entry in entries:
            number = fill(words["number"], entry) + ". " if "number" in entry else ""
            health = f" {words['health']}: {entry['health']}." if "health" in entry else ""
            link = _a(f"/{section}/{entry['slug']}", entry["name"])
            rows += f"<li>{link}: {escape(number + entry['note'] + '.' + health)}</li>"
        out.append(f"<h2>{escape(heading)}</h2><ul>{rows}</ul>")
    return "".join(out)


def _guide_facts(data: GameData, entry: dict[str, Any], guide: dict[str, Any]) -> str:
    """The table under a guide's first words: the character, the health, the facts, and what winning unlocks."""
    words = data.content["pages"]["guideWords"]
    rows = []
    if "character" in entry:
        rows.append(
            (
                words["playAs"],
                _a(f"/characters/{entry['character']}", data.character_by_slug[entry["character"]]["name"]),
            )
        )
    if "health" in entry:
        rows.append((words["health"], str(entry["health"])))
    rows += [(label, escape(value)) for label, value in guide.get("facts", [])]
    if "unlock" in entry:
        won = data.achievement_by_id[entry["unlock"]]
        rows.append((words["unlocks"], _a(f"/unlocks#achievement-{won['id']}", won["name"])))
    return "<dl>" + "".join(f"<dt>{escape(label)}</dt><dd>{value}</dd>" for label, value in rows) + "</dl>"


def _table(table: dict[str, Any]) -> str:
    head = "".join(f"<th>{escape(cell)}</th>" for cell in table["head"])
    rows = "".join("<tr>" + "".join(f"<td>{escape(cell)}</td>" for cell in row) + "</tr>" for row in table["rows"])
    return f"<h2>{escape(table['title'])}</h2><table><tr>{head}</tr>{rows}</table>"


def _guide(data: GameData, section: str, entry: dict[str, Any], domain: str) -> str:
    words = data.content["pages"]["guideWords"]
    guide = data.guides[section][entry["slug"]]
    out = [f"<p>{escape(guide['short'])}</p>", _guide_facts(data, entry, guide)]
    if "start" in guide:
        out.append(f"<h2>{escape(words['start'])}</h2>{_strategy_pickups(data, guide['start'])}")
    for part, heading in words[section]["parts"].items():
        if part in guide["parts"]:
            out.append(f"<h2>{escape(heading)}</h2>{_lines(guide['parts'][part])}")
    if "table" in guide:
        out.append(_table(guide["table"]))
    if helps := _strategy_pickups(data, guide):
        out.append(f"<h2>{escape(words['helps'])}</h2>{helps}")
    if "avoid" in guide:
        out.append(f"<h2>{escape(words[section]['avoid'])}</h2>{_strategy_pickups(data, {'items': guide['avoid']})}")
    if "see" in guide:
        links = "".join(f"<li>{_a(path, describe(path, data, domain).h1)}</li>" for path in guide["see"])
        out.append(f"<h2>{escape(words['see'])}</h2><ul>{links}</ul>")
    group = words[section]["groups"][entry["group"]]
    others = [g for g in data.guide_index[section] if g["group"] == entry["group"] and g is not entry]
    if others:
        links = "".join(f"<li>{_a(f'/{section}/{g["slug"]}', g['name'])}</li>" for g in others)
        out.append(f"<h2>{escape(fill(words['alsoIn'], {'group': group}))}</h2><ul>{links}</ul>")
    out.append(_strategy_sources(data, guide))
    return "".join(out)


# The element the app reads its first page's guide from (web/src/engine/guides.ts).
GUIDES_ELEMENT_ID = "page-guides"


def guides_tag(page: Page, data: GameData) -> str:
    """This page's part of guides.json, in the file's own shape. Sent and read as `strategies_tag`'s is, and empty
    for every other page, the three lists included: they show nothing from the file."""
    section = page.path.split("/")[1]
    if page.kind not in GUIDES.values():
        return ""
    slug = page.subject["slug"]
    block = {s: ({slug: data.guides[s][slug]} if s == section else {}) for s in GUIDES}
    return _data_block(GUIDES_ELEMENT_ID, page, block)


# ---------------------------------------------------------------- mods (dev plans/contracts/mods.md)

# Where a bug in a mod goes. The same address as in web/src/pages/ModPages.tsx.
MOD_BUGS_URL = "https://github.com/Vybecode-LTD/The-Synergizing-of-Isaac/issues/new"
STEAM_MOD_URL = "https://steamcommunity.com/sharedfiles/filedetails/?id="


def _mod_hub(data: GameData) -> str:
    words = data.content["pages"]["modWords"]
    rows = "".join(
        f"<li>{_a(f'/mods/{m["slug"]}', m['name'])}: {escape(m['note'])}. "
        f"{escape(words['ready' if 'size' in m else 'testing'])}.</li>"
        for m in data.mods
    )
    return f"<ul>{rows}</ul>"


def mod_file(data: GameData, mod: dict[str, Any]) -> str:
    """ "28 kB zip". Mirrors `modFile` in web/src/engine/mods.ts."""
    return fill(data.content["pages"]["modWords"]["file"], {"size": (mod["size"] + 500) // 1000})


def _mod(data: GameData, mod: dict[str, Any]) -> str:
    words, text = data.content["pages"]["modWords"], data.mod_texts[mod["slug"]]
    ready = "size" in mod
    out = [f"<p>{escape(fill(words['version'], mod))}</p>", f"<p>{escape(text['short'])}</p>"]
    if ready:
        link = _a(f"/downloads/{mod['slug']}.zip", fill(words["download"], mod))
        out.append(f"<p>{link} ({escape(mod_file(data, mod))})</p>")
    else:
        out.append(f"<p>{escape(words['testing'])}. {escape(words['testingNote'])}</p>")
    if "workshop" in mod:
        steam = _a(STEAM_MOD_URL + mod["workshop"], words["steam"])
        out.append(f"<p>{steam}. {escape(words['steamNote'])}</p>" if ready else f"<p>{steam}</p>")
    rows = [*words["facts"], *([[words["updated"], long_date(mod["updated"])]] if "updated" in mod else [])]
    out.append("<dl>" + "".join(f"<dt>{escape(label)}</dt><dd>{escape(value)}</dd>" for label, value in rows) + "</dl>")
    for part, heading in words["parts"].items():
        if part in text["parts"]:
            out.append(f"<h2>{escape(heading)}</h2>{_lines(text['parts'][part])}")
        if part == "how" and "table" in text:
            out.append(_table(text["table"]))
    if ready:
        steps = "".join(f"<li>{escape(fill(step, mod))}</li>" for step in words["steps"])
        out.append(f"<h2>{escape(words['install'])}</h2><ol>{steps}</ol><p>{escape(fill(words['after'], mod))}</p>")
        bugs = _a(MOD_BUGS_URL, words["bugsLink"])
        out.append(f"<h2>{escape(words['bugs'])}</h2><p>{escape(fill(words['bugsText'], mod))} {bugs}</p>")
    out.append(f"<h2>{escape(words['credit'])}</h2><p>{escape(text['credit'])}</p>")
    others = "".join(f"<li>{_a(f'/mods/{m["slug"]}', m['name'])}</li>" for m in data.mods if m is not mod)
    out.append(f"<h2>{escape(words['more'])}</h2><ul>{others}</ul>")
    return "".join(out)


# The element the app reads its first page's mod from (web/src/engine/mods.ts).
MODS_ELEMENT_ID = "page-mods"


def mods_tag(page: Page, data: GameData) -> str:
    """This page's part of mods.json, sent and read as `guides_tag`'s is. Empty for every other page."""
    if page.kind != "mod":
        return ""
    slug = page.subject["slug"]
    return _data_block(MODS_ELEMENT_ID, page, {slug: data.mod_texts[slug]})


def _data_block(element_id: str, page: Page, block: dict[str, Any]) -> str:
    """Data for the app's first paint, as a JSON element in the head. Never executed, so the CSP allows it."""
    # "<" escaped, so no text can close the element or open a comment inside it.
    body = json.dumps(block, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    sent_for = escape(page.path, quote=True)
    return f'<script type="application/json" id="{element_id}" data-path="{sent_for}">{body}</script>'


# The element the app reads its first page's strategy from (web/src/engine/strategies.ts).
STRATEGIES_ELEMENT_ID = "page-strategies"


def strategies_tag(page: Page, data: GameData) -> str:
    """This page's part of strategies.json, in the file's own shape: a character's whole entry, or a path's with
    each character's note for that path alone. Sent for the same reason as `details_tag`, and read only on the
    page it was sent for. Empty for every other page, the hub included: it shows nothing from the file."""
    if page.kind == "strategy":
        slug = page.subject["slug"]
        block = {"paths": {}, "characters": {slug: data.strategies["characters"][slug]}}
    elif page.kind == "path":
        slug = page.subject["slug"]
        block = {
            "paths": {slug: data.strategies["paths"][slug]},
            "characters": {
                c: {
                    "paths": {slug: entry["paths"][slug]},
                    **{tag: [slug] for tag in ("suits", "hard") if slug in entry.get(tag, [])},
                }
                for c, entry in data.strategies["characters"].items()
            },
        }
    else:
        return ""
    return _data_block(STRATEGIES_ELEMENT_ID, page, block)


# The element the app reads its first page's own lines from (web/src/engine/details.ts, PAGE_DETAILS_ELEMENT_ID).
DETAILS_ELEMENT_ID = "page-details"


def details_tag(page: Page, data: GameData) -> str:
    """This page's own entry of details.json as a JSON data block for the head, in the file's own shape. The
    app loads the whole file after its first paint; with this the first paint already has the page's lines,
    so nothing moves when the file arrives. Never executed, so the CSP allows it. Empty for a page with no
    lines of its own. A list page's own lines are one part of every item's entry (or every character's
    Birthright), so the block says which page it was sent for (`data-path`): the app drops it on any other
    page, and never paints a part as an item's whole entry."""
    own: dict[str, dict[str, Any]] = {"items": {}, "trinkets": {}, "birthright": {}}
    if page.kind in ("item", "trinket") and page.subject:
        detail = data.detail(page.kind, page.subject["id"])
        if detail:
            own[f"{page.kind}s"][str(page.subject["id"])] = detail
    elif page.kind == "character" and page.subject:
        lines = data.birthright_lines(page.subject["slug"])
        if lines:
            own["birthright"][page.subject["slug"]] = lines
    elif page.kind in LOOKUP_PARTS:
        part = LOOKUP_PARTS[page.kind][0]
        own["items"] = {str(row["id"]): {part: row["lines"]} for row in data.detail_rows(part)}
    elif page.kind == "birthright":
        own["birthright"] = {row["slug"]: row["lines"] for row in data.birthright_rows()}
    elif page.kind in (*POCKET, *POCKET.values()):
        # Two keys no other page's block has: the app reads a block without them as one with none.
        own.update({"cards": {}, "pills": {}})
        if page.kind in POCKET:
            entries = data.details[page.kind]
            own[page.kind] = {i: {"lines": entry["lines"]} for i, entry in entries.items() if entry.get("lines")}
        elif detail := data.detail(page.kind, page.subject["id"]):
            own[f"{page.kind}s"][str(page.subject["id"])] = detail
    if not any(own.values()):
        return ""
    return _data_block(
        DETAILS_ELEMENT_ID, page, {"source": data.details["source"], "version": data.details["version"], **own}
    )


def _achievement_row(data: GameData, a: dict[str, Any]) -> str:
    """One checklist row: "6. A Cube of Meat: unlocks Cube of Meat, Ball of Bandages. Beat Mom for the 1st
    time." Its anchor is what item, trinket and character pages link to."""
    copy = data.content["pages"]["copy"]
    items = [data.item_by_id[i] for i in a.get("items", [])]
    trinkets = [data.trinket_by_id[t] for t in a.get("trinkets", [])]
    links = (
        [_a(f"/items/{r['slug']}", r["name"]) for r in items]
        + [_a(f"/trinkets/{r['slug']}", r["name"]) for r in trinkets]
        + [_a(f"/characters/{c}", data.character_by_slug[c]["name"]) for c in a.get("characters", [])]
    )
    text = f"{a['id']}. {escape(a['name'])}"
    if a.get("plus"):
        text += f" ({escape(copy['plusOnlyTag'])})"
    if links:
        text += f": {escape(copy['unlocksWord'])} " + ", ".join(links)
    text += f". {escape(a.get('how') or copy['unlockHowUnknown'])}."
    return f'<li id="achievement-{a["id"]}">{text}</li>'


def render_copy(page: Page, data: GameData, domain: str) -> str:
    """The page's own words as plain semantic HTML. Everything from the data is escaped."""
    values = site_values(data, domain)
    pages = data.content["pages"]
    out = [f"<h1>{escape(page.h1)}</h1>"]
    trail = _trail(page, data)
    if len(trail) == 3:  # Items / Brimstone: the app's breadcrumb, and a detail page's only way back to its list
        name, path = trail[1]
        out.insert(0, f'<nav aria-label="Breadcrumb">{_a(path, name)} / {escape(page.h1)}</nav>')
    if page.lede:
        out.append(f"<p>{escape(page.lede)}</p>")

    if page.kind == "home":
        intro = pages["intro"]
        out.append(f"<h2>{escape(fill(intro['heading'], values))}</h2><p>{escape(fill(intro['text'], values))}</p>")
        copy = pages["copy"]
        out.append(f"<h2>{escape(copy['examplesHeading'])}</h2><p>{escape(copy['examplesLede'])}</p><ul>")
        examples = [
            s
            for s in data.synergies
            if s.rating == "S" and len(s.item_ids) == 2 and not s.trinket_ids and not s.character_slugs
        ][:4]
        out += [f"<li>{_pieces(data, s)}</li>" for s in examples]
        out.append("</ul><ul>")
        for href, text in (
            ("/strategies", copy["strategiesLink"]),
            *((f"/{section}", pages["guideWords"][section]["link"]) for section in GUIDES),
            ("/items", "All items"),
            ("/trinkets", "All trinkets"),
            ("/characters", "All characters"),
            ("/synergies", fill(copy["browseAll"], values)),
            ("/pools", copy["poolsLink"]),
            ("/transformations", copy["transformationsLink"]),
            ("/cards", copy["cardsLink"]),
            ("/pills", copy["pillsLink"]),
            ("/unlocks", copy["unlocksLink"]),
            ("/mods", pages["modWords"]["link"]),
            ("/about", "About, sources and credits"),
        ):
            out.append(f"<li>{_a(href, text)}</li>")
        out.append("</ul>")

    elif page.kind in ("items", "trinkets"):
        records = data.items if page.kind == "items" else data.trinkets
        out.append(f"<p>{len(records)} {page.kind}</p>")
        out.append(
            "<ul>" + "".join(f"<li>{_a(f'/{page.kind}/{r["slug"]}', r['name'])}</li>" for r in records) + "</ul>"
        )

    elif page.kind == "characters":
        for title, tainted in (("Characters", False), ("Tainted", True)):
            out.append(f"<h2>{title}</h2><ul>")
            out += [
                f"<li>{_a(f'/characters/{c["slug"]}', c['name'])}</li>"
                for c in data.characters
                if c["tainted"] == tainted
            ]
            out.append("</ul>")

    elif page.kind in ("item", "trinket"):
        record = page.subject
        if page.kind == "item":
            kind = "Active item" if record["type"] == "active" else "Passive item"
            if record.get("familiar"):
                kind += f". {pages['facts']['familiar']}"
            out.append(f"<p>Quality {record['quality']} of 4. {kind}. {escape(record['dlc'])}.</p>")
        else:
            out.append(f"<p>Trinket. {escape(record['dlc'])}.</p>")
        effect = record.get("effect") or pages["fallbacks"][f"{page.kind}Effect"] + "."
        out.append(f"<p>{escape(effect)}</p>")
        if record.get("stats"):
            out.append("<ul>" + "".join(f"<li>{escape(text)}</li>" for text in stat_texts(record)) + "</ul>")
        for label, value in data.fact_lines(record):
            out.append(f"<p>{escape(label)}: {escape(value)}.</p>")
        if data.transformation_names(record):
            out.append(f"<p>{escape(pages['copy']['countsToward'])}: {_transformation_links(data, record)}.</p>")
        if record.get("pools"):
            links = ", ".join(_a(f"/pools/{pool_slug(name)}", name) for name in data.pool_names(record))
            out.append(f"<p>Found in: {links}.</p>")
        lists = data.pocket_lists(page.kind, record["id"])
        out.append(_works_with(data, [_a(f"/{name}", pages["copy"][f"{name}Link"]) for name in lists]))
        out.append(f"<p>{escape(pages['facts'][f'{page.kind}Id'])}: {record['id']}.</p>")
        out.append(_game_words(data, page.kind, record))
        key = record["id"]
        synergies = data.synergies_for(page.kind, key)
        heading = _count_heading(len(synergies), f"with {record['name']}", "No synergies written down yet")
        out.append(_synergy_section(data, page, heading, synergies))
        out.append(_related(data, page.kind, record))

    elif page.kind == "character":
        record = page.subject
        start = starting_items(record)
        if start:
            links = ", ".join(_a(f"/items/{data.item_by_id[i]['slug']}", data.item_by_id[i]["name"]) for i in start)
            out.append(f"<p>Starts with: {links}.</p>")
        else:
            out.append(f"<p>{escape(pages['copy']['noStartingItems'])}</p>")
        out.append(f"<p>{escape(pages['copy']['startingItemsNote'])}</p>")
        if record.get("unlock") is not None:
            label, value = data.unlock_line(record["unlock"])
            out.append(f"<p>{escape(label)}: {escape(value)}.</p>")
        birthright = data.birthright_lines(record["slug"])
        if birthright:
            heading = _a(LOOKUPS["birthright"], pages["details"]["birthright"])
            out.append(f"<h2>{heading}</h2>{_lines(birthright)}")
        how_to_win = fill(pages["strategyWords"]["characterStrategy"], {"name": record["name"]})
        out.append(f"<p>{_a('/strategies/' + record['slug'], how_to_win)}</p>")
        synergies = data.synergies_for("character", record["slug"])
        heading = _count_heading(
            len(synergies), f"only {record['name']} gets", "No character-only synergies written down yet"
        )
        out.append(_synergy_section(data, page, heading, synergies))

    elif page.kind == "pools":
        rows = [
            f"<li>{_a(f'/pools/{pool["slug"]}', pool['name'])}: {len(pool['items'])} items</li>"
            for pool in data.pool_list()
        ]
        out.append("<ul>" + "".join(rows) + "</ul>")

    elif page.kind == "pool":
        pool = page.subject
        out.append(_item_list(data, pool["items"]))
        for key, ids in (("poolPlusAdded", pool["plusAdded"]), ("poolPlusRemoved", pool["plusRemoved"])):
            if ids:
                out.append(f"<h2>{escape(pages['copy'][key])}</h2>" + _item_list(data, ids))

    elif page.kind == "transformations":
        rows = []
        for t in data.transformations:
            needs = transformation_needs(data, t, "transformationNeeds")
            tag = f" ({pages['copy']['plusOnlyTag']})" if transformation_count(t)[1] else ""
            rows.append(f"<li>{_a(f'/transformations/{t["id"]}', t['name'])}{escape(tag)}: {escape(needs)}</li>")
        out.append("<ul>" + "".join(rows) + "</ul>")

    elif page.kind == "transformation":
        t = page.subject
        rows = []
        plus_only_name = pages["copy"]["repentancePlusOnly"]
        for kind, record, plus_only in data.transformation_members(t):
            name = plus_only_name.replace("{name}", record["name"]) if plus_only else record["name"]
            rows.append(f"<li>{_a(f'/{kind}s/{record["slug"]}', name)}</li>")
        out.append("<ul>" + "".join(rows) + "</ul>")
        if t.get("note"):
            out.append(f"<p>{escape(t['note'])}</p>")
        source = fill(pages["copy"]["transformationSource"], {"name": t["name"], "revision": t["revision"]})
        out.append(f"<p>{_a(wiki_page_url(data, t['page']), source)}</p>")

    elif page.kind == "unlocks":
        copy = pages["copy"]
        out.append(f"<p>{escape(fill(copy['unlocksSource'], values))}</p>")
        for group in data.unlock_groups():
            if group["achievements"]:
                heading = f"{copy['unlockGroups'][group['id']]} ({len(group['achievements'])})"
                listed = "".join(_achievement_row(data, a) for a in group["achievements"])
                out.append(f"<h2>{escape(heading)}</h2><ul>{listed}</ul>")

    elif page.kind in LOOKUPS:
        out.append(_lookup(data, page))

    elif page.kind in POCKET:
        out.append(_pocket_list(data, page))

    elif page.kind in ("card", "pill"):
        out.append(_pocket_item(data, page))

    elif page.kind == "strategies":
        out.append(_strategies_hub(data, values) + _guide_links(data))

    elif page.kind == "strategy":
        out.append(_character_strategy(data, page.subject))

    elif page.kind == "path":
        out.append(_path_strategy(data, page.subject))

    elif page.kind in GUIDES:
        out.append(_guide_hub(data, page.kind))

    elif page.kind in GUIDES.values():
        out.append(_guide(data, page.path.split("/")[1], page.subject, domain))

    elif page.kind == "mods":
        out.append(_mod_hub(data))

    elif page.kind == "mod":
        out.append(_mod(data, page.subject))

    elif page.kind == "synergies":
        ordered = sorted(data.synergies, key=lambda s: "SABCD".index(s.rating))
        out.append(f"<p>{len(ordered)} synergies</p><h2>{escape(pages['copy']['synergiesHeading'])}</h2>")
        out += [_synergy(data, s) for s in ordered]

    elif page.kind == "about":
        about = data.content["about"]
        out.append(f"<p>{escape(fill(about['lede'], values))}</p>")
        for section in about["sections"]:
            out.append(f"<h2>{escape(fill(section['heading'], values))}</h2>")
            for block in section["blocks"]:
                if "p" in block:
                    out.append(f"<p>{_segments(block['p'], values)}</p>")
                else:
                    out.append("<ul>" + "".join(f"<li>{_segments(li, values)}</li>" for li in block["ul"]) + "</ul>")

    elif page.kind == "admin":
        pass  # the heading and lede say what it is; the inbox itself needs the owner signed in

    else:  # notFound
        out.append(f"<p>{_a('/', 'Open the builder')}</p>")

    return "<main>" + "".join(out) + "</main>"


# ---------------------------------------------------------------- head


def _trail(page: Page, data: GameData) -> list[tuple[str, str]]:
    """(name, path) from the home page down to this one; empty for the home page and pages not to be listed."""
    data_labels = data.content["pages"]["copy"]
    labels = {
        "items": "Items",
        "trinkets": "Trinkets",
        "characters": "Characters",
        "synergies": "Synergies",
        "pools": data_labels["poolsLink"],
        "transformations": data_labels["transformationsLink"],
        "cards": data_labels["cardsLink"],
        "pills": data_labels["pillsLink"],
        "unlocks": data_labels["unlocksLink"],
        "strategies": data_labels["strategiesLink"],
        **{section: data.content["pages"]["guideWords"][section]["link"] for section in GUIDES},
        "mods": data.content["pages"]["modWords"]["link"],
        "about": "About",
    }
    parts = page.path.strip("/").split("/")
    if not page.indexable or page.kind == "home":
        return []
    if page.kind in LOOKUPS:  # a list of the items' locusts sits under Items; Birthright under Characters
        parent = "characters" if page.kind == "birthright" else "items"
        return [("Builder", "/"), (labels[parent], f"/{parent}"), (page.h1, page.path)]
    trail = [("Builder", "/")]
    trail.append((labels[parts[0]], f"/{parts[0]}"))
    if len(parts) == 2:
        trail.append((page.h1, page.path))
    return trail


def _breadcrumbs(page: Page, data: GameData, site_url: str) -> dict[str, Any] | None:
    trail = _trail(page, data)
    if not trail:
        return None
    return {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": n, "name": name, "item": site_url + path}
            for n, (name, path) in enumerate(trail, start=1)
        ],
    }


def structured_data(page: Page, data: GameData, site_url: str, domain: str) -> list[dict[str, Any]]:
    """JSON-LD for the page. It describes only what the page shows."""
    if not page.indexable:
        return []
    site = {"@type": "WebSite", "name": domain, "url": site_url + "/"}
    url = site_url + page.path
    out: list[dict[str, Any]] = []
    if page.kind == "home":
        out.append({"@context": "https://schema.org", **site, "description": page.description, "publisher": MAKER})
        out.append(
            {
                "@context": "https://schema.org",
                "@type": "WebApplication",
                "name": f"{domain} synergy builder",
                "url": url,
                "description": page.description,
                "applicationCategory": "GameApplication",
                "operatingSystem": "Any",
                "isAccessibleForFree": True,
                "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
                "publisher": MAKER,
            }
        )
    else:
        webpage: dict[str, Any] = {
            "@context": "https://schema.org",
            "@type": "AboutPage" if page.kind == "about" else "WebPage",
            "name": page.title,
            "description": page.description,
            "url": url,
            "dateModified": data.meta["updated"],
            "isPartOf": site,
        }
        if page.subject is not None:
            webpage["about"] = {"@type": "Thing", "name": page.subject["name"]}
        out.append(webpage)
        if page.kind == "mod" and "size" in page.subject:
            out.append(
                {
                    "@context": "https://schema.org",
                    "@type": "SoftwareApplication",
                    "name": page.subject["name"],
                    "description": page.description,
                    "url": url,
                    "applicationCategory": "GameApplication",
                    "operatingSystem": "Windows",
                    "softwareVersion": page.subject["version"],
                    "dateModified": page.subject["updated"],
                    "downloadUrl": f"{site_url}/downloads/{page.subject['slug']}.zip",
                    "isAccessibleForFree": True,
                    "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
                    "publisher": MAKER,
                }
            )
    crumbs = _breadcrumbs(page, data, site_url)
    if crumbs:
        out.append(crumbs)
    return out


def render_head(page: Page, data: GameData, site_url: str, domain: str) -> str:
    def meta(attr: str, key: str, content: str) -> str:
        return f'<meta {attr}="{key}" content="{escape(content, quote=True)}" />'

    url = site_url + page.path
    tags = [
        f"<title>{escape(page.title)}</title>",
        meta("name", "description", page.description),
        meta("property", "og:title", page.title),
        meta("property", "og:description", page.description),
        meta("property", "og:type", "website"),
        meta("property", "og:site_name", domain),
        meta("property", "og:image", site_url + "/og.png"),
        # The size web/scripts/build-og.mjs draws; tests/test_seo.py reads it from the file.
        meta("property", "og:image:width", "1200"),
        meta("property", "og:image:height", "630"),
        meta("property", "og:image:alt", fill(data.content["pages"]["copy"]["shareImage"], site_values(data, domain))),
        meta("name", "twitter:card", "summary_large_image"),
    ]
    if page.indexable:
        tags.append(f'<link rel="canonical" href="{escape(url, quote=True)}" />')
        tags.append(meta("property", "og:url", url))
    else:
        tags.append(meta("name", "robots", "noindex"))
    for block in structured_data(page, data, site_url, domain):
        # "</" cannot appear inside a script element, even in data.
        body = json.dumps(block, ensure_ascii=False).replace("</", "<\\/")
        tags.append(f'<script type="application/ld+json">{body}</script>')
    return "\n    ".join(tags)


# ---------------------------------------------------------------- site-wide files


def sitemap_xml(data: GameData, site_url: str) -> str:
    updated = data.meta["updated"]
    urls = "".join(
        f"<url><loc>{escape(site_url + path)}</loc><lastmod>{updated}</lastmod></url>" for path in all_paths(data)
    )
    return f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>'


def robots_txt(site_url: str, indexable: bool) -> str:
    if not indexable:
        return "User-agent: *\nDisallow: /\n"
    lines = ["User-agent: *", "Allow: /", "Disallow: /api/", ""]
    for bot in AI_CRAWLERS:
        lines += [f"User-agent: {bot}", "Allow: /", "Disallow: /api/", ""]
    lines.append(f"Sitemap: {site_url}/sitemap.xml")
    return "\n".join(lines) + "\n"


def llms_txt(data: GameData, site_url: str, domain: str) -> str:
    values = site_values(data, domain)
    intro = fill(data.content["pages"]["intro"]["text"], values)
    top = [s for s in data.synergies if s.rating == "S" and s.item_ids][:12]
    lines = [
        f"# {domain}",
        "",
        f"> {intro} Unofficial fan project; data last updated {values['updated']}.",
        "",
        "## Pages",
        f"- [Synergy builder]({site_url}/): build a loadout and see which synergies apply",
        f"- [All synergies]({site_url}/synergies): the full rated list",
        f"- [All items]({site_url}/items): every item, with one page each at /items/<slug>",
        f"- [All trinkets]({site_url}/trinkets): every trinket, with one page each at /trinkets/<slug>",
        f"- [All characters]({site_url}/characters): starting items and character-only synergies",
        f"- [Strategies]({site_url}/strategies): how to beat every path with every character, at /strategies/<slug>",
        f"- [Rooms]({site_url}/rooms): how each special room works and when it is worth it, at /rooms/<slug>",
        f"- [Bosses]({site_url}/bosses): how each boss attacks and how to beat it, at /bosses/<slug>",
        f"- [Challenges]({site_url}/challenges): a plan for each challenge, at /challenges/<slug>",
        f"- [Item pools]({site_url}/pools): every item each pool holds, at /pools/<slug>",
        f"- [Transformations]({site_url}/transformations): what counts toward each, at /transformations/<slug>",
        f"- [Cards and runes]({site_url}/cards): what every card, rune and soul stone does, at /cards/<slug>",
        f"- [Pills]({site_url}/pills): what every pill does, and its horse pill, at /pills/<slug>",
        f"- [Unlocks checklist]({site_url}/unlocks): every achievement, what it unlocks and how to earn it",
        f"- [Abyss locusts]({site_url}{LOOKUPS['abyssLocusts']}): the locust every item becomes with Abyss",
        f"- [Book of Virtues wisps]({site_url}{LOOKUPS['virtuesWisps']}): the wisp every active item gives",
        f"- [Birthright]({site_url}{LOOKUPS['birthright']}): what Birthright does for every character",
        f"- [Mods]({site_url}/mods): free mods for Repentance+ made here, at /mods/<slug>",
        f"- [About]({site_url}/about): data sources, how ratings and the AI analysis work",
        "",
        "## Strongest synergies",
    ]
    # Each links to its first item's page, which has the synergy and the rest of that item's, not to a build.
    lines += [
        f"- [{' + '.join(data.piece_names(s))}]({site_url}/items/{data.item_by_id[s.item_ids[0]]['slug']}): "
        + s.description
        for s in top
    ]
    return "\n".join(lines) + "\n"
