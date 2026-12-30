"""Draws the round badge that stands where a boss's picture would be: data/sprites/own/boss-badge.svg.

The words are the owner's, 2026-12-30 (docs/decisions/0012-own-pictures.md). They are set in the site's display
font and saved as outlines, so the picture is sharp at any size and needs no font. Run it from the repo root after
`npm ci` in web/, with fontTools and brotli installed (the only tool here that needs more than the standard library):

    python -m pip install fonttools brotli
    python -I "dev plans/tools/draw_boss_badge.py"
"""

import math
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[2]
FONT = ROOT / "web/node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-opsz-normal.woff2"
OUT = ROOT / "data/sprites/own/boss-badge.svg"

WORDS = "yeah, we don't have images because Edmund and Nicalis haven't shared them yet lol"
# The breaks that leave room for the largest letters in a circle.
LINES = ["yeah, we", "don't have", "images because", "Edmund and", "Nicalis haven't", "shared them", "yet lol"]

SIZE = 288
SHADOW = 8
RIM = 6
LETTER = 28.5  # the type's size: 14px on a tile, which shows the picture at half its units
LEADING = 1.08  # of the type's size
AIR = 6  # the least room between a word and the rim

# The light Toy Box's colours, as web/src/styles/tokens.css names them.
INK = "#1A1E3A"  # --neutral-900
SUN = "#FFC21A"  # --warning-500


def main() -> None:
    assert " ".join(LINES) == WORDS
    font = instantiateVariableFont(TTFont(FONT), {"wght": 700, "opsz": 14})
    glyphs, cmap = font.getGlyphSet(), font.getBestCmap()
    em = font["head"].unitsPerEm
    centre = (SIZE - SHADOW) / 2
    radius = centre - RIM / 2 - 1
    inside = radius - RIM / 2 - AIR

    scale, line = LETTER / em, LETTER * LEADING
    middle = (font["OS/2"].sCapHeight or 0) * scale / 2
    drawn, lines = {}, []
    for number, text in enumerate(LINES):
        names = [cmap[ord(char)] for char in text]
        baseline = centre + (number - (len(LINES) - 1) / 2) * line + middle
        start = centre - sum(glyphs[name].width for name in names) * scale / 2
        at, letters = 0, []
        for name in names:
            box = BoundsPen(glyphs)
            glyphs[name].draw(box)
            if box.bounds:
                x0, y0, x1, y1 = box.bounds
                corners = [(start + (at + x) * scale, baseline - y * scale) for x in (x0, x1) for y in (y0, y1)]
                reach = max(math.hypot(x - centre, y - centre) for x, y in corners)
                assert reach <= inside, f"{text!r} is {reach - inside:.1f} too close to the rim"
                if name not in drawn:
                    pen = SVGPathPen(glyphs, ntos=lambda value: str(round(value)))
                    glyphs[name].draw(pen)
                    drawn[name] = f'<path id="{name}" d="{pen.getCommands()}"/>'
                letters.append(f'<use href="#{name}" x="{round(at)}"/>')
            at += glyphs[name].width
        place = f"translate({start:.2f} {baseline:.2f}) scale({scale:.5f} -{scale:.5f})"
        lines.append(f'<g transform="{place}">{"".join(letters)}</g>')

    shapes, words = "".join(drawn.values()), "".join(lines)
    OUT.write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SIZE} {SIZE}" role="img">\n'
        f"<title>{WORDS}</title>\n"
        f'<circle cx="{centre + SHADOW - 1:g}" cy="{centre + SHADOW - 1:g}" r="{radius + RIM / 2:g}" fill="{INK}"/>\n'
        f'<circle cx="{centre:g}" cy="{centre:g}" r="{radius:g}" fill="{SUN}" stroke="{INK}" stroke-width="{RIM}"/>\n'
        f"<defs>{shapes}</defs>\n"
        f'<g fill="{INK}">{words}</g>\n'
        "</svg>\n",
        encoding="utf-8",
        newline="\n",
    )
    print(f"wrote {OUT.relative_to(ROOT)}, {OUT.stat().st_size} bytes")


if __name__ == "__main__":
    main()
