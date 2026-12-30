"""The symbols draw_own_art.py puts on cards, pills, rooms, challenges and boss emblems.

Each is a plain thing (a sun, a key, a ladder) drawn from shapes in a 16 by 16 box and scaled to where it goes.
None is a copy of the game's art, and none draws one of its characters or bosses: a boss gets the symbol of how
it fights. Colours are the letters of draw_own_art.py's COLOURS.
"""

from __future__ import annotations

import math
from collections.abc import Callable

N = 32
# Each colour's lit and shaded neighbour. Ink has none.
RAMP = {
    "o": ("o", "c"), "c": ("o", "s"), "s": ("c", "k"), "k": ("s", "#"), "y": ("Y", "w"), "w": ("y", "W"),
    "r": ("R", "d"), "d": ("r", "D"), "m": ("M", "e"), "b": ("l", "n"), "n": ("b", "B"), "l": ("L", "b"),
    "g": ("p", "G"), "p": ("P", "g"),
}  # fmt: skip
Point = tuple[float, float]


class Grid:
    """A 32px picture, one letter per cell, "." for clear."""

    def __init__(self) -> None:
        self.cells = [["."] * N for _ in range(N)]

    def dot(self, x: int, y: int, colour: str) -> None:
        if 0 <= x < N and 0 <= y < N:
            self.cells[y][x] = colour

    def rect(self, x: int, y: int, w: int, h: int, colour: str) -> None:
        for j in range(y, y + h):
            for i in range(x, x + w):
                self.dot(i, j, colour)

    def stamp(self, x: int, y: int, rows: list[str], colour: str) -> None:
        for j, row in enumerate(rows):
            for i, mark in enumerate(row):
                if mark != " ":
                    self.dot(x + i, y + j, colour)

    def fill(self, inside: Callable[[float, float], bool], colour: str) -> None:
        """Every cell whose middle is inside."""
        for y in range(N):
            for x in range(N):
                if inside(x + 0.5, y + 0.5):
                    self.cells[y][x] = colour

    def paste(self, other: Grid) -> None:
        for y in range(N):
            for x in range(N):
                if other.cells[y][x] != ".":
                    self.cells[y][x] = other.cells[y][x]

    def turned(self, x: int, y: int, w: int, h: int) -> None:
        """Turn the box upside down, as a card held the other way round."""
        box = [self.cells[j][x : x + w] for j in range(y, y + h)]
        for j, row in enumerate(reversed(box)):
            self.cells[y + j][x : x + w] = row[::-1]

    def spread(self, steps: list[tuple[int, int]]) -> None:
        """Ink every clear cell that has a drawn one at any of `steps` from it."""
        was = [row[:] for row in self.cells]
        for y in range(N):
            for x in range(N):
                near = [(x + a, y + b) for a, b in steps if 0 <= x + a < N and 0 <= y + b < N]
                if was[y][x] == "." and any(was[j][i] != "." for i, j in near):
                    self.cells[y][x] = "#"

    def shade(self, small: bool = False) -> None:
        """Light from the top left: each patch of one colour gets a lit edge there and a shaded one opposite,
        where it is thick enough to carry them. A small symbol takes less, or it turns to noise."""
        lit, shaded = (7, 8) if small else (6, 4)
        was = [row[:] for row in self.cells]

        def reach(x: int, y: int, step: int) -> int:
            n, colour = 0, was[y][x]
            while 0 <= x + step * (n + 1) < N and 0 <= y + step * (n + 1) < N:
                if was[y + step * (n + 1)][x + step * (n + 1)] != colour:
                    break
                n += 1
            return n

        for y in range(N):
            for x in range(N):
                if was[y][x] not in RAMP:
                    continue
                before, after = reach(x, y, -1), reach(x, y, 1)
                light, dark = RAMP[was[y][x]]
                thick = before + after + 1
                if after < (3 if thick >= 12 else 2 if thick >= 7 and not small else 1) and thick >= shaded:
                    self.cells[y][x] = dark
                elif before < 1 and thick >= lit:
                    self.cells[y][x] = light

    def outline(self) -> None:
        self.spread([(1, 0), (-1, 0), (0, 1), (0, -1)])

    def finish(self) -> list[str]:
        """The ink outline, then the hard shadow one cell down and to the right."""
        self.outline()
        self.spread([(-1, -1)])
        return ["".join(row) for row in self.cells]


class Pen:
    """Draws in a 16 by 16 box that is placed and scaled onto a grid."""

    def __init__(self, grid: Grid, x: float, y: float, scale: float) -> None:
        self.grid, self.x, self.y, self.scale = grid, x, y, scale

    def at(self, x: float, y: float) -> Point:
        return self.x + x * self.scale, self.y + y * self.scale

    def poly(self, colour: str, *points: Point) -> None:
        placed = [self.at(*p) for p in points]

        def inside(px: float, py: float) -> bool:
            odd = False
            for (x1, y1), (x2, y2) in zip(placed, placed[-1:] + placed[:-1], strict=True):
                if (y1 > py) != (y2 > py) and px < (x2 - x1) * (py - y1) / (y2 - y1) + x1:
                    odd = not odd
            return odd

        self.grid.fill(inside, colour)

    def box(self, colour: str, x: float, y: float, w: float, h: float) -> None:
        self.poly(colour, (x, y), (x + w, y), (x + w, y + h), (x, y + h))

    def oval(self, colour: str, cx: float, cy: float, rx: float, ry: float | None = None) -> None:
        (px, py), sx, sy = self.at(cx, cy), rx * self.scale, (ry or rx) * self.scale
        self.grid.fill(lambda x, y: ((x - px) / sx) ** 2 + ((y - py) / sy) ** 2 <= 1, colour)

    def ring(self, colour: str, cx: float, cy: float, outer: float, inner: float, squash: float = 1) -> None:
        (px, py), a, b = self.at(cx, cy), outer * self.scale, inner * self.scale
        self.grid.fill(
            lambda x, y: b * b <= (x - px) ** 2 + ((y - py) / squash) ** 2 <= a * a,
            colour,
        )

    def line(self, colour: str, width: float, *points: Point) -> None:
        reach = max(width * self.scale, 1.0) / 2
        placed = [self.at(*p) for p in points]
        for (x1, y1), (x2, y2) in zip(placed, placed[1:], strict=False):
            length = (x2 - x1) ** 2 + (y2 - y1) ** 2 or 1e-9

            def near(px: float, py: float, a: Point = (x1, y1), b: Point = (x2, y2), sq: float = length) -> bool:
                along = max(0.0, min(1.0, ((px - a[0]) * (b[0] - a[0]) + (py - a[1]) * (b[1] - a[1])) / sq))
                return math.hypot(px - a[0] - along * (b[0] - a[0]), py - a[1] - along * (b[1] - a[1])) <= reach

            self.grid.fill(near, colour)

    def curve(
        self, colour: str, width: float, cx: float, cy: float, r: float, start: float, end: float, grow: float = 0
    ) -> None:
        """An arc from `start` to `end` degrees (0 is right, 90 is down); `grow` opens it into a spiral."""
        steps = max(8, int(abs(end - start) / 12))
        points = []
        for i in range(steps + 1):
            t = i / steps
            angle, radius = math.radians(start + (end - start) * t), r + grow * t
            points.append((cx + radius * math.cos(angle), cy + radius * math.sin(angle)))
        self.line(colour, width, *points)

    def star(self, colour: str, cx: float, cy: float, outer: float, inner: float, points: int = 5) -> None:
        corners = []
        for i in range(points * 2):
            angle, r = math.pi * i / points - math.pi / 2, inner if i % 2 else outer
            corners.append((cx + r * math.cos(angle), cy + r * math.sin(angle)))
        self.poly(colour, *corners)


Symbol = Callable[[Pen], None]
SYMBOLS: dict[str, Symbol] = {}


def symbol(draw: Symbol) -> Symbol:
    SYMBOLS[draw.__name__.rstrip("_")] = draw
    return draw


# ---------------------------------------------------------------- sky and weather


@symbol
def sun(p: Pen) -> None:
    p.star("y", 8, 8, 8, 4.6, 8)
    p.oval("o", 8, 8, 2.6)


