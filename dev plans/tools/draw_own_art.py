"""Draws the site's own pictures into data/sprites/own/: every card, rune, soul stone and pill, every room and
challenge with a guide, an emblem for each way a boss fights, and the three the game's own lines need (an Abyss
locust, a Book of Virtues wisp and a coin for Greed Mode).

    python -I "dev plans/tools/draw_own_art.py"      (repo root; standard library only)

No source gives the game's own art under a licence the site can use (the picture search in
dev plans/contracts/cards-runes-pills-pages.md), so these are drawn here from nothing but shapes: a 32px
grid, an ink outline with a hard shadow, and the Toy Box colours of web/src/styles/tokens.css, as
web/public/favicon.svg is. The symbols are in own_art_symbols.py. They are written at 64px, every pixel doubled,
because `npm run sprites` reads every sprite that way.
"""

from __future__ import annotations

import json
import struct
import sys
import zlib
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))  # `python -I` leaves the script's own folder out

from own_art_symbols import SYMBOLS, N, Grid, Pen  # noqa: E402

DATA = HERE.parents[1] / "data"
OUT = DATA / "sprites" / "own"
# One letter per colour; "." is clear. The names are tokens.css's, in sRGB.
COLOURS = {
    "#": (0x1A, 0x1E, 0x3A),  # neutral-900, the ink
    "o": (0xFF, 0xFF, 0xFF),  # neutral-0
    "c": (0xCB, 0xD1, 0xE1),  # neutral-200
    "s": (0x8F, 0x97, 0xB2),  # neutral-400
    "y": (0xFF, 0xC2, 0x1A),  # warning-500, the sun
    "r": (0xC9, 0x3A, 0x17),  # accent-600, the tomato
    "d": (0x9C, 0x27, 0x0A),  # accent-700
    "m": (0x2F, 0xCB, 0x8E),  # success-500, the mint
    "b": (0x1F, 0x5F, 0xE0),  # info-500, the pool
    "n": (0x10, 0x45, 0xB0),  # info-700
    "l": (0x8F, 0xB8, 0xFF),  # info-300
    "g": (0x6B, 0x3F, 0xD4),  # grape-500
    "p": (0xB9, 0xA5, 0xFF),  # grape-300
    "k": (0x52, 0x58, 0x79),  # neutral-500
    "Y": (0xFF, 0xEF, 0xC3),  # warning-100
    "w": (0x8D, 0x5E, 0x00),  # warning-700
    "W": (0x3D, 0x2A, 0x02),  # warning-900
    "R": (0xEE, 0x6A, 0x4A),  # accent-400
    "D": (0x58, 0x16, 0x07),  # accent-900
    "M": (0x86, 0xE5, 0xB9),  # success-300
    "e": (0x05, 0x66, 0x41),  # success-700
    "L": (0xE0, 0xEC, 0xFF),  # info-100
    "B": (0x0F, 0x24, 0x4D),  # info-900
    "P": (0xEB, 0xE7, 0xFF),  # grape-100
    "G": (0x51, 0x2D, 0xA6),  # grape-700
}


def drawn(name: str, x: float, y: float, scale: float) -> Grid:
    """A symbol on a grid of its own, with its ink outline."""
    g = Grid()
    SYMBOLS[name](Pen(g, x, y, scale))
    g.shade(small=True)
    g.outline()
    return g


def alone(name: str) -> list[str]:
    """A symbol that fills the picture: a room, a challenge, an emblem."""
    g = Grid()
    SYMBOLS[name](Pen(g, 2, 1.5, 1.72))
    g.shade()
    return g.finish()


# ---------------------------------------------------------------- cards


def card(face: str = "o") -> Grid:
    g = Grid()
    g.rect(6, 1, 20, 29, face)
    for x, y in ((6, 1), (25, 1), (6, 29), (25, 29)):
        g.dot(x, y, ".")
    return g


