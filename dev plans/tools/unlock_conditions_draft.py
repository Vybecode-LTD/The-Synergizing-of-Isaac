"""Writes the first copy of data/unlock-conditions.json (2026-12-24).

How to earn the achievements the game's files don't describe, or describe wrongly, as facts read from the
wiki's Achievements page (rev 276563, read in Chrome on 2026-12-24) and written in the site's own words, in
the style of the file's own conditions ("Beat Chest with Cain"). Where the page gives a condition per game
version, this is Repentance's, with Repentance+'s noted where it differs.

Run once from the repository root: python -I "dev plans/tools/unlock_conditions_draft.py". After that the
JSON is the copy to edit by hand; this script stays as the record of how the regular rows were made.
"""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

# The site's names: the character the game calls ??? is Blue Baby here; the boss keeps "???".
REGULAR = ["Isaac", "Magdalene", "Cain", "Judas", "Blue Baby", "Eve", "Samson", "Azazel", "Lazarus", "Eden",
           "The Lost", "Lilith", "Keeper", "Apollyon", "The Forgotten", "Bethany", "Jacob and Esau"]
TAINTED = ["Tainted Isaac", "Tainted Magdalene", "Tainted Cain", "Tainted Judas", "Tainted Blue Baby",
           "Tainted Eve", "Tainted Samson", "Tainted Azazel", "Tainted Lazarus", "Tainted Eden", "Tainted Lost",
           "Tainted Lilith", "Tainted Keeper", "Tainted Apollyon", "Tainted Forgotten", "Tainted Bethany",
           "Tainted Jacob"]
# Afterbirth+'s order for its Delirium and Ultra Greedier rows.
AB_PLUS = ["Isaac", "Magdalene", "Cain", "Judas", "Blue Baby", "Samson", "Eve", "Eden", "Azazel", "Lazarus",
           "Lilith", "The Lost", "Keeper", "Apollyon"]

HEART = "Beat Mom's Heart or It Lives! on Hard mode with {c}"
ALL_MARKS = "Earn every Hard mode completion mark with {c}"

c: dict[int, str] = {}


def run(first: int, names: list[str], template: str, step: int = 1) -> None:
    for i, name in enumerate(names):
        c[first + i * step] = template.format(c=name)


def challenge(n: int, number: int, name: str) -> None:
    c[n] = f"Beat Challenge #{number} ({name})"


# ---- regular rows
run(282, AB_PLUS, "Beat Delirium with {c}")
run(296, AB_PLUS, "Beat Ultra Greedier with {c}")
run(440, REGULAR, "Beat Mother with {c}", 2)
run(441, REGULAR, "Beat The Beast with {c}", 2)
run(474, REGULAR, "Reach Home with {c} and open its hidden closet (the Red Key opens it)")
run(491, TAINTED, "Beat The Beast with {c}")
run(548, TAINTED, "Beat Isaac, ???, Satan and The Lamb with {c}", 2)
run(549, TAINTED, "Beat Mother with {c}", 2)
run(584, TAINTED, "Beat Delirium with {c}")
run(601, TAINTED, "Beat Mega Satan with {c}")
run(618, TAINTED, "Beat Hush and Boss Rush with {c}")
for n, name in {524: "Lost", 525: "Judas", 526: "Lilith", 527: "Eve", 528: "Blue Baby", 529: "Bethany",
                530: "Magdalene", 534: "Cain", 535: "Samson", 536: "Keeper", 537: "Forgotten", 539: "Azazel",
                540: "Apollyon", 541: "Isaac", 542: "Jacob", 543: "Lazarus", 544: "Eden"}.items():
    c[n] = f"Beat Ultra Greedier with Tainted {name}"
for n, name in {252: "Blue Baby", 253: "Isaac", 254: "Magdalene", 255: "Eve", 256: "Eden", 257: "Lazarus",
                259: "Azazel", 260: "Lilith", 261: "Cain", 262: "Samson", 263: "Judas", 264: "Keeper",
                319: "Apollyon", 402: "The Forgotten", 426: "Bethany", 438: "Jacob and Esau"}.items():
    c[n] = ALL_MARKS.format(c=name)

MARKS = {  # each character's own rows, in the order the game numbers them
    "Apollyon": {310: "Isaac", 311: "Satan", 312: "???", 313: "The Lamb", 314: "Boss Rush", 315: "Hush",
                 316: "Ultra Greed", 317: "Mega Satan", 318: HEART},
    "Bethany": {416: HEART, 417: "Isaac", 418: "Satan", 419: "???", 420: "The Lamb", 421: "Boss Rush",
                422: "Ultra Greed", 423: "Hush", 424: "Ultra Greedier", 425: "Delirium", 427: "Mega Satan"},
    "Jacob and Esau": {428: HEART, 429: "Isaac", 430: "Satan", 431: "???", 432: "The Lamb", 433: "Boss Rush",
                       434: "Ultra Greed", 435: "Hush", 436: "Ultra Greedier", 437: "Delirium",
                       439: "Mega Satan"},
}
for name, rows in MARKS.items():
    for n, boss in rows.items():
        c[n] = HEART.format(c=name) if boss is HEART else f"Beat {boss} with {name}"