@symbol
def moon(p: Pen) -> None:
    outer, inner = p.at(7.5, 8), p.at(11, 6.4)
    a, b = 7.2 * p.scale, 6 * p.scale
    p.grid.fill(
        lambda x, y: math.hypot(x - outer[0], y - outer[1]) <= a and math.hypot(x - inner[0], y - inner[1]) > b, "y"
    )


@symbol
def star(p: Pen) -> None:
    p.star("y", 8, 8.6, 8, 3.6)


@symbol
def bolt(p: Pen) -> None:
    p.poly("y", (10, 0), (2.5, 9), (7, 9), (5, 16), (13.5, 6), (9, 6))


@symbol
def flame(p: Pen) -> None:
    p.poly("r", (8.5, 0), (12, 5), (14, 9), (13, 13.5), (9.5, 16), (6, 16), (3, 13.5), (2, 9.5), (4.5, 6), (6, 8))
    p.poly("y", (8.3, 7), (11, 11), (10, 14.5), (6.2, 14.5), (5.2, 11.5))


@symbol
def cloud(p: Pen) -> None:
    p.oval("m", 5, 9.5, 4.6, 4.2)
    p.oval("m", 10.6, 8.4, 5, 5)
    p.oval("m", 8, 11, 6.6, 3.4)
    p.oval("o", 9.6, 6.6, 1.5)


@symbol
def planet(p: Pen) -> None:
    p.oval("g", 8, 8, 5)
    p.oval("p", 6.6, 6.4, 1.8)
    p.line("y", 1.5, (0.6, 11.6), (15.4, 4.4))


@symbol
def orbit(p: Pen) -> None:
    p.ring("s", 8, 8, 7.6, 6.6)
    p.oval("y", 8, 8, 3)
    p.oval("b", 13.4, 3.4, 2.2)
    p.oval("r", 2.6, 12.2, 2.2)


@symbol
def snail(p: Pen) -> None:
    p.line("m", 3, (2, 14.2), (12.8, 14.2))
    p.line("m", 2.8, (12.6, 13.6), (13.6, 8.6))
    p.line("m", 1, (13, 8), (12, 4.4))
    p.line("m", 1, (14, 8), (15.2, 4.6))
    p.oval("#", 14.2, 8.8, 0.7)
    p.oval("y", 6.8, 7.8, 5.6)
    p.curve("w", 1.3, 6.8, 7.8, 0.6, 0, 560, 3.6)


# ---------------------------------------------------------------- the body


@symbol
def heart(p: Pen) -> None:
    p.oval("r", 4.4, 5, 4.4)
    p.oval("r", 11.6, 5, 4.4)
    p.poly("r", (0.4, 7), (15.6, 7), (8, 15.6))
    p.oval("o", 4, 4, 1.4)


@symbol
def soul_heart(p: Pen) -> None:
    p.oval("b", 4.4, 5, 4.4)
    p.oval("b", 11.6, 5, 4.4)
    p.poly("b", (0.4, 7), (15.6, 7), (8, 15.6))
    p.oval("l", 4, 4, 1.6)


@symbol
def charm(p: Pen) -> None:
    p.oval("p", 4.4, 5, 4.4)
    p.oval("p", 11.6, 5, 4.4)
    p.poly("p", (0.4, 7), (15.6, 7), (8, 15.6))
    p.star("o", 8, 7, 4, 1.4, 4)


@symbol
def broken_heart(p: Pen) -> None:
    heart(p)
    p.line("#", 1.6, (8.5, 1), (6.5, 5), (9.5, 8), (7.4, 11), (8, 15))


@symbol
def empty_heart(p: Pen) -> None:
    heart(p)
    p.oval("#", 4.8, 5.4, 2.8)
    p.oval("#", 11.2, 5.4, 2.8)
    p.poly("#", (2.6, 7.2), (13.4, 7.2), (8, 13))


@symbol
def full_heart(p: Pen) -> None:
    heart(p)
    p.box("o", 6.8, 3.6, 2.4, 8)
    p.box("o", 4, 6.4, 8, 2.4)


@symbol
def eye(p: Pen) -> None:
    p.poly("o", (0, 8), (4, 3.6), (8, 2.4), (12, 3.6), (16, 8), (12, 12.4), (8, 13.6), (4, 12.4))
    p.oval("b", 8, 8, 4)
    p.oval("#", 8, 8, 1.9)


@symbol
def two_eyes(p: Pen) -> None:
    for x in (4, 12):
        p.oval("o", x, 8, 3.8, 5)
        p.oval("#", x + 0.4, 9, 1.7, 2.2)


@symbol
def brain(p: Pen) -> None:
    for x, y in ((4.4, 6), (8, 4.4), (11.6, 6), (3.8, 10), (12.2, 10), (8, 10.6)):
        p.oval("p", x, y, 3.7)
    p.line("g", 1.1, (8, 1.4), (8, 14))
    p.line("g", 1, (3, 7), (5.6, 8), (5, 11))
    p.line("g", 1, (13, 7), (10.4, 8), (11, 11))


@symbol
def skull(p: Pen) -> None:
    p.oval("o", 8, 6.6, 7, 6.4)
    p.box("o", 4.4, 10, 7.2, 5.4)
    p.oval("#", 5, 7, 1.9, 2.1)
    p.oval("#", 11, 7, 1.9, 2.1)
    p.box("#", 7.5, 9.8, 1, 1.6)
    p.box("#", 6.2, 13, 0.9, 2.4)
    p.box("#", 8.9, 13, 0.9, 2.4)


@symbol
def bone(p: Pen) -> None:
    p.line("o", 3, (4, 12), (12, 4))
    for x, y in ((2.6, 11), (5, 13.4), (11, 2.6), (13.4, 5)):
        p.oval("o", x, y, 2.4)


@symbol
def drop(p: Pen) -> None:
    p.poly("b", (8, 0), (12.6, 7.6), (3.4, 7.6))
    p.oval("b", 8, 10.4, 5.4)
    p.oval("l", 6, 10.6, 1.5, 2.4)


@symbol
def blood(p: Pen) -> None:
    p.poly("r", (8, 0), (12.6, 7.6), (3.4, 7.6))
    p.oval("r", 8, 10.4, 5.4)
    p.oval("o", 6, 10.6, 1.3, 2.2)


@symbol
def rainbow_drop(p: Pen) -> None:
    drop(p)
    for y, colour in ((5.2, "r"), (7.4, "y"), (9.6, "m"), (11.8, "g")):
        p.box(colour, 4.6 if y > 7 else 6, y, 6.8 if y > 7 else 4, 1.7)


@symbol
def arm(p: Pen) -> None:
    """A weight, for strength."""
    p.box("s", 3, 6.6, 10, 2.8)
    p.box("r", 1.4, 3, 3.4, 10)
    p.box("r", 11.2, 3, 3.4, 10)
    p.box("d", 0, 5, 1.6, 6)
    p.box("d", 14.4, 5, 1.6, 6)


# ---------------------------------------------------------------- animals and plants


@symbol
def fly(p: Pen) -> None:
    for side in (-1, 1):
        p.poly("l", (8, 7), (8 + side * 7.6, 1), (8 + side * 7.8, 6), (8 + side * 3, 9))
    p.oval("k", 8, 11, 3.6, 4.8)
    p.box("s", 4.8, 10.4, 6.4, 1.1)
    p.box("s", 5, 12.8, 6, 1.1)
    p.oval("s", 8, 6, 3.4, 2.8)
    p.oval("r", 6, 5.6, 1.6)
    p.oval("r", 10, 5.6, 1.6)


@symbol
def flies(p: Pen) -> None:
    for x, y in ((4, 4.4), (12, 6), (6.4, 12)):
        p.oval("l", x - 2, y - 1.6, 1.9, 1.5)
        p.oval("l", x + 2, y - 1.6, 1.9, 1.5)
        p.oval("b", x, y + 0.6, 2, 2.4)


def _spider(p: Pen, body: str, legs: str) -> None:
    for side in (-1, 1):
        for knee, foot in (((5, 1.5), (7.4, 4)), ((6, 6), (8, 8.6)), ((5, 11), (7, 15))):
            p.line(legs, 1.3, (8, 8), (8 + side * knee[0], knee[1]), (8 + side * foot[0], foot[1]))
    p.oval(body, 8, 9, 4.2, 4.6)
    p.oval("o", 6.4, 7.6, 1.2)
    p.oval("o", 9.6, 7.6, 1.2)


