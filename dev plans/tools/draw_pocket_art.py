"""Draws the site's own pictures into data/sprites/pocket/: a card, rune or pill, one per type, and the three
the game's own lines need: an Abyss locust, a Book of Virtues wisp and a coin for Greed Mode.

    python -I "dev plans/tools/draw_pocket_art.py"      (repo root; standard library only)

No source gives the game's own art under a licence the site can use (the picture search in
dev plans/contracts/cards-runes-pills-pages.md), so these are drawn here from nothing but shapes: a 32px
grid, an ink outline with a hard shadow, and the Toy Box colours of web/src/styles/tokens.css, as
web/public/favicon.svg is. They are written at 64px, every pixel doubled, because `npm run sprites` reads
every sprite that way.
"""

from __future__ import annotations

import math
import struct
import zlib
from pathlib import Path

N = 32
OUT = Path(__file__).resolve().parents[2] / "data" / "sprites" / "pocket"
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
}

SUN = [
    "     yy     ",
    "  y  yy  y  ",
    "   y    y   ",
    "    yyyy    ",
    " y yyyyyy y ",
    "yy yyyyyy yy",
    "yy yyyyyy yy",
    " y yyyyyy y ",
    "    yyyy    ",
    "   y    y   ",
    "  y  yy  y  ",
    "     yy     ",
]
MOON = [
    "   yyyy   ",
    "  yyyyyyy ",
    "     yyyyy",
    "      yyyy",
    "       yyy",
    "       yyy",
    "      yyyy",
    "     yyyyy",
    "  yyyyyyy ",
    "   yyyy   ",
]
HEART = [
    "  rrr  rrr  ",
    " rrrrrrrrrr ",
    "rroorrrrrrrr",
    "rrorrrrrrrrr",
    "rrrrrrrrrrrr",
    " rrrrrrrrrr ",
    "  rrrrrrrr  ",
    "   rrrrrr   ",
    "    rrrr    ",
    "     rr     ",
]
PIP = ["rr rr", "rrrrr", " rrr ", "  r  "]
STAR = [
    "     yy     ",
    "     yy     ",
    "    yyyy    ",
    "    yyyy    ",
    "yyyyyyyyyyyy",
    " yyyyyyyyyy ",
    "  yyyyyyyy  ",
    "   yyyyyy   ",
    "  yyyyyyyy  ",
    "  yyy  yyy  ",
    " yyy    yyy ",
    " y        y ",
]
GEM = ["  oo  ", " oooo ", "oooooo", "oooooo", " oooo ", "  oo  "]

Points = list[tuple[float, float]]


class Grid:
    def __init__(self) -> None:
        self.cells = [["."] * N for _ in range(N)]

    def dot(self, x: int, y: int, colour: str) -> None:
        if 0 <= x < N and 0 <= y < N:
            self.cells[y][x] = colour

    def dots(self, points: list[tuple[int, int]], colour: str) -> None:
        for x, y in points:
            self.dot(x, y, colour)

    def rect(self, x: int, y: int, w: int, h: int, colour: str) -> None:
        self.dots([(i, j) for j in range(y, y + h) for i in range(x, x + w)], colour)

    def stamp(self, x: int, y: int, rows: list[str]) -> None:
        for j, row in enumerate(rows):
            for i, colour in enumerate(row):
                if colour != " ":
                    self.dot(x + i, y + j, colour)

    def polygon(self, points: Points, colour: str) -> None:
        """Every cell whose middle is inside (even-odd rule)."""
        for y in range(N):
            for x in range(N):
                inside, px, py = False, x + 0.5, y + 0.5
                for (x1, y1), (x2, y2) in zip(points, points[-1:] + points[:-1], strict=True):
                    if (y1 > py) != (y2 > py) and px < (x2 - x1) * (py - y1) / (y2 - y1) + x1:
                        inside = not inside
                if inside:
                    self.dot(x, y, colour)

    def line(self, x1: float, y1: float, x2: float, y2: float, width: float, colour: str) -> None:
        """Every cell whose middle is within half of `width` of the line."""
        for y in range(N):
            for x in range(N):
                px, py = x + 0.5 - x1, y + 0.5 - y1
                along = (px * (x2 - x1) + py * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2)
                near = max(0.0, min(1.0, along))
                if math.hypot(px - near * (x2 - x1), py - near * (y2 - y1)) <= width / 2:
                    self.dot(x, y, colour)

    def oval(self, cx: float, cy: float, rx: float, ry: float, colour: str) -> None:
        for y in range(N):
            for x in range(N):
                if ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1:
                    self.dot(x, y, colour)

    def stroke(self, points: list[tuple[int, int]]) -> None:
        """A thin ink line through the cells named, one cell wide."""
        for (x1, y1), (x2, y2) in zip(points, points[1:], strict=False):
            steps = max(abs(x2 - x1), abs(y2 - y1))
            for i in range(steps + 1):
                self.dot(round(x1 + (x2 - x1) * i / steps), round(y1 + (y2 - y1) * i / steps), "#")

    def _spread(self, steps: list[tuple[int, int]]) -> None:
        """Ink every clear cell that has a drawn one at any of `steps` from it."""
        was = [row[:] for row in self.cells]
        for y in range(N):
            for x in range(N):
                near = [(x + a, y + b) for a, b in steps if 0 <= x + a < N and 0 <= y + b < N]
                if was[y][x] == "." and any(was[j][i] != "." for i, j in near):
                    self.cells[y][x] = "#"

    def finish(self) -> list[str]:
        """The ink outline, then the hard shadow one cell down and to the right."""
        self._spread([(1, 0), (-1, 0), (0, 1), (0, -1)])
        self._spread([(-1, -1)])
        return self.rows()

    def rows(self) -> list[str]:
        return ["".join(row) for row in self.cells]