for n, number, name in (
    (95, 20, "Purist"), (120, 7, "Suicide King"), (232, 29, "Onan's Streak"), (233, 30, "The Guardian"),
    (331, 31, "Backasswards"), (332, 32, "Aprils Fool"), (333, 33, "Pokey Mans"), (334, 34, "Ultra Hard"),
    (335, 35, "Pong"), (517, 36, "Scat Man"), (518, 37, "Bloody Mary"), (519, 38, "Baptism by Fire"),
    (520, 39, "Isaac's Awakening"), (521, 40, "Seeing Double"), (522, 41, "Pica Run"), (531, 42, "Hot Potato"),
    (532, 43, "Cantripped"), (533, 44, "Red Redemption"), (538, 45, "DELETE THIS"),
):
    challenge(n, number, name)

for n in (166, 265, 266, 269, 272, 274, 278, 641):
    c[n] = "Beat Mom"
for n in (405, 510, 511, 635):
    c[n] = "Beat Mother"
for n in (270, 277, 280):
    c[n] = "Beat Mega Satan and unlock The Negative"
for n in (158, 163):
    c[n] = "Have 7 or more max red hearts at one time"
for n, chapter in ((351, 1), (365, 2), (368, 3), (374, 4)):
    c[n] = f"Beat Chapter {chapter} without taking damage"