@symbol
def spider(p: Pen) -> None:
    _spider(p, "g", "G")


@symbol
def blue_spider(p: Pen) -> None:
    _spider(p, "b", "n")


@symbol
def paw(p: Pen) -> None:
    p.oval("s", 8, 11, 4.6, 4.2)
    for x, y in ((2.6, 7), (6, 3.4), (10, 3.4), (13.4, 7)):
        p.oval("s", x, y, 1.9, 2.5)


@symbol
def tamed(p: Pen) -> None:
    """A round beast with a heart beside it: on your side."""
    p.poly("m", (1, 10), (0.8, 3), (5, 6.4))
    p.poly("m", (12, 10), (11.8, 3.6), (7.4, 6.4))
    p.oval("m", 6.4, 10.4, 6, 5)
    p.oval("#", 4.2, 9.4, 1, 1.3)
    p.oval("#", 8.6, 9.4, 1, 1.3)
    p.curve("#", 0.9, 6.4, 11, 1.7, 20, 160)
    p.oval("r", 12.4, 2.2, 1.6)
    p.oval("r", 14.8, 2.2, 1.6)
    p.poly("r", (10.9, 2.7), (16.3, 2.7), (13.6, 6.2))


@symbol
def worm(p: Pen) -> None:
    p.curve("p", 4.6, 8, 5.4, 3.6, 180, 360)
    p.line("p", 4.6, (4.4, 5.4), (4.4, 15))
    p.line("p", 4.6, (11.6, 5.4), (11.6, 9))
    p.line("g", 0.9, (2.2, 8), (6.6, 8))
    p.line("g", 0.9, (2.2, 11), (6.6, 11))
    p.oval("#", 11, 8.6, 0.9)
    p.oval("#", 13, 8.6, 0.9)
    p.box("d", 0, 14, 16, 2)


@symbol
def leaf(p: Pen) -> None:
    p.poly("m", (8, 0), (13, 5), (13.4, 9.6), (8, 13), (2.6, 9.6), (3, 5))
    p.line("#", 1, (8, 3.4), (8, 16))
    p.line("#", 0.8, (8, 8), (11, 5.4))
    p.line("#", 0.8, (8, 10), (5, 7.4))


@symbol
def clover(p: Pen) -> None:
    for x, y in ((5, 5), (11, 5), (5, 10), (11, 10)):
        p.oval("m", x, y, 3.3)
    p.line("m", 1.4, (8, 8), (9.4, 15.6))
    p.oval("#", 8, 7.6, 0.9)


@symbol
def flower(p: Pen) -> None:
    p.line("m", 1.6, (8, 8), (8, 16))
    p.poly("m", (8, 13.6), (12.4, 10.6), (12, 13.6))
    for i in range(5):
        a = math.radians(72 * i - 90)
        p.oval("p", 8 + 3.6 * math.cos(a), 5.6 + 3.6 * math.sin(a), 2.5)
    p.oval("y", 8, 5.6, 2)


@symbol
def lemon(p: Pen) -> None:
    p.oval("y", 8, 8.6, 6.4, 5)
    p.poly("y", (13, 6.6), (16, 8.6), (13, 10.6))
    p.poly("y", (3, 6.6), (0, 8.6), (3, 10.6))
    p.oval("o", 5.8, 6.6, 1.7, 1)
    p.poly("m", (8, 3.8), (11, 0.4), (13, 2.6))


@symbol
def bean(p: Pen) -> None:
    p.curve("d", 6.4, 8, 10.4, 4.6, 200, 340)
    p.curve("r", 3.4, 7.6, 9.6, 4.6, 205, 300)


@symbol
def potato(p: Pen) -> None:
    """With a lit fuse."""
    p.oval("y", 7.4, 10, 6.8, 5.2)
    for x, y in ((4.6, 9), (8.4, 11.6), (10.6, 8.4)):
        p.oval("d", x, y, 0.8)
    p.line("#", 1.1, (10, 5.6), (12, 2.6))
    p.star("r", 13, 2, 3, 1.3, 6)


# ---------------------------------------------------------------- things


@symbol
def key(p: Pen) -> None:
    p.ring("y", 4.6, 5, 4.4, 1.9)
    p.line("y", 2.2, (7.4, 7.8), (14.4, 14.8))
    p.line("y", 2, (11, 11.4), (13.4, 9))
    p.line("y", 2, (13.4, 13.8), (15.6, 11.6))


@symbol
def red_key(p: Pen) -> None:
    p.ring("r", 4.6, 5, 4.4, 1.9)
    p.line("r", 2.2, (7.4, 7.8), (14.4, 14.8))
    p.line("r", 2, (11, 11.4), (13.4, 9))
    p.line("r", 2, (13.4, 13.8), (15.6, 11.6))


@symbol
def cracked_key(p: Pen) -> None:
    red_key(p)
    p.line("#", 1.3, (7, 11.4), (9.4, 10), (9, 8), (12, 6.6))


@symbol
def crossed_keys(p: Pen) -> None:
    for side in (1, -1):
        p.ring("y", 8 - side * 4.6, 3.4, 3.2, 1.2)
        p.line("y", 1.8, (8 - side * 2.6, 5.4), (8 + side * 5.6, 14.6))
        p.line("y", 1.6, (8 + side * 3.6, 12.4), (8 + side * 6, 10.6))


@symbol
def bomb(p: Pen) -> None:
    p.oval("n", 7.4, 9.8, 6)
    p.oval("l", 5.2, 7.6, 1.5)
    p.line("s", 1.4, (10.6, 5), (12.4, 2.6))
    p.star("y", 13.4, 2.2, 2.8, 1.2, 6)


@symbol
def blast(p: Pen) -> None:
    p.star("r", 8, 8, 8, 4.8, 9)
    p.star("y", 8, 8, 5.6, 3.2, 9)
    p.oval("o", 8, 8, 2.1)


@symbol
def coin(p: Pen) -> None:
    p.oval("y", 8, 8, 7)
    p.ring("#", 8, 8, 5.2, 4.4)
    p.box("#", 7.2, 5.4, 1.6, 5.2)


@symbol
def price_tag(p: Pen) -> None:
    p.poly("m", (0.6, 8), (7, 1.4), (15, 1.4), (15, 9), (8.4, 15.4))
    p.oval("#", 12.2, 4.2, 1.3)
    p.line("o", 1.4, (5.4, 8.4), (8.2, 11.2))
    p.line("o", 1.4, (7.8, 6), (10.6, 8.8))


@symbol
def heart_price(p: Pen) -> None:
    price_tag(p)
    p.poly("m", (4, 8), (8, 4), (11.4, 8), (8, 12))
    p.oval("r", 6.6, 7.4, 1.6)
    p.oval("r", 9.4, 7.4, 1.6)
    p.poly("r", (5.1, 8), (10.9, 8), (8, 11.6))


@symbol
def bowl(p: Pen) -> None:
    """A begging bowl and a coin on its way in."""
    p.oval("y", 8, 3.6, 3.4)
    p.box("#", 7.5, 2.2, 1, 2.8)
    p.poly("d", (0.6, 8.6), (15.4, 8.6), (12.6, 15), (3.4, 15))
    p.box("r", 0.6, 8, 14.8, 2)


@symbol
def chest(p: Pen) -> None:
    p.box("d", 1, 7, 14, 7.6)
    p.poly("r", (1, 7.4), (2, 3.4), (4.4, 2), (11.6, 2), (14, 3.4), (15, 7.4))
    p.box("y", 1, 6.6, 14, 1.5)
    p.box("y", 6.4, 5.6, 3.2, 4.6)
    p.box("#", 7.5, 7.4, 1, 1.6)


@symbol
def pedestal(p: Pen) -> None:
    """A stand with a prize over it."""
    p.box("c", 2.6, 10.2, 10.8, 2)
    p.box("s", 4.2, 12, 7.6, 2)
    p.box("c", 2, 13.8, 12, 2)
    p.star("y", 8, 4.8, 4.8, 2.1)