TAROT = {
    "the-fool": "bindle",
    "the-magician": "wand",
    "the-high-priestess": "pillars",
    "the-empress": "flower",
    "the-emperor": "crown",
    "the-hierophant": "crossed_keys",
    "the-lovers": "rings",
    "the-chariot": "chariot",
    "justice": "scales",
    "the-hermit": "lantern",
    "wheel-of-fortune": "wheel",
    "strength": "arm",
    "the-hanged-man": "hanging",
    "death": "scythe",
    "temperance": "cups",
    "the-devil": "fork",
    "the-tower": "tower",
    "the-stars": "star",
    "the-moon": "moon",
    "the-sun": "sun",
    "judgement": "trumpet",
    "the-world": "globe",
}


def tarot(slug: str) -> list[str]:
    """Its symbol over a name plate. A reversed card is the same one held upside down, at night."""
    upright = slug.removesuffix("-reversed")
    night = upright != slug
    g = card()
    g.rect(8, 3, 16, 20, "g" if night else "l")
    g.paste(drawn(TAROT[upright], 9, 6, 0.875))
    g.rect(8, 24, 16, 4, "p" if night else "y")
    g.rect(11, 25, 10, 2, "#")
    if night:
        g.turned(6, 1, 20, 29)
    return g.finish()


LETTERS = {
    "2": ["####", "   #", "   #", "####", "#   ", "#   ", "####"],
    "a": [" ## ", "#  #", "#  #", "####", "#  #", "#  #", "#  #"],
    "q": [" ## ", "#  #", "#  #", "#  #", "# ##", "#  #", " ###"],
}
PIPS = {
    "hearts": ("r", [" ### ### ", "#########", "#########", "#########", " ####### ", "  #####  ", "   ###   ", "    #    "]),
    "diamonds": ("r", ["    #    ", "   ###   ", "  #####  ", " ####### ", "#########", " ####### ", "  #####  ", "   ###   ", "    #    "]),
    "spades": ("#", ["    #    ", "   ###   ", "  #####  ", " ####### ", "#########", "#########", " ## # ## ", "    #    ", "   ###   "]),
    "clubs": ("#", ["   ###   ", "   ###   ", "   ###   ", " ### ### ", "#########", "#########", " ## # ## ", "    #    ", "   ###   "]),
}


def suit(slug: str) -> list[str]:
    g = card()
    if slug == "joker":
        g.paste(drawn("jester", 8, 7, 1))
        return g.finish()
    rank, _, name = slug.partition("-of-")
    colour, pip = PIPS[name]
    letter = LETTERS[rank[0]]
    g.stamp(8, 3, letter, colour)
    g.stamp(20, 21, [row[::-1] for row in letter[::-1]], colour)
    if rank == "2":
        g.stamp(15, 3, pip, colour)
        g.stamp(8, 19, pip[::-1], colour)
    else:
        g.stamp(12, 12, pip, colour)
    if rank == "queen":
        g.stamp(14, 4, ["#  #  #", "## # ##", "#######", "#######"], "y")
    return g.finish()


# Each special card's face and symbol. credit-card lies on its side.
SPECIAL = {
    "chaos-card": ("#", "many_swirl"),
    "rules-card": ("o", "lines"),
    "a-card-against-humanity": ("#", "pale_lines"),
    "suicide-king": ("o", "sword_and_crown"),
    "get-out-of-jail-free-card": ("y", "open_bars"),
    "question-mark-card": ("o", "question"),
    "holy-card": ("l", "halo"),
    "huge-growth": ("y", "leaf"),
    "ancient-recall": ("b", "scroll"),
    "era-walk": ("g", "hourglass"),
    "wild-card": ("#", "pinwheel"),
}


def special(slug: str) -> list[str]:
    if slug == "credit-card":
        g = Grid()
        g.rect(1, 6, 29, 20, "b")
        for x, y in ((1, 6), (29, 6), (1, 25), (29, 25)):
            g.dot(x, y, ".")
        g.rect(1, 9, 29, 4, "#")
        g.rect(4, 16, 6, 5, "y")
        g.rect(4, 18, 6, 1, "#")
        for x in (13, 18, 23):
            g.rect(x, 18, 3, 2, "o")
        return g.finish()
    face, name = SPECIAL[slug]
    g = card()
    g.rect(7, 2, 18, 27, face)
    if name in ("lines", "pale_lines"):  # words, which need no outline
        SYMBOLS[name](Pen(g, 8, 6, 1))
    else:
        g.paste(drawn(name, 8, 7, 1))
    return g.finish()