def card() -> Grid:
    g = Grid()
    g.rect(7, 2, 18, 27, "o")
    g.dots([(7, 2), (24, 2), (7, 28), (24, 28)], ".")
    return g


def tarot() -> list[str]:
    g = card()
    g.rect(9, 4, 14, 17, "b")
    g.stamp(10, 6, SUN)
    g.rect(9, 22, 14, 5, "l")
    g.rect(12, 24, 8, 1, "#")
    return g.finish()


def tarot_reverse() -> list[str]:
    """The name plate at the top, as on a card held upside down, and night for the sun."""
    g = card()
    g.rect(9, 4, 14, 5, "p")
    g.rect(12, 6, 8, 1, "#")
    g.rect(9, 10, 14, 17, "g")
    g.stamp(11, 13, MOON)
    g.dots([(11, 15), (12, 17), (13, 20)], "o")
    return g.finish()


def suit() -> list[str]:
    g = card()
    g.stamp(10, 11, HEART)
    g.stamp(8, 4, PIP)
    g.stamp(19, 23, PIP[::-1])
    return g.finish()


def special() -> list[str]:
    g = card()
    g.rect(9, 4, 14, 23, "r")
    g.stamp(10, 9, STAR)
    g.dots([(10, 5), (21, 5), (10, 25), (21, 25)], "o")
    return g.finish()


def rune() -> list[str]:
    """A stone with raido, a letter of the elder futhark, cut into it."""
    g = Grid()
    g.polygon([(10, 3), (21, 2), (26, 7), (27, 20), (23, 29), (9, 29), (5, 23), (5, 9)], "c")
    g.polygon([(23, 29), (9, 29), (5, 23), (9, 25), (21, 25), (25, 17), (26, 7), (27, 20)], "s")
    g.rect(12, 7, 2, 17, "#")
    for i in range(6):
        g.rect(14 + i, 7 + i, 1, 2, "#")
        g.rect(19 - i, 13 + i, 1, 2, "#")
        g.rect(15 + i, 17 + i, 1, 2, "#")
    g.dots([(9, 7), (8, 8), (8, 9), (8, 10)], "o")
    return g.finish()


def soul() -> list[str]:
    g = Grid()
    g.polygon([(16, 2), (24, 9), (26, 18), (20, 28), (12, 29), (6, 21), (8, 10)], "b")
    g.polygon([(16, 2), (8, 10), (6, 21), (12, 17), (16, 10)], "l")
    g.polygon([(26, 18), (20, 28), (12, 29), (17, 23)], "n")
    g.polygon([(16, 10), (12, 17), (17, 23), (22, 17)], "m")
    g.rect(10, 11, 1, 4, "o")
    g.rect(11, 9, 1, 3, "o")
    g.rect(15, 15, 2, 2, "o")
    return g.finish()


def object_() -> list[str]:
    g = Grid()
    g.polygon([(12, 11), (20, 11), (26, 18), (27, 25), (23, 29), (9, 29), (5, 25), (6, 18)], "y")
    g.polygon([(8, 3), (12, 5), (16, 3), (20, 5), (24, 3), (20, 10), (12, 10)], "y")
    g.rect(11, 10, 10, 2, "r")
    g.rect(20, 12, 2, 4, "r")
    g.rect(22, 15, 2, 2, "r")
    g.dots([(10, 16), (9, 17), (9, 18), (8, 19), (8, 20), (8, 21)], "o")
    g.stamp(13, 18, GEM)
    return g.finish()