@symbol
def empty_pedestal(p: Pen) -> None:
    p.box("c", 1.6, 7.6, 12.8, 2.4)
    p.box("s", 3.6, 10, 8.8, 3)
    p.box("c", 1, 13, 14, 2.6)
    p.line("s", 0.9, (5, 1), (5, 4.6))
    p.line("s", 0.9, (8, 0), (8, 4.6))
    p.line("s", 0.9, (11, 1), (11, 4.6))


@symbol
def crown(p: Pen) -> None:
    p.poly("y", (1, 13), (0.6, 4), (4.6, 8), (8, 1.6), (11.4, 8), (15.4, 4), (15, 13))
    p.box("d", 1, 11.6, 14, 2.2)
    p.oval("r", 8, 8.8, 1.3)


@symbol
def sword(p: Pen) -> None:
    p.poly("c", (15.6, 0.4), (15, 4.6), (6.8, 12), (4.4, 9.4), (11.6, 1))
    p.line("s", 0.9, (14.4, 1.8), (6.4, 10))
    p.line("y", 1.9, (3, 8), (8.2, 13.2))
    p.line("d", 2, (4.6, 11.6), (1.6, 14.6))


@symbol
def crossed_swords(p: Pen) -> None:
    for side in (1, -1):
        p.line("c", 2, (8 - side * 6, 1.6), (8 + side * 3.6, 11.4))
        p.line("y", 1.5, (8 + side * 1.4, 13), (8 + side * 5.4, 9.2))
        p.line("d", 1.7, (8 + side * 4, 12), (8 + side * 6.4, 14.6))


@symbol
def sword_and_crown(p: Pen) -> None:
    p.line("c", 2.2, (8, 0.6), (8, 9))
    p.line("s", 1, (8, 1), (8, 9))
    p.poly("y", (1.6, 15), (1.2, 7.4), (4.8, 10.4), (8, 6.6), (11.2, 10.4), (14.8, 7.4), (14.4, 15))
    p.oval("r", 8, 12, 1.4)


@symbol
def shield(p: Pen) -> None:
    p.poly("b", (8, 0.4), (14.6, 2.6), (14.2, 9), (8, 15.8), (1.8, 9), (1.4, 2.6))
    p.poly("l", (8, 2.6), (8, 13), (3.7, 8.4), (3.4, 4))


@symbol
def broken_shield(p: Pen) -> None:
    shield(p)
    p.line("#", 1.6, (9.4, 0.6), (6.8, 5), (10, 8), (7, 11.4), (8.4, 15.4))


@symbol
def sword_and_shield(p: Pen) -> None:
    p.line("c", 2.2, (14.4, 1.4), (7, 10))
    p.line("y", 1.6, (10.2, 9.8), (14, 12.8))
    p.poly("b", (6, 4), (11.4, 6), (10.8, 11), (6, 16), (1, 11), (0.6, 6))
    p.poly("l", (6, 6), (6, 13.4), (2.6, 10), (2.4, 7))


@symbol
def scythe(p: Pen) -> None:
    p.line("d", 1.7, (12.6, 1.4), (6, 15.4))
    p.poly("c", (13.4, 0.6), (13, 4), (7.6, 4.2), (0.8, 9.4), (3, 3.6), (8, 0.8))


@symbol
def fork(p: Pen) -> None:
    """A pitchfork and flames."""
    p.line("r", 1.8, (8, 4), (8, 15.6))
    p.line("r", 1.8, (2.6, 1), (2.6, 5), (5, 7.4), (11, 7.4), (13.4, 5), (13.4, 1))
    p.line("r", 1.8, (8, 0.8), (8, 6))


@symbol
def horns(p: Pen) -> None:
    """A deal to sign: horns over a contract with a red seal."""
    for side in (-1, 1):
        p.poly("r", (8 + side * 2, 4.6), (8 + side * 5.6, 4.4), (8 + side * 7.6, 0), (8 + side * 3.8, 1.6))
    p.box("o", 3, 3.6, 10, 11)
    p.box("c", 1.8, 13, 12.4, 2.6)
    for y, w in ((5.8, 7), (7.8, 5), (9.8, 6)):
        p.box("s", 4.6, y, w, 0.9)
    p.oval("r", 11.4, 12, 2.4)


@symbol
def halo(p: Pen) -> None:
    p.ring("y", 8, 2.6, 5, 3.1, 0.46)
    for side in (-1, 1):
        for reach, y, colour in ((7.4, 6.4, "o"), (6.4, 9.4, "c"), (4.8, 12.2, "o")):
            p.line(colour, 2.6, (8 + side * 1.6, y + 2.2), (8 + side * reach, y))


@symbol
def wings(p: Pen) -> None:
    for side in (-1, 1):
        for reach, y, colour in ((7.4, 2.4, "o"), (6.8, 6.2, "c"), (5, 9.8, "o")):
            p.line(colour, 3.2, (8 + side * 1.8, y + 3.4), (8 + side * reach, y))


@symbol
def lantern(p: Pen) -> None:
    p.curve("s", 1.2, 8, 3.4, 2.8, 180, 360)
    p.box("d", 4, 3.4, 8, 1.9)
    p.box("y", 4.6, 5.2, 6.8, 7.6)
    p.oval("r", 8, 9.4, 1.5, 2.2)
    p.box("d", 3.4, 12.6, 9.2, 2.6)


@symbol
def candle(p: Pen) -> None:
    p.box("o", 5.6, 7.4, 4.8, 7)
    p.box("c", 8.6, 7.4, 1.8, 7)
    p.box("s", 3, 14, 10, 1.8)
    p.poly("y", (8, 0), (10.4, 4), (8, 6.8), (5.6, 4))


@symbol
def book(p: Pen) -> None:
    p.box("r", 1.6, 1, 12.8, 14)
    p.box("d", 1.6, 1, 2.8, 14)
    p.box("o", 4.4, 12.4, 10, 1.6)
    p.box("y", 7, 4, 5, 1.4)
    p.box("y", 7, 6.6, 5, 1.4)


@symbol
def books(p: Pen) -> None:
    for x, w, y, colour in ((1, 3.4, 2, "r"), (4.6, 2.8, 4, "b"), (7.6, 3.2, 1, "m")):
        p.box(colour, x, y, w, 14.2 - y)
        p.box("o", x, y + 2, w, 1.1)
    p.poly("y", (11.4, 5.4), (14, 4.6), (16, 13.4), (13.2, 14.2))
    p.box("d", 0, 14, 16, 2)


@symbol
def scroll(p: Pen) -> None:
    p.box("o", 3, 2.4, 10, 11.4)
    p.box("c", 1.4, 0.8, 13.2, 2.6)
    p.box("c", 1.4, 12.8, 13.2, 2.6)
    for y in (5.2, 7.6, 10):
        p.box("s", 5, y, 6, 1)


@symbol
def lines(p: Pen) -> None:
    for y, w in ((1.6, 12), (5, 9), (8.4, 12), (11.8, 6)):
        p.box("#", 2, y, w, 1.7)


@symbol
def pale_lines(p: Pen) -> None:
    for y, w in ((1.6, 12), (5, 9), (8.4, 11)):
        p.box("o", 2, y, w, 1.7)


@symbol
def hourglass(p: Pen) -> None:
    p.poly("l", (3, 2), (13, 2), (8.9, 8), (13, 14), (3, 14), (7.1, 8))
    p.poly("y", (5, 4.8), (11, 4.8), (8, 8.6))
    p.poly("y", (4, 14), (12, 14), (8, 10.6))
    p.box("d", 2, 0.4, 12, 2)
    p.box("d", 2, 13.6, 12, 2)


@symbol
def stopwatch(p: Pen) -> None:
    p.box("s", 6.6, 0, 2.8, 3)
    p.line("s", 1.8, (12.4, 3.4), (13.8, 2))
    p.oval("r", 8, 9, 6.8)
    p.oval("o", 8, 9, 5)
    p.line("#", 1.3, (8, 9), (8, 5.4))
    p.line("#", 1.3, (8, 9), (10.8, 9))