# ---------------------------------------------------------------- stones

# The letters of the elder futhark the runes are named after, as strokes in a 10 by 16 box.
RUNES = {
    "hagalaz": [[(1, 0), (1, 16)], [(9, 0), (9, 16)], [(1, 5), (9, 11)]],
    "jera": [[(6, 0), (1, 5), (6, 10)], [(4, 6), (9, 11), (4, 16)]],
    "ehwaz": [[(1, 16), (1, 0), (5, 5), (9, 0), (9, 16)]],
    "dagaz": [[(0, 2), (0, 14), (10, 2), (10, 14), (0, 2)]],
    "ansuz": [[(2, 0), (2, 16)], [(2, 0), (9, 5)], [(2, 6), (9, 11)]],
    "perthro": [[(9, 0), (6, 4), (1, 0), (1, 16), (6, 12), (9, 16)]],
    "berkano": [[(1, 0), (1, 16)], [(1, 0), (8, 4), (1, 8), (8, 12), (1, 16)]],
    "algiz": [[(5, 0), (5, 16)], [(0, 1), (5, 7), (10, 1)]],
}


def rune(slug: str) -> list[str]:
    g = Grid()
    if slug == "rune-shard":
        whole = Pen(g, 0, 0, 1)
        whole.poly("c", (7, 12), (15, 5), (25, 9), (21, 15), (25, 20), (17, 27), (9, 24))
        whole.poly("s", (9, 24), (17, 27), (25, 20), (23, 18), (16, 23), (9, 20))
        whole.line("#", 2, (13, 21), (13, 11), (18, 15))
        return g.finish()
    dark = slug == "black-rune"
    stone = Pen(g, 0, 0, 1)
    stone.poly("#" if dark else "c", (10, 2), (21, 1), (27, 6), (28, 20), (24, 29), (8, 29), (4, 23), (4, 8))
    stone.poly("n" if dark else "s", (24, 29), (8, 29), (4, 23), (8, 26), (21, 26), (25, 18), (26, 5), (28, 20))
    stone.poly("s" if dark else "o", (6, 9), (10, 4), (13, 4), (8, 9), (7, 13), (6, 13))
    g.shade()
    if slug in RUNES:
        for strokes in RUNES[slug]:
            Pen(g, 10.5, 7, 1).line("#", 2.2, *strokes)
    return g.finish()


# Each soul stone's light side, body and shade, and which of the four cuts it has.
SOULS = [
    "lbn0", "org1", "yrd2", "rd#3", "lgn0", "pgd1", "yr#2", "sd#3", "omb1",
    "ypm0", "ols3", "pbg2", "yms1", "sg#0", "ocs2", "lpb3", "mrb1",
]  # fmt: skip
CUTS = [
    ((16, 1), (25, 9), (27, 19), (20, 29), (11, 29), (5, 20), (8, 9)),
    ((9, 3), (22, 3), (28, 11), (16, 29), (4, 11)),
    ((16, 1), (27, 8), (27, 22), (16, 29), (5, 22), (5, 8)),
    ((16, 1), (24, 13), (21, 29), (10, 29), (8, 13)),
]


def soul(place: int) -> list[str]:
    light, body, shade, cut = SOULS[place]
    outline = CUTS[int(cut)]
    g = Grid()
    pen = Pen(g, 0, 0, 1)
    pen.poly(body, *outline)
    middle = (15.5, 14)
    # The left faces catch the light, the lower right ones are in the shade.
    for a, b in zip(outline, outline[1:] + outline[:1], strict=True):
        x, y = (a[0] + b[0]) / 2 - middle[0], (a[1] + b[1]) / 2 - middle[1]
        if x < -2 and y < 6:
            pen.poly(light, a, b, middle)
        elif x + y > 6:
            pen.poly(shade, a, b, middle)
    pen.star("o", 12, 9, 2.6, 0.9, 4)
    return g.finish()