# ---- one of a kind
c.update({
    58: "Pick up both Key Pieces from the Angels in one run",
    69: "Collect every item and unlock every secret and ending the game had before its expansions, apart from "
        "The Lost and his 6 unlocks",
    82: "Die in a Sacrifice Room while holding the Missing Poster",
    84: "Collect every item and unlock every secret and ending the game had before its expansions",
    86: "Beat every Basement boss, on whatever floor they appear (Baby Plum is not needed)",
    87: "Beat every Caves boss, on whatever floor they appear (Bumbino is not needed)",
    88: "Beat every Depths boss, on whatever floor they appear (Reap Creep is not needed)",
    105: "Beat Boss Rush with Lazarus",
    156: "Earn all 12 Hard mode completion marks with The Lost",
    157: "Beat Mom's Heart 11 times and beat ??? with Eve",
    159: "Beat Mom's Heart 3 times",
    160: "Beat Mom's Heart 11 times and unlock Lazarus",
    161: "Become Guppy",
    162: "Beat Mom's Heart 9 times",
    164: "Beat Challenge #19 (The Family Man), beat Lokii, and unlock Judas and It Lives!",
    165: "Pick up both Key Pieces from the Angels in one run and beat Mom's Heart 11 times",
    172: HEART.format(c="Lazarus"),
    173: HEART.format(c="Azazel"),
    235: "Unlock 275 achievements and have at least 510 items on the collection page",
    258: "Use the Blank Card while holding XIX - The Sun",
    267: "Destroy 10 tinted rocks and beat Mom's Heart 11 times",
    268: "Beat Isaac with Cain and destroy 10 tinted rocks (Repentance+ asks only for the first)",
    271: "Beat Isaac 5 times",
    273: "Unlock Judas and It Lives!",
    275: "Donate 999 coins to the Greed Donation Machine",
    276: "Beat Mega Satan with every character who is not tainted",
    279: "Beat Mom's Heart 11 times",
    281: "Beat Isaac 5 times",
    320: "Beat Hush",
    321: "Finish a Victory Lap by beating The Lamb",
    322: "Reach a 3-win streak",
    323: "Reach a 5-win streak, playing a different character each time",
    324: "Fill in every entry of the Bestiary",
    325: "Take part in 31 Daily Challenges (not necessarily on days in a row)",
    326: "Beat The Lamb in under 20 minutes",
    327: "Beat The Lamb without picking up a single heart, coin or bomb in the whole run",
    328: "Reset 7 times in a row (on Switch and PS4: reach a streak of 10 losses)",
    329: "Finish both floors of a chapter after the Basement with only half a heart of health in total",
    330: "Hold 50 items in one run",
    336: "Reach a 5-win streak in Daily Challenges",
    337: "Finish 3 Victory Laps by beating The Lamb",
    338: "Beat Delirium",
    339: "Unlock 402 achievements and have at least 510 items on the collection page",
    349: "Kill 20 Portals",
    350: "Destroy 500 rocks",
    352: "Become Beelzebub",
    353: "Destroy 5 rainbow poops",
    354: "Finish 7 Daily Challenges, touching the trophy at the end",
    355: "Pick up 5 familiars in one run",
    356: "Beat Little Horn 20 times",
    357: "Beat Delirium for the 1st time",
    358: "Recharge with Lil' Batteries 20 times",
    359: "Sleep in a bed",
    360: "Finish 2 Victory Laps by beating The Lamb",
    361: "Grow to 3 times your starting size (5 to 7 size increases)",
    362: "Use cards and runes 20 times",
    363: "Have both the Broken Watch and the Stop Watch in your collection",
    364: "Buy 50 things from Shops, Devil Rooms or Black Markets",
    366: "Use Pandora's Box in the Dark Room",
    367: "Pick up 2 battery items in one run (those the game tags 'battery')",
    369: "Pick up 2 technology items in one run (those the game tags 'tech')",
    370: "Get both Key Piece 1 and Key Piece 2",
    371: "Open 20 locked chests",
    372: "Beat all 5 Harbingers",
    373: "Beat an Angel 10 times",
    375: "Blow open doors and Secret Room walls 50 times",
    376: "Take 25 deals with the Devil",
    377: "Get Blood Clot 10 times",
    378: "Take 10 tears-up items or pills in one run",
    379: "Enter 6 Shops in one run",
    380: "Take 25 Angel Room items",
    381: "Have The Battery, 9 Volt and Car Battery in your collection",
    382: "Get Rubber Cement 5 times",
    383: "Take 50 deals with the Devil",
    384: "Die to your own explosive, poisoning shot (Ipecac, Bob's Rotten Head, Fire Mind or Explosivo with "
         "Scorpio, or a Horf! pill)",
    385: "Sleep in 10 beds",
    386: "Use 5 Gulp! pills in one run (Placebo's uses count)",
    387: "Have 3 charmed enemies in one room",
    388: "Have 20 blue flies at one time",
    389: "Use I - The Magician or Telepathy For Dummies while you already have homing tears",
    390: "Beat the first floor's boss within a minute and bomb the starting room for the Broken Shovel; hold it "
         "through Boss Rush to complete Mom's Shovel; then use the shovel on the dirt patch in the Dark Room",
    391: "Unlock The Forgotten",
    404: "Beat Mom's Heart or It Lives! on Hard mode with Lazarus without dying once",
    406: "Pick up 3 star items in one run (those the game tags 'stars')",
    407: "Beat Hush 3 times",
    408: "Blow up The Siren's skull after beating her",
    409: "Beat Baby Plum 10 times",
    410: "Let Baby Plum fly away instead of killing her",
    411: "Enter the Corpse for the 1st time",
    412: "Beat every Downpour boss",
    413: "Beat every Mines boss",
    414: "Beat every Mausoleum boss",
    415: "Open Mom's Chest in Home",
    508: "Unlock Bethany, Blood Bag and It Lives!",
    509: "Beat Satan with Bethany, beat Mom's Heart 11 times, and unlock Maggy's Faith",
    512: "Beat Mom's Heart 11 times and unlock Marbles",
    513: "Unlock Tainted Forgotten",
    514: "Unlock Tainted Cain",
    515: "Unlock Tainted Jacob",
    516: "Unlock Tainted Eden",
    523: "Donate to Battery Bums until they have paid out an item 5 times",
    545: "Kill 10 Battery Bums",
    546: "Break Hornfel's minecart, then kill him before he escapes",
    547: "Earn every Hard mode completion mark with every character who is not tainted",
    582: "Spend 40 or more coins in a single Shop",
    583: "In one run, hold 99 coins, then spend them all",
    636: "Earn every Hard mode completion mark with every character, tainted ones included",
    637: "Unlock every other achievement and collect every item (in Repentance+, its 4 achievements too)",
    638: "Play an online game",
    639: "Win an online run",
    640: "Win an online Daily run",
})

achievements = json.loads((ROOT / "data" / "achievements.json").read_text(encoding="utf-8"))
missing = {a["id"] for a in achievements if "how" not in a}
if set(c) != missing:
    raise SystemExit(f"not the missing set: extra {sorted(set(c) - missing)}, lacking {sorted(missing - set(c))}")

doc = {
    "source": {
        "page": "https://bindingofisaacrebirth.wiki.gg/wiki/Achievements",
        "revision": 276563,
        "read": "2026-12-24",
        "also": "The Forgotten's steps: https://bindingofisaacrebirth.wiki.gg/wiki/The_Forgotten, revision 274091",
        "note": "Facts from the page, in the site's own words. Repentance's condition where the page gives one "
                "per version. Only achievements the game's files don't describe, or describe wrongly "
                "(HOW_UNCONFIRMED in scripts/gamedata.py), are here.",
    },
    "conditions": {str(n): c[n] for n in sorted(c)},
}
out = ROOT / "data" / "unlock-conditions.json"
out.write_text(json.dumps(doc, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")
print(f"wrote {len(c)} conditions to {out}")