@symbol
def scales(p: Pen) -> None:
    p.line("y", 1.5, (8, 1), (8, 14))
    p.line("y", 1.5, (2, 3.4), (14, 3.4))
    for x in (3, 13):
        p.line("s", 0.8, (x, 3.6), (x - 2.4, 9))
        p.line("s", 0.8, (x, 3.6), (x + 2.4, 9))
        p.poly("y", (x - 3, 8.8), (x + 3, 8.8), (x + 1.6, 11.4), (x - 1.6, 11.4))
    p.box("y", 4.4, 13.6, 7.2, 2)


@symbol
def wheel(p: Pen) -> None:
    p.ring("y", 8, 8, 7.6, 5.4)
    for i in range(4):
        a = math.radians(45 * i)
        x, y = 6 * math.cos(a), 6 * math.sin(a)
        p.line("y", 1.2, (8 - x, 8 - y), (8 + x, 8 + y))
    p.oval("r", 8, 8, 2)


@symbol
def chariot(p: Pen) -> None:
    p.poly("r", (4, 2), (15, 4), (14, 9.6), (5, 9.6))
    p.line("d", 1.5, (4, 8.6), (0, 8.6))
    p.ring("y", 9.4, 11, 4.6, 2.8)
    p.oval("y", 9.4, 11, 1.2)


@symbol
def rings(p: Pen) -> None:
    p.ring("y", 5.4, 9.4, 5, 3)
    p.ring("p", 10.6, 9.4, 5, 3)
    p.star("o", 5.4, 3.6, 2.6, 0.9, 4)


@symbol
def cups(p: Pen) -> None:
    p.poly("y", (1, 1), (7.4, 1), (6, 6), (2.4, 6))
    p.box("y", 3.5, 6, 1.4, 2)
    p.box("y", 2, 7.6, 4.4, 1.4)
    p.line("b", 1.4, (6.4, 2), (9.8, 5), (11.6, 9))
    p.poly("y", (8.6, 8), (15, 8), (13.6, 12.6), (10, 12.6))
    p.box("y", 11.1, 12.6, 1.4, 1.6)
    p.box("y", 9.6, 14, 4.4, 1.6)


@symbol
def tower(p: Pen) -> None:
    p.poly("c", (4, 16), (5, 5), (11, 5), (12, 16))
    for x in (3.6, 7, 10.4):
        p.box("c", x, 2, 2, 3.4)
    p.box("#", 7, 11, 2, 5)
    p.box("#", 7.2, 7, 1.6, 2)
    p.poly("y", (15.6, 0), (11, 5.4), (13, 5.8), (10.6, 10.4), (15.4, 5), (13.4, 4.6))


@symbol
def pillars(p: Pen) -> None:
    for x, colour in ((1.4, "o"), (10.6, "s")):
        p.box(colour, x, 3, 4, 11)
        p.box("c", x - 0.8, 1, 5.6, 2.2)
        p.box("c", x - 0.8, 13.4, 5.6, 2.2)
    p.oval("y", 8, 7, 1.8)


@symbol
def wand(p: Pen) -> None:
    p.line("d", 2, (2, 14.4), (9.6, 6.4))
    p.line("o", 2, (9.2, 6.8), (10.4, 5.6))
    p.star("y", 11.6, 4.2, 4.4, 1.6, 4)


@symbol
def bindle(p: Pen) -> None:
    p.line("w", 1.8, (0.8, 15.2), (12.4, 3.6))
    p.oval("r", 11, 5.8, 4.6, 4.2)
    p.poly("r", (9, 2.4), (11.4, 0), (12.4, 2), (15, 0.8), (13.6, 4))
    for x, y in ((8.6, 5), (11.4, 7.6), (12.6, 4.6)):
        p.oval("o", x, y, 0.9)


@symbol
def hanging(p: Pen) -> None:
    """A beam and somebody made of three lines, the wrong way up."""
    p.box("d", 0.6, 0.4, 14.8, 2)
    p.box("d", 0.6, 0.4, 2, 15.2)
    p.line("s", 1, (9.4, 2), (9.4, 5))
    p.line("b", 2.2, (9.4, 4.6), (9.4, 9.8))
    p.line("b", 1.4, (6.4, 11), (9.4, 8.6), (12.4, 11))
    p.oval("o", 9.4, 12.6, 2.4)


@symbol
def trumpet(p: Pen) -> None:
    p.line("y", 2, (0.8, 13.6), (9.6, 6.8))
    p.poly("y", (8, 5.6), (10.4, 0.6), (15.6, 7), (10.6, 9))
    p.line("w", 1.4, (10.4, 0.6), (15.6, 7))
    p.poly("r", (3.4, 11.6), (7.4, 8.6), (9.4, 13), (7, 13), (6, 15.8))


@symbol
def globe(p: Pen) -> None:
    p.oval("b", 8, 7, 6.6)
    p.poly("m", (3.4, 4), (7.6, 2.4), (8, 6), (5, 8.4))
    p.poly("m", (9, 8), (13.4, 7), (12, 11.6), (9.6, 12))
    p.box("d", 4.6, 14, 6.8, 1.8)


@symbol
def jester(p: Pen) -> None:
    p.poly("r", (8, 10.6), (2, 10.6), (0.6, 5), (3, 2), (6.4, 4.4))
    p.poly("g", (8, 10.6), (14, 10.6), (15.4, 5), (13, 2), (9.6, 4.4))
    p.poly("m", (4.6, 10.6), (8, 1), (11.4, 10.6))
    p.box("y", 2, 10.4, 12, 2.6)
    for x, y in ((1.2, 6), (8, 1.2), (14.8, 6)):
        p.oval("y", x, y, 1.3)


@symbol
def wizard_hat(p: Pen) -> None:
    p.poly("g", (9.6, 0), (13, 12), (3, 12))
    p.oval("g", 8, 12.8, 7.6, 2.4)
    p.box("y", 3.8, 9.6, 8.6, 1.7)
    p.star("y", 8.6, 6.4, 1.9, 0.8)


@symbol
def die(p: Pen) -> None:
    p.box("o", 1.4, 1.4, 13.2, 13.2)
    p.box("c", 1.4, 12.4, 13.2, 2.2)
    for x in (4.8, 11.2):
        for y in (4, 7.4, 10.8):
            p.oval("#", x, y, 1.2)


@symbol
def die_shard(p: Pen) -> None:
    p.poly("o", (1, 3), (11, 0.6), (8.6, 5.4), (12.6, 8), (8, 10), (9, 15), (3, 13.6))
    p.poly("c", (3, 13.6), (9, 15), (8, 10), (12.6, 8), (8, 8.6), (6.6, 12))
    p.oval("#", 4.8, 5.4, 1.3)
    p.oval("#", 5.4, 10, 1.3)
    p.poly("c", (12.4, 11), (15.4, 11.6), (13.6, 14.8))


@symbol
def phone(p: Pen) -> None:
    p.curve("r", 3.6, 8, 11, 7, 205, 335)
    p.box("d", 0.4, 6.6, 4.4, 4)
    p.box("d", 11.2, 6.6, 4.4, 4)
    for x in (6, 8, 10):
        p.box("s", x - 0.6, 12, 1.2, 1.2)
        p.box("s", x - 0.6, 14, 1.2, 1.2)


@symbol
def flask(p: Pen) -> None:
    p.box("c", 6, 0.6, 4, 5.6)
    p.poly("c", (6, 5.6), (10, 5.6), (15, 15), (1, 15))
    p.poly("m", (5, 9.4), (11, 9.4), (13.6, 14), (2.4, 14))
    p.oval("o", 7, 12, 1)
    p.box("s", 5, 0, 6, 1.6)


@symbol
def ladder(p: Pen) -> None:
    p.box("n", 1, 11, 14, 5)
    p.line("y", 1.8, (4.4, 0), (4.4, 15))
    p.line("y", 1.8, (11.6, 0), (11.6, 15))
    for y in (2.4, 5.8, 9.2, 12.6):
        p.line("y", 1.4, (4.4, y), (11.6, y))


@symbol
def cracked_wall(p: Pen) -> None:
    p.box("s", 0.6, 1, 14.8, 14)
    for y in (4.2, 8, 11.6):
        p.box("c", 0.6, y, 14.8, 0.9)
    for x, y in ((5, 1), (11, 1), (3, 5), (13, 5), (3, 12.4), (12, 12.4)):
        p.box("c", x, y, 0.9, 3.4)
    p.poly("#", (8, 3), (11, 6), (10.4, 9), (12, 12.4), (8, 13.4), (4.6, 12), (5.6, 8.6), (4.8, 6))