OBJECTS = {"dice-shard": "die_shard", "emergency-contact": "phone", "cracked-key": "cracked_key"}

# ---------------------------------------------------------------- pills

# What each pill does, as the game's own lines say it: a symbol, and an arrow where a number goes up or down.
PILLS = {
    "bad-gas": "cloud",
    "bad-trip": "broken_heart",
    "balls-of-steel": "soul_heart",
    "bombs-are-key": "key",
    "explosive-diarrhea": "bomb",
    "full-health": "full_heart",
    "health-down": "heart-",
    "health-up": "heart+",
    "i-found-pills": "smile",
    "puberty": "grown_up",
    "pretty-fly": "fly",
    "range-down": "reach-",
    "range-up": "reach+",
    "speed-down": "boot-",
    "speed-up": "boot+",
    "tears-down": "drop-",
    "tears-up": "drop+",
    "luck-down": "clover-",
    "luck-up": "clover+",
    "telepills": "swirl",
    "48-hour-energy": "bolt",
    "hematemesis": "blood",
    "paralysis": "frozen",
    "i-can-see-forever": "eye",
    "pheromones": "charm",
    "amnesia": "dead_end",
    "lemon-party": "lemon",
    "r-u-a-wizard": "wizard_hat",
    "percs": "shield",
    "addicted": "broken_shield",
    "re-lax": "pile",
    "question-marks": "question",
    "one-makes-you-larger": "bigger",
    "one-makes-you-small": "smaller",
    "infested": "spider",
    "infested-question": "blue_spider",
    "power-pill": "star",
    "retro-vision": "pixels",
    "friends-till-the-end": "flies",
    "x-lax": "puddle",
    "somethings-wrong": "black_puddle",
    "im-drowsy": "snooze",
    "im-excited": "exclaim",
    "gulp": "ring_gulp",
    "horf": "blast",
    "feels-like-im-walking-on-sunshine": "sun",
    "vurp": "again",
    "shot-speed-down": "streak-",
    "shot-speed-up": "streak+",
    "experimental-pill": "flask",
}


def pill(slug: str) -> list[str]:
    """One capsule for all: the game deals the colours anew each run, so a colour here would tell a lie."""
    name = PILLS[slug]
    symbol = name.rstrip("+-")
    g = Grid()
    capsule = Pen(g, 0, 0, 1)
    capsule.line("c", 9, (6.5, 15.5), (15.5, 6.5))
    capsule.line("o", 7, (6, 15), (15, 6))
    capsule.line("r", 9, (12, 10), (15.5, 6.5))
    capsule.line("d", 2, (15, 13), (19, 9))
    capsule.line("#", 1.4, (7.6, 7.6), (14.4, 14.4))
    capsule.line("R", 1.4, (13.4, 4.8), (15.4, 3.6))
    g.outline()
    badge = drawn(symbol, 12.5, 12.5, 1.08)
    badge.outline()  # twice, so it stands off the capsule
    g.paste(badge)
    if name != symbol:
        up = name.endswith("+")
        arrow = Grid()
        tip = [(4, 0), (8, 5), (5.6, 5), (5.6, 9), (2.4, 9), (2.4, 5), (0, 5)]
        Pen(arrow, 2, 20, 1).poly("m" if up else "r", *(tip if up else [(x, 9 - y) for x, y in tip]))
        arrow.outline()
        g.paste(arrow)
    return g.finish()


# ---------------------------------------------------------------- the guides

ROOMS = {
    "treasure-room": "pedestal",
    "shop": "price_tag",
    "boss-room": "skull_door",
    "devil-room": "horns",
    "angel-room": "halo",
    "sacrifice-room": "spikes",
    "curse-room": "spiked_door",
    "secret-room": "cracked_wall",
    "super-secret-room": "dead_end",
    "ultra-secret-room": "red_door",
    "crawl-space": "ladder",
    "black-market": "heart_price",
    "i-am-error": "glitch",
    "arcade": "slot_machine",
    "library": "books",
    "vault": "safe",
    "dice-room": "die",
    "planetarium": "planet",
    "bedroom": "bed",
    "challenge-room": "crossed_swords",
    "boss-challenge-room": "swords_and_skull",
    "mini-boss-room": "sevens",
    "boss-rush": "skull_clock",
    "beggars": "bowl",
    "curses": "hex_candle",
}