def pill() -> list[str]:
    g = Grid()
    ax, ay, bx, by, radius = 10.5, 21.5, 21.5, 10.5, 6.8
    for y in range(N):
        for x in range(N):
            px, py = x + 0.5, y + 0.5
            along = ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)
            near = max(0.0, min(1.0, along))
            if math.hypot(px - ax - near * (bx - ax), py - ay - near * (by - ay)) <= radius:
                shaded = px + py > ax + ay + 6
                g.dot(x, y, ("d" if shaded else "r") if along > 0.5 else ("c" if shaded else "o"))
    g.dots([(17, 9), (18, 8), (19, 7), (20, 7)], "o")
    half = [row[:] for row in g.cells]
    for y in range(N):  # the seam: the white half's last cells before the red one
        for x in range(N):
            if half[y][x] in "oc" and abs((x - y) - (ax - ay) - 11) < 2.1:
                if any(half[y + b][x + a] in "rd" for a, b in ((1, 0), (0, -1))):
                    g.dot(x, y, "#")
    return g.finish()


def locust() -> list[str]:
    """Seen from the side, facing right: folded wing, the big jumping leg, and the red of Abyss."""
    g = Grid()
    g.polygon([(2, 21), (9, 15), (21, 13), (26, 18), (22, 23), (11, 24)], "r")
    g.polygon([(2, 21), (11, 24), (22, 23), (25, 19), (13, 21)], "d")
    g.oval(24.5, 14.5, 5, 5.5, "r")
    g.polygon([(1, 12), (7, 6), (17, 7), (22, 13), (15, 16), (5, 16)], "#")
    g.polygon([(2.5, 12), (7.5, 7), (16.5, 8), (20.5, 13), (15, 15), (5.5, 15)], "o")
    g.line(6, 12.5, 17, 12.5, 1, "c")
    g.line(8, 10, 15, 10.5, 1, "c")
    g.oval(26, 13, 2.2, 2.8, "o")
    g.rect(26, 12, 2, 3, "#")
    g.line(18, 21, 11, 13, 5.4, "#")
    g.line(18, 21, 11, 13, 3.2, "r")
    g.finish()
    # The thin parts are ink alone, so they are drawn after the outline.
    g.stroke([(10, 13), (6, 27), (3, 28)])
    g.stroke([(11, 13), (7, 27)])
    g.stroke([(16, 24), (14, 28), (12, 28)])
    g.stroke([(21, 23), (22, 28), (24, 28)])
    g.stroke([(25, 21), (28, 25), (28, 28)])
    g.stroke([(25, 8), (26, 4), (30, 2)])
    g.stroke([(22, 9), (21, 4), (23, 1)])
    return g.rows()


def wisp() -> list[str]:
    """A blue flame with a face."""
    g = Grid()
    g.polygon(
        [(16, 2), (19, 6), (20, 10), (23, 11), (25, 7), (27, 13), (28, 20), (25, 26), (19, 29), (13, 29), (7, 26),
         (4, 20), (5, 14), (7, 10), (9, 13), (12, 12), (12, 7)],
        "b",
    )
    g.polygon([(16, 10), (19, 14), (22, 17), (23, 22), (20, 27), (12, 27), (9, 22), (10, 17), (13, 14)], "l")
    g.polygon([(16, 16), (19, 20), (20, 24), (18, 27), (14, 27), (12, 24), (13, 20)], "o")
    g.rect(12, 20, 2, 4, "#")
    g.rect(18, 20, 2, 4, "#")
    return g.finish()


def coin() -> list[str]:
    """A penny: Greed Mode's own."""
    g = Grid()
    g.oval(16, 16, 12, 12.5, "y")
    g.oval(16, 16, 9.4, 9.9, "#")
    g.oval(16, 16, 8.4, 8.9, "y")
    g.line(12, 13, 12, 19, 2.2, "#")
    g.line(12.5, 12, 19, 12, 2.2, "#")
    g.line(12.5, 20, 19, 20, 2.2, "#")
    g.rect(15, 8, 2, 16, "#")
    g.dots([(7, 11), (6, 12), (6, 13), (8, 9), (9, 8)], "o")
    return g.finish()


# By the type data/cards.json gives a card, then the names of web/sprite-config.json's `pictures`.
ART = {
    "tarot": tarot,
    "tarot_reverse": tarot_reverse,
    "suit": suit,
    "special": special,
    "rune": rune,
    "soul": soul,
    "object": object_,
    "pill": pill,
    "locust": locust,
    "wisp": wisp,
    "coin": coin,
}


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


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for name, draw in ART.items():
        (OUT / f"{name}.png").write_bytes(png(draw()))
    print(f"drew {len(ART)} pictures into {OUT}")