@symbol
def dead_end(p: Pen) -> None:
    """A floor's map that stops, and a room nobody has seen."""
    p.box("s", 0.2, 9.8, 5.4, 5.4)
    p.box("s", 0.2, 3.8, 5.4, 5.4)
    p.box("y", 6.6, 1.4, 9, 9)
    p.curve("#", 1.5, 11.1, 4.6, 1.7, 190, 400)
    p.line("#", 1.5, (12.2, 5.6), (11.1, 7))
    p.oval("#", 11.1, 9, 0.8)


@symbol
def big_map(p: Pen) -> None:
    for x in range(4):
        for y in range(4):
            p.box("y" if (x, y) == (1, 2) else "s" if (x + y) % 2 else "c", 0.2 + x * 4, 0.2 + y * 4, 3.3, 3.3)


@symbol
def red_map(p: Pen) -> None:
    for x, y, colour in ((1, 1, "r"), (1, 2, "s"), (2, 2, "s"), (2, 1, "r"), (0, 2, "r"), (2, 3, "s"), (3, 3, "r")):
        p.box(colour, 0.2 + x * 4, 0.2 + y * 4, 3.3, 3.3)


@symbol
def door(p: Pen) -> None:
    p.poly("d", (2, 16), (2, 5), (4.6, 1.6), (8, 0.6), (11.4, 1.6), (14, 5), (14, 16))
    p.poly("r", (4, 16), (4, 6), (6, 3.6), (8, 3), (10, 3.6), (12, 6), (12, 16))
    p.box("d", 7.6, 3, 0.9, 13)
    p.oval("y", 10, 10, 1)


@symbol
def red_door(p: Pen) -> None:
    door(p)
    p.oval("y", 8, 9.6, 4)
    p.oval("#", 8, 8.4, 1.5)
    p.poly("#", (7.4, 8.6), (8.6, 8.6), (9.4, 12.4), (6.6, 12.4))


@symbol
def spiked_door(p: Pen) -> None:
    p.box("s", 0.4, 0.6, 15.2, 15)
    p.box("#", 2.2, 2.4, 11.6, 13.2)
    p.box("r", 4.4, 5, 7.2, 10.6)
    p.box("d", 7.6, 5, 0.9, 10.6)
    p.oval("y", 10, 10.6, 0.9)
    for x in (4, 8, 12):
        p.poly("c", (x - 1.7, 1.8), (x + 1.7, 1.8), (x, 6))
    for y in (7.4, 11.6):
        p.poly("c", (1.6, y - 1.7), (1.6, y + 1.7), (5.4, y))
        p.poly("c", (14.4, y - 1.7), (14.4, y + 1.7), (10.6, y))


@symbol
def skull_door(p: Pen) -> None:
    door(p)
    skull(Pen(p.grid, *p.at(3.6, 4.6), p.scale * 0.55))


@symbol
def coin_door(p: Pen) -> None:
    door(p)
    coin(Pen(p.grid, *p.at(3.4, 5), p.scale * 0.58))


@symbol
def open_bars(p: Pen) -> None:
    p.box("s", 0.6, 0.6, 14.8, 2)
    p.box("s", 0.6, 13.6, 14.8, 2)
    p.box("s", 1.4, 1, 1.7, 14)
    p.box("s", 12.9, 1, 1.7, 14)
    p.line("s", 1.6, (6, 2), (4.4, 8), (6, 14))
    p.line("s", 1.6, (10, 2), (11.6, 8), (10, 14))


@symbol
def spikes(p: Pen) -> None:
    p.box("k", 0.2, 12, 15.6, 3.6)
    for x, y in ((3, 4.6), (8, 1.4), (13, 4.6)):
        p.poly("c", (x - 2.4, 13), (x + 2.4, 13), (x, y))
        p.poly("s", (x + 0.2, 13), (x + 2.4, 13), (x, y))
    p.poly("r", (7, 5.2), (9, 5.2), (8, 1.2))
    p.oval("r", 8.6, 6.2, 0.9, 1.6)


@symbol
def safe(p: Pen) -> None:
    p.box("s", 0.8, 0.8, 14.4, 13.4)
    p.box("c", 2.6, 2.6, 10.8, 9.8)
    p.ring("k", 8, 7.4, 3.8, 2.4)
    for side in (-1, 1):
        p.line("k", 1.3, (8 - side * 3.4, 4), (8 + side * 3.4, 10.8))
    p.oval("y", 8, 7.4, 1.5)
    p.box("k", 2.2, 14.2, 3, 1.6)
    p.box("k", 10.8, 14.2, 3, 1.6)


@symbol
def slot_machine(p: Pen) -> None:
    p.box("r", 1, 1, 11.4, 14.6)
    p.box("y", 1, 1, 11.4, 2.6)
    p.box("o", 2.2, 5, 9, 4.4)
    for x, colour in ((2.8, "r"), (5.7, "y"), (8.6, "m")):
        p.box(colour, x, 6.1, 2, 2.2)
    p.box("d", 3, 11.4, 7.4, 2)
    p.line("s", 1.3, (12.4, 9), (14.4, 9), (14.4, 4.4))
    p.oval("y", 14.4, 3.6, 1.6)


@symbol
def bed(p: Pen) -> None:
    p.box("d", 0.4, 3, 2, 12)
    p.box("d", 13.6, 7, 2, 8)
    p.box("o", 2.4, 6.6, 4.6, 3)
    p.box("b", 6, 7.4, 7.6, 5)
    p.box("l", 6, 7.4, 7.6, 1.6)
    p.box("c", 2.4, 9.6, 3.6, 2.8)


@symbol
def glitch(p: Pen) -> None:
    for x, y, w, h, colour in (
        (1, 1, 9, 3, "p"), (6, 4, 9, 2.4, "m"), (0.4, 6.4, 7, 3.2, "r"), (8.6, 7.4, 6.6, 2.4, "#"),
        (3, 9.8, 10, 2.4, "l"), (1, 12.4, 6, 2.8, "y"), (9, 12.4, 5, 2, "g"),
    ):  # fmt: skip
        p.box(colour, x, y, w, h)


@symbol
def deleted(p: Pen) -> None:
    glitch(p)
    p.line("#", 3.4, (2, 2), (14, 14))
    p.line("#", 3.4, (14, 2), (2, 14))
    p.line("o", 1.5, (2, 2), (14, 14))
    p.line("o", 1.5, (14, 2), (2, 14))


@symbol
def pixels(p: Pen) -> None:
    colours = "bmyrgl"
    for x in range(4):
        for y in range(3):
            p.box(colours[(x * 2 + y * 3) % 6], 1 + x * 3.5, 2 + y * 3.6, 3.5, 3.6)
    p.box("s", 5, 13.4, 6, 2)


@symbol
def laser_screen(p: Pen) -> None:
    p.box("s", 0.6, 2, 10.6, 9)
    p.box("n", 2, 3.4, 7.8, 6.2)
    p.box("s", 4.4, 11, 3, 2.2)
    p.box("s", 2.6, 13, 6.6, 1.8)
    p.line("r", 1.7, (6, 6.6), (16, 6.6))
    p.oval("r", 5.6, 6.6, 1.6)


@symbol
def magnet(p: Pen) -> None:
    p.curve("r", 3.8, 8, 7, 4.6, 180, 360)
    p.line("r", 3.8, (3.4, 7), (3.4, 11))
    p.line("r", 3.8, (12.6, 7), (12.6, 11))
    p.box("o", 1.5, 11, 3.8, 3.4)
    p.box("o", 10.7, 11, 3.8, 3.4)


@symbol
def rocket(p: Pen) -> None:
    p.poly("c", (15.4, 0.6), (14.6, 6), (7.4, 12), (4, 8.6), (10, 1.4))
    p.poly("r", (15.4, 0.6), (14.8, 4.6), (11.4, 1.2))
    p.poly("r", (6.6, 5), (4, 8.6), (1.4, 7.6))
    p.poly("r", (11, 9.4), (7.4, 12), (8.4, 14.6))
    p.oval("b", 10, 6, 1.6)
    p.poly("y", (4.6, 9.4), (6.6, 11.4), (1, 15))