CHALLENGES = {
    "pitch-black": "candle",
    "high-brow": "pile",
    "head-trauma": "bandage",
    "darkness-falls": "moon",
    "the-tank": "arm",
    "solar-system": "orbit",
    "suicide-king": "sword_and_crown",
    "cat-got-your-tongue": "paw",
    "demo-man": "bomb",
    "cursed": "hurt_door",
    "glass-cannon": "rocket",
    "when-life-gives-you-lemons": "lemon",
    "beans": "bean",
    "its-in-the-cards": "hand_of_cards",
    "slow-roll": "snail",
    "computer-savvy": "laser_screen",
    "waka-waka": "magnet",
    "the-host": "spider",
    "the-family-man": "house",
    "purist": "empty_pedestal",
    "xxxxxxxxl": "big_map",
    "speed": "stopwatch",
    "blue-bomber": "blast",
    "pay-to-play": "coin_door",
    "have-a-heart": "empty_heart",
    "i-rule": "crown",
    "brains": "brain",
    "pride-day": "rainbow_drop",
    "onans-streak": "missed",
    "the-guardian": "shield",
    "backasswards": "climb",
    "aprils-fool": "jester",
    "pokey-mans": "tamed",
    "ultra-hard": "skull",
    "pong": "bounce",
    "scat-man": "piles",
    "bloody-mary": "blood",
    "baptism-by-fire": "flame",
    "isaacs-awakening": "sword_and_shield",
    "seeing-double": "two_eyes",
    "pica-run": "ring_gulp",
    "hot-potato": "potato",
    "cantripped": "bag",
    "red-redemption": "red_map",
    "delete-this": "deleted",
}

# How a boss fights, never what it looks like: `emblem` in data/guide-index.json.
EMBLEMS = {
    "worm": "worm",
    "leap": "leap",
    "charge": "charge",
    "flies": "fly",
    "laser": "beam",
    "shots": "shots",
    "split": "split",
    "stomp": "stomp",
    "helpers": "horn",
    "ghost": "ghost",
    "bones": "bone",
    "bombs": "bomb",
    "fire": "flame",
    "spikes": "spikes",
    "rider": "horseshoe",
    "teleport": "shift",
    "pull": "pull",
    "web": "spider",
    "creep": "puddle",
    "coin": "coin",
    "sins": "sevens",
    "wings": "wings",
}


# ---------------------------------------------------------------- beside the game's own lines


def locust() -> list[str]:
    """Seen from the side, facing right: folded wing, the big jumping leg, and the red of Abyss."""
    g = Grid()
    p = Pen(g, 0, 0, 1)
    p.poly("r", (2, 21), (9, 15), (21, 13), (26, 18), (22, 23), (11, 24))
    p.poly("d", (2, 21), (11, 24), (22, 23), (25, 19), (13, 21))
    p.oval("r", 24.5, 14.5, 5, 5.5)
    p.poly("#", (1, 12), (7, 6), (17, 7), (22, 13), (15, 16), (5, 16))
    p.poly("o", (2.5, 12), (7.5, 7), (16.5, 8), (20.5, 13), (15, 15), (5.5, 15))
    p.line("c", 1, (6, 12.5), (17, 12.5))
    p.line("c", 1, (8, 10), (15, 10.5))
    p.oval("o", 26, 13, 2.2, 2.8)
    g.rect(26, 12, 2, 3, "#")
    p.line("#", 5.4, (18, 21), (11, 13))
    p.line("r", 3.2, (18, 21), (11, 13))
    g.finish()
    # The thin parts are ink alone, so they are drawn after the outline.
    for points in (
        [(10, 13), (6, 27), (3, 28)],
        [(11, 13), (7, 27)],
        [(16, 24), (14, 28), (12, 28)],
        [(21, 23), (22, 28), (24, 28)],
        [(25, 21), (28, 25), (28, 28)],
        [(25, 8), (26, 4), (30, 2)],
        [(22, 9), (21, 4), (23, 1)],
    ):
        for (x1, y1), (x2, y2) in zip(points, points[1:], strict=False):
            steps = max(abs(x2 - x1), abs(y2 - y1))
            for i in range(steps + 1):
                g.dot(round(x1 + (x2 - x1) * i / steps), round(y1 + (y2 - y1) * i / steps), "#")
    return ["".join(row) for row in g.cells]