@symbol
def house(p: Pen) -> None:
    p.poly("r", (8, 0.6), (16, 7.4), (0, 7.4))
    p.box("o", 2.4, 7.2, 11.2, 8.2)
    p.box("d", 6.6, 10, 2.8, 5.4)
    p.box("b", 3.6, 9, 2, 2)
    p.box("b", 10.4, 9, 2, 2)


@symbol
def bag(p: Pen) -> None:
    p.poly("d", (5, 4.4), (11, 4.4), (15, 11), (13, 15.6), (3, 15.6), (1, 11))
    p.poly("d", (4, 0.6), (12, 0.6), (10.6, 4), (5.4, 4))
    p.box("y", 4.6, 3.6, 6.8, 1.6)
    p.star("y", 8, 10.4, 3, 1.3)


@symbol
def hand_of_cards(p: Pen) -> None:
    p.poly("l", (0.6, 5), (6, 2.6), (10, 12), (4.6, 14.4))
    p.poly("r", (10, 2.6), (15.4, 5), (11.4, 14.4), (6, 12))
    p.box("o", 5, 1.6, 6, 11.4)
    p.oval("r", 7, 6.4, 1.2)
    p.oval("r", 9, 6.4, 1.2)
    p.poly("r", (5.9, 7), (10.1, 7), (8, 9.8))


@symbol
def ring_gulp(p: Pen) -> None:
    """An open mouth and something small on its way in."""
    p.oval("r", 8, 9.6, 7.4, 6)
    p.oval("#", 8, 10, 5.6, 4.2)
    p.box("o", 5, 6.6, 2, 2)
    p.box("o", 9, 6.6, 2, 2)
    p.ring("y", 8, 2.6, 2.6, 1.2)


# ---------------------------------------------------------------- signs


@symbol
def question(p: Pen) -> None:
    p.curve("g", 3, 8, 5, 3.8, 190, 410)
    p.line("g", 3, (9.8, 8), (8, 10.4))
    p.oval("g", 8, 14, 1.8)


@symbol
def exclaim(p: Pen) -> None:
    for x in (4.4, 11.6):
        p.poly("r", (x - 2, 0.6), (x + 2, 0.6), (x + 1.2, 10), (x - 1.2, 10))
        p.oval("r", x, 13.4, 1.9)


@symbol
def snooze(p: Pen) -> None:
    p.line("l", 1.9, (1.4, 6.4), (8, 6.4), (1.4, 14.4), (8, 14.4))
    p.line("l", 1.5, (10, 1.4), (14.6, 1.4), (10, 7), (14.6, 7))


@symbol
def smile(p: Pen) -> None:
    p.oval("y", 8, 8, 7.2)
    p.oval("#", 5.4, 6, 1, 1.5)
    p.oval("#", 10.6, 6, 1, 1.5)
    p.curve("#", 1.2, 8, 8, 4, 20, 160)


@symbol
def grown_up(p: Pen) -> None:
    p.oval("y", 8, 8, 7.2)
    p.oval("#", 5.4, 6.4, 1)
    p.oval("#", 10.6, 6.4, 1)
    p.poly("d", (2.6, 10.4), (13.4, 10.4), (11, 14.4), (8, 15.4), (5, 14.4))
    p.box("o", 6, 11.4, 4, 1.1)


@symbol
def frozen(p: Pen) -> None:
    for i in range(3):
        a = math.radians(60 * i + 30)
        x, y = 7.4 * math.cos(a), 7.4 * math.sin(a)
        p.line("l", 1.9, (8 - x, 8 - y), (8 + x, 8 + y))
    p.oval("o", 8, 8, 2.2)


@symbol
def swirl(p: Pen) -> None:
    p.curve("g", 2.1, 8, 8, 0.8, 0, 720, 6.2)


@symbol
def many_swirl(p: Pen) -> None:
    p.curve("r", 2.1, 8, 8, 0.8, 0, 720, 6.2)
    p.curve("y", 1.6, 8, 8, 0.8, 180, 900, 6.2)


@symbol
def pinwheel(p: Pen) -> None:
    for (x, y), corner, colour in (
        ((8, 0.6), (15.4, 4), "r"), ((15.4, 8), (12, 15.4), "y"),
        ((8, 15.4), (0.6, 12), "m"), ((0.6, 8), (4, 0.6), "b"),
    ):  # fmt: skip
        p.poly(colour, (8, 8), (x, y), corner)
    p.oval("o", 8, 8, 1.8)


@symbol
def pile(p: Pen) -> None:
    p.oval("d", 8, 13, 7.4, 2.9)
    p.oval("d", 7.8, 9.2, 5.4, 2.7)
    p.oval("d", 8, 5.6, 3.4, 2.4)
    p.poly("d", (5.6, 5), (9.4, 0.4), (10.6, 5))
    p.oval("y", 4.8, 12.4, 1.4, 0.8)
    p.oval("y", 6, 8.6, 1.2, 0.7)


@symbol
def piles(p: Pen) -> None:
    for x, y, s in ((0, 6, 0.5), (8, 6, 0.5), (4, 0, 0.5)):
        pile(Pen(p.grid, *p.at(x, y), p.scale * s))


@symbol
def puddle(p: Pen) -> None:
    """Creep on the floor: a pool, and the splashes round it."""
    p.oval("m", 8.6, 9.4, 6.4, 3.8)
    p.oval("m", 5, 11.4, 4, 2.6)
    p.oval("m", 11.4, 6.8, 3, 2.2)
    for x, y, r in ((3, 5, 1.7), (7, 2.8, 1.1), (14.4, 13.8, 1.4)):
        p.oval("m", x, y, r, r * 0.8)
    p.oval("o", 7, 8, 1.8, 0.8)


@symbol
def black_puddle(p: Pen) -> None:
    p.oval("n", 8, 10.6, 7.6, 3.8)
    p.oval("n", 5, 8, 3.4, 2.4)
    p.oval("l", 6, 9.4, 1.8, 0.9)


@symbol
def again(p: Pen) -> None:
    p.curve("b", 2.5, 8, 8.4, 5.2, -40, 230)
    p.poly("b", (15.6, 7.4), (8.6, 6), (13.4, 0.6))


@symbol
def bigger(p: Pen) -> None:
    for side in (-1, 1):
        p.line("m", 2.3, (8, 8), (8 + side * 5.6, 8 - side * 5.6))
        p.poly("m", (8 + side * 7.8, 8 - side * 7.8), (8 + side * 1.4, 8 - side * 7.4), (8 + side * 7.4, 8 - side * 1.4))


@symbol
def smaller(p: Pen) -> None:
    for side in (-1, 1):
        p.line("r", 2.3, (8 + side * 7.4, 8 - side * 7.4), (8 + side * 3, 8 - side * 3))
        p.poly("r", (8 + side * 0.8, 8 - side * 0.8), (8 + side * 0.8, 8 - side * 7), (8 + side * 7, 8 - side * 0.8))


@symbol
def crossing(p: Pen) -> None:
    for side in (-1, 1):
        p.line("b", 1.9, (8 - side * 6, 14), (8 + side * 4.6, 3.4))
        p.poly("b", (8 + side * 7.6, 0.4), (8 + side * 7.2, 6), (8 + side * 2, 0.8))


@symbol
def target(p: Pen) -> None:
    p.oval("r", 8, 8, 7.6)
    p.oval("o", 8, 8, 5.2)
    p.oval("r", 8, 8, 2.8)


@symbol
def missed(p: Pen) -> None:
    p.oval("r", 9.6, 9.6, 6.2)
    p.oval("o", 9.6, 9.6, 4)
    p.oval("r", 9.6, 9.6, 1.9)
    p.line("#", 1.3, (0.4, 0.4), (4, 4))
    p.poly("y", (5.6, 5.6), (1.6, 4.6), (4.6, 1.6))


@symbol
def boot(p: Pen) -> None:
    p.poly("y", (4, 1), (10, 1), (10, 9), (15, 11), (15.4, 14), (4, 14))
    p.box("d", 3.6, 13.4, 12, 2.2)
    p.box("o", 4, 1, 6, 1.8)
    for y in (5, 8):
        p.line("s", 1, (0, y), (2.6, y))