def wisp() -> list[str]:
    """A blue flame with a face."""
    g = Grid()
    p = Pen(g, 0, 0, 1)
    p.poly(
        "b", (16, 2), (19, 6), (20, 10), (23, 11), (25, 7), (27, 13), (28, 20), (25, 26), (19, 29), (13, 29), (7, 26),
        (4, 20), (5, 14), (7, 10), (9, 13), (12, 12), (12, 7),
    )  # fmt: skip
    p.poly("l", (16, 10), (19, 14), (22, 17), (23, 22), (20, 27), (12, 27), (9, 22), (10, 17), (13, 14))
    p.poly("o", (16, 16), (19, 20), (20, 24), (18, 27), (14, 27), (12, 24), (13, 20))
    g.rect(12, 20, 2, 4, "#")
    g.rect(18, 20, 2, 4, "#")
    return g.finish()


def coin() -> list[str]:
    """A penny: Greed Mode's own."""
    g = Grid()
    p = Pen(g, 0, 0, 1)
    p.oval("y", 16, 16, 12, 12.5)
    p.oval("#", 16, 16, 9.4, 9.9)
    p.oval("y", 16, 16, 8.4, 8.9)
    p.line("#", 2.2, (12, 13), (12, 19))
    p.line("#", 2.2, (12.5, 12), (19, 12))
    p.line("#", 2.2, (12.5, 20), (19, 20))
    g.rect(15, 8, 2, 16, "#")
    for x, y in ((7, 11), (6, 12), (6, 13), (8, 9), (9, 8)):
        g.dot(x, y, "o")
    return g.finish()


# ---------------------------------------------------------------- writing them


def png(rows: list[str]) -> bytes:
    """The grid as an RGBA PNG at two pixels a cell."""

    def chunk(tag: bytes, body: bytes) -> bytes:
        return struct.pack(">I", len(body)) + tag + body + struct.pack(">I", zlib.crc32(tag + body))

    raw = b""
    for row in rows:
        line = b"".join((bytes((*COLOURS[c], 255)) if c != "." else bytes(4)) * 2 for c in row)
        raw += (b"\0" + line) * 2
    size = 2 * N
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0))
        + chunk(b"IDAT", zlib.compress(raw, 9))
        + chunk(b"IEND", b"")
    )


def pictures() -> dict[str, list[str]]:
    """Every picture by its file's name under data/sprites/own/. A card or pill with no drawing stops the script."""
    cards = json.loads((DATA / "cards.json").read_text(encoding="utf-8"))
    pills = json.loads((DATA / "pills.json").read_text(encoding="utf-8"))
    souls = [c["slug"] for c in cards if c["type"] == "soul"]
    out = {"pictures/locust": locust(), "pictures/wisp": wisp(), "pictures/coin": coin()}
    for record in cards:
        slug, kind = record["slug"], record["type"]
        if kind in ("tarot", "tarot_reverse"):
            art = tarot(slug)
        elif kind == "suit":
            art = suit(slug)
        elif kind == "special":
            art = special(slug)
        elif kind == "rune":
            art = rune(slug)
        elif kind == "soul":
            art = soul(souls.index(slug))
        else:
            art = alone(OBJECTS[slug])
        out[f"cards/{slug}"] = art
    out |= {f"pills/{r['slug']}": pill(r["slug"]) for r in pills}
    for folder, table in (("rooms", ROOMS), ("challenges", CHALLENGES), ("emblems", EMBLEMS)):
        out |= {f"{folder}/{slug}": alone(name) for slug, name in table.items()}
    return out


if __name__ == "__main__":
    made = pictures()
    for name, rows in made.items():
        file = OUT / f"{name}.png"
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_bytes(png(rows))
    print(f"drew {len(made)} pictures into {OUT}")