@symbol
def streak(p: Pen) -> None:
    p.oval("b", 11.6, 8, 4.2)
    p.oval("l", 10.6, 6.8, 1.3)
    for y, x in ((5, 1.6), (8, 0), (11, 1.6)):
        p.line("s", 1.3, (x, y), (6, y))


@symbol
def reach(p: Pen) -> None:
    p.line("g", 2, (3, 8), (13, 8))
    p.poly("g", (0, 8), (4.6, 4), (4.6, 12))
    p.poly("g", (16, 8), (11.4, 4), (11.4, 12))


@symbol
def climb(p: Pen) -> None:
    for i in range(4):
        p.box("s", 0.6 + i * 3.7, 12.4 - i * 3.2, 3.8, 3.2 + i * 3.2)
    p.line("r", 1.8, (2.4, 9), (7, 4.6))
    p.poly("r", (9.6, 2), (8.8, 7), (4.6, 2.8))


@symbol
def bounce(p: Pen) -> None:
    p.box("s", 0.4, 14, 15.2, 1.8)
    p.line("s", 1, (0.6, 3), (5.4, 13), (11, 5.6))
    p.oval("r", 12.4, 4, 3.2)
    p.oval("o", 11.4, 3, 0.9)


@symbol
def bandage(p: Pen) -> None:
    p.line("y", 5, (3.6, 12.4), (12.4, 3.6))
    p.poly("o", (8, 4.8), (11.2, 8), (8, 11.2), (4.8, 8))
    p.oval("b", 2.6, 3.4, 2.2)
    p.oval("b", 13.4, 12.6, 2.2)


# ---------------------------------------------------------------- how a boss fights


@symbol
def leap(p: Pen) -> None:
    p.poly("r", (5.4, 0), (10.6, 0), (10.6, 6), (14, 6), (8, 12), (2, 6), (5.4, 6))
    p.box("s", 1, 13, 14, 2.4)
    p.line("s", 1.3, (0.6, 11.4), (2.6, 12.6))
    p.line("s", 1.3, (15.4, 11.4), (13.4, 12.6))


@symbol
def charge(p: Pen) -> None:
    """An arrow at full tilt."""
    p.poly("r", (7.4, 1.4), (16, 8), (7.4, 14.6), (8.6, 10.8), (4.6, 10.8), (4.6, 5.2), (8.6, 5.2))
    for x, y in ((1.8, 3.4), (0.2, 6.4), (0.2, 9.6), (1.8, 12.6)):
        p.line("s", 1.4, (x, y), (3 if 5 < y < 11 else 5.4, y))


@symbol
def beam(p: Pen) -> None:
    p.poly("r", (5, 5.4), (16, 3.6), (16, 12.4), (5, 10.6))
    p.poly("y", (5, 6.8), (16, 5.6), (16, 10.4), (5, 9.2))
    p.poly("o", (5, 7.5), (16, 7), (16, 9), (5, 8.5))
    p.star("r", 4.6, 8, 4.8, 2.8, 8)
    p.oval("y", 4.6, 8, 2.4)
    p.oval("o", 4.6, 8, 1.2)


@symbol
def shots(p: Pen) -> None:
    for i in range(8):
        a = math.radians(45 * i)
        p.oval("r", 8 + 6.2 * math.cos(a), 8 + 6.2 * math.sin(a), 1.8)
    p.oval("y", 8, 8, 2.6)


@symbol
def split(p: Pen) -> None:
    p.oval("m", 8, 4.2, 4)
    p.oval("m", 3.4, 12.4, 3)
    p.oval("m", 12.6, 12.4, 3)
    p.line("s", 1.2, (6, 8), (4.8, 9.6))
    p.line("s", 1.2, (10, 8), (11.2, 9.6))


@symbol
def stomp(p: Pen) -> None:
    """A boot coming down hard."""
    p.poly("d", (4.4, 2), (10, 2), (10, 7.4), (14, 8.6), (15.2, 11.6), (4.4, 11.6))
    p.box("y", 3.8, 0.4, 6.8, 2.4)
    p.box("k", 4, 11.2, 11.4, 1.8)
    for a, b in (((0.4, 9.4), (2.6, 11)), ((0.2, 13), (2.6, 13))):
        p.line("y", 1.3, a, b)
    p.box("s", 1, 14.2, 14, 1.6)


@symbol
def horn(p: Pen) -> None:
    """A horn that calls for help."""
    p.poly("y", (2, 7), (11.4, 1), (14, 12), (3.6, 10.2))
    p.oval("w", 12.8, 6.4, 1.9, 5.6)
    p.oval("#", 13, 6.4, 0.9, 3.8)
    p.box("r", 0.4, 6.6, 2.4, 4)
    p.line("r", 1.5, (4.6, 10.4), (5.6, 14.6), (9, 14.6), (9.4, 11.4))


@symbol
def ghost(p: Pen) -> None:
    p.oval("o", 8, 6.4, 6, 6)
    p.poly("o", (2, 6), (14, 6), (14, 15.4), (11, 13), (8, 15.4), (5, 13), (2, 15.4))
    p.oval("b", 5.8, 6.4, 1.3, 1.8)
    p.oval("b", 10.2, 6.4, 1.3, 1.8)


@symbol
def horseshoe(p: Pen) -> None:
    p.curve("s", 3.6, 8, 7.4, 5, 125, 415)
    for a in (150, 200, 270, 340, 390):
        p.oval("#", 8 + 5 * math.cos(math.radians(a)), 7.4 + 5 * math.sin(math.radians(a)), 0.7)


@symbol
def shift(p: Pen) -> None:
    """Here one moment, there the next."""
    p.oval("p", 4, 11, 3.6)
    p.ring("s", 4, 11, 3.7, 2.7)
    p.oval("g", 12, 5, 3.8)
    p.oval("o", 11, 4, 1.1)
    for x, y in ((6.8, 7.2), (8.4, 9.6), (5, 5.6), (10.6, 11)):
        p.oval("y", x, y, 0.9)


@symbol
def pull(p: Pen) -> None:
    p.curve("b", 2.4, 8, 8, 1.4, 0, 540, 6)
    p.oval("#", 8, 8, 1.7)


@symbol
def sevens(p: Pen) -> None:
    for i in range(7):
        a = math.radians(360 / 7 * i - 90)
        p.star("rypmbgs"[i], 8 + 5.6 * math.cos(a), 8 + 5.6 * math.sin(a), 2.6, 1.2, 4)


@symbol
def swords_and_skull(p: Pen) -> None:
    for side in (1, -1):
        p.line("c", 1.8, (8 - side * 7, 1), (8 + side * 5.4, 13.4))
        p.line("y", 1.5, (8 + side * 2.6, 14.6), (8 + side * 6.8, 10.4))
    skull(Pen(p.grid, *p.at(3.4, 1.4), p.scale * 0.58))


@symbol
def skull_clock(p: Pen) -> None:
    """Bosses against the clock."""
    p.box("s", 6.6, 0, 2.8, 3)
    p.line("s", 1.8, (12.4, 3.4), (13.8, 2))
    p.oval("r", 8, 9, 6.9)
    p.oval("#", 8, 9, 5.3)
    skull(Pen(p.grid, *p.at(4, 5), p.scale * 0.5))


@symbol
def hex_candle(p: Pen) -> None:
    """Black wax and a violet flame."""
    p.box("n", 5.4, 7.4, 5.2, 7)
    p.box("n", 4.4, 7.4, 1.8, 3.6)
    p.box("n", 9.8, 7.4, 1.8, 5)
    p.box("s", 2.4, 14, 11.2, 1.8)
    p.poly("g", (8, 0), (11, 4), (8, 7.4), (5, 4))
    p.oval("p", 8, 4.6, 1.3, 1.8)


@symbol
def hurt_door(p: Pen) -> None:
    """A door that takes a piece of your heart."""
    door(p)
    p.oval("#", 8, 10, 4.6)
    broken_heart(Pen(p.grid, *p.at(4.8, 7), p.scale * 0.4))


@symbol
def dark_star(p: Pen) -> None:
    p.oval("#", 8, 8, 7.8)
    p.curve("g", 1.4, 8, 8, 6.6, 0, 360)
    p.star("r", 8, 8.4, 5, 2.2)
