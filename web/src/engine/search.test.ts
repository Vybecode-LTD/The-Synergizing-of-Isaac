import { describe, expect, it } from "vitest";
import detailsJson from "@data/details.json";
import { gameData } from "./data";
import { type Details, searchLines } from "./details";
import {
  PHRASES,
  filterSummary,
  find,
  matchScore,
  matchedFirst,
  matchesQuery,
  normalize,
  parseQuery,
  poolSearch,
  textScore,
} from "./search";
import { POOL_NAMES } from "./summary";

const names = (found: { results: { name: string }[] }) => found.results.map((e) => e.name);
const entries = [
  { name: "Mom's Knife", weight: 4 },
  { name: "Knife Piece 1", weight: 1 },
  { name: "Sacrificial Dagger", weight: 3 },
  { name: "Technology", weight: 3 },
  { name: "Technology 2", weight: 2 },
  { name: "Tech X", weight: 4 },
  { name: "Tech.5", weight: 2 },
  { name: "The Sad Onion", weight: 3 },
  { name: "Poké Go", weight: 1 },
];

describe("normalize", () => {
  it("ignores case, apostrophes, accents and punctuation", () => {
    expect(normalize("Mom's Knife")).toBe("moms knife");
    expect(normalize("  Poké Go ")).toBe("poke go");
    expect(normalize("Tech.5")).toBe("tech5");
    expect(normalize("20/20")).toBe("20 20");
  });
});

describe("matchScore", () => {
  it("ranks exact, prefix, word prefix, substring and loose matches in that order", () => {
    const scores = [
      matchScore("technology", "Technology"),
      matchScore("tech", "Technology"),
      matchScore("knife", "Mom's Knife"),
      matchScore("nolog", "Technology"),
      matchScore("tcx", "Tech X"),
    ];
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
    expect(new Set(scores).size).toBe(scores.length);
  });

  it("scores nothing for an empty query or no match", () => {
    expect(matchScore("", "Technology")).toBe(0);
    expect(matchScore("   ", "Technology")).toBe(0);
    expect(matchScore("zzz", "Technology")).toBe(0);
    // Two stray letters in order are not a match: that would match half the list.
    expect(matchScore("tx", "Tech X")).toBe(0);
  });
});

describe("find by name", () => {
  it("returns nothing for an empty query", () => {
    expect(find("", entries)).toEqual({ results: [], total: 0, filters: [] });
    expect(find("  ?! ", entries).results).toEqual([]);
  });

  it("finds a name typed without its apostrophe", () => {
    expect(names(find("moms kn", entries))).toEqual(["Mom's Knife"]);
  });

  it("puts the exact name first, then prefixes by weight", () => {
    expect(names(find("technology", entries))).toEqual(["Technology", "Technology 2"]);
    expect(names(find("tech", entries))).toEqual(["Tech X", "Technology", "Tech.5", "Technology 2"]);
  });

  it("matches a word in the middle of a name", () => {
    expect(names(find("knife", entries))).toEqual(["Knife Piece 1", "Mom's Knife"]);
    expect(names(find("onion", entries))).toEqual(["The Sad Onion"]);
  });

  it("honours the limit and still counts everything that matched", () => {
    const found = find("t", entries, 2);
    expect(found.results).toHaveLength(2);
    expect(found.total).toBeGreaterThan(2);
  });
});

describe("find by effect", () => {
  const pickups = [
    { name: "Spoon Bender", effect: "Homing tears", weight: 4 },
    { name: "Homing Thing", effect: "", weight: 1 },
    { name: "Dull Thing", effect: "Nothing much", weight: 4 },
  ];

  it("matches words of the effect below every name match", () => {
    expect(names(find("homing", pickups))).toEqual(["Homing Thing", "Spoon Bender"]);
  });

  it("needs every word, and three letters, before it reads the effect", () => {
    expect(names(find("homing tears", pickups))).toEqual(["Spoon Bender"]);
    expect(names(find("homing zzz", pickups))).toEqual([]);
    expect(names(find("ho", pickups))).toEqual(["Homing Thing"]);
  });
});

describe("parseQuery", () => {
  it("turns a room into a pool filter and keeps the other words", () => {
    expect(parseQuery("Angel Room")).toEqual({
      filters: [{ kind: "pool", value: "angel", label: "Angel Room" }],
      text: "",
    });
    expect(parseQuery("devil deal brim").text).toBe("brim");
  });

  it("knows the other names, plurals and a trailing 'pool' or 'items'", () => {
    const pools = (q: string) => parseQuery(q).filters.map((f) => f.value);
    expect(pools("item room")).toEqual(["treasure"]);
    expect(pools("devil deals")).toEqual(["devil"]);
    expect(pools("secret rooms")).toEqual(["secret"]);
    expect(pools("angel room pool")).toEqual(["angel"]);
    expect(pools("shop items")).toEqual(["shop"]);
    expect(pools("Mom's Chest")).toEqual(["momsChest"]);
    expect(parseQuery("angel room pool").text).toBe("");
  });

  it("does not drop a filler word that starts the next phrase", () => {
    // PR #18 review: "item" after "q4" began "item room" and was dropped, leaving "room" as text.
    expect(parseQuery("q4 item room")).toEqual({
      filters: [
        { kind: "quality", value: 4, label: "Quality 4" },
        { kind: "pool", value: "treasure", label: "Treasure Room" },
      ],
      text: "",
    });
    expect(parseQuery("angel room item room").filters.map((f) => f.value)).toEqual(["angel", "treasure"]);
    expect(parseQuery("shop items").text).toBe("");
  });

  it("matches the longest phrase first", () => {
    // Pinned directly: today "ultra secret room" comes before "ultra secret" in the list by chance alone.
    const lengths = PHRASES.map((p) => p.words.length);
    expect(lengths).toEqual([...lengths].sort((a, b) => b - a));
    expect(parseQuery("ultra secret room")).toEqual({
      filters: [{ kind: "pool", value: "ultraSecret", label: "Ultra Secret Room" }],
      text: "",
    });
    expect(parseQuery("devil beggar").filters.map((f) => f.value)).toEqual(["demonBeggar"]);
    expect(parseQuery("baby shop").filters.map((f) => f.value)).toEqual(["babyShop"]);
  });

  it("reads quality and type, and lists a filter once", () => {
    expect(parseQuery("quality 4 actives q4").filters).toEqual([
      { kind: "quality", value: 4, label: "Quality 4" },
      { kind: "type", value: "active", label: "Active" },
    ]);
  });

  it("leaves single words that are part of a name alone", () => {
    for (const word of ["angel", "devil", "secret", "curse", "treasure", "chest", "store"]) {
      expect(parseQuery(word)).toEqual({ filters: [], text: word });
    }
  });
});

describe("phrases and the roster", () => {
  const roster = [...gameData.items, ...gameData.trinkets].map((p) => normalize(p.name).split(" "));

  it("never hides a name: no phrase is part of an item or trinket name, even half typed", () => {
    const clashes: string[] = [];
    for (const p of PHRASES) {
      for (const words of roster) {
        for (let i = 0; i + p.words.length <= words.length; i += 1) {
          const window = words.slice(i, i + p.words.length);
          const last = p.words.length - 1;
          const [nameWord = "", phraseWord = ""] = [window[last], p.words[last]];
          if (window.slice(0, last).every((w, k) => w === p.words[k]) && nameWord.startsWith(phraseWord)) {
            clashes.push(`${p.words.join(" ")} / ${words.join(" ")}`);
          }
        }
      }
    }
    expect(clashes).toEqual([]);
  });

  it("names every pool the items come from", () => {
    const pools = new Set(gameData.items.flatMap((i) => i.pools ?? []));
    expect(pools.size).toBeGreaterThan(20);
    for (const pool of pools) {
      expect(POOL_NAMES[pool], pool).toBeDefined();
      expect(parseQuery(poolSearch(pool)).filters).toEqual([{ kind: "pool", value: pool, label: POOL_NAMES[pool] }]);
    }
  });
});

describe("filters on the real roster", () => {
  const items = gameData.items;
  const count = (q: string) => items.filter((i) => matchesQuery(parseQuery(q), i)).length;
  const inPool = (pool: string) => items.filter((i) => i.pools?.includes(pool)).length;

  it("lists exactly the items of a pool", () => {
    expect(count("angel room")).toBe(inPool("angel"));
    expect(count("devil deal")).toBe(inPool("devil"));
    expect(inPool("angel")).toBeGreaterThan(0);
  });

  it("ORs two of one kind and ANDs different kinds", () => {
    const either = items.filter((i) => i.pools?.includes("angel") || i.pools?.includes("devil")).length;
    expect(count("angel room devil room")).toBe(either);
    const angelQ4 = items.filter((i) => i.pools?.includes("angel") && i.quality === 4).length;
    expect(count("angel room quality 4")).toBe(angelQ4);
    expect(angelQ4).toBeLessThan(inPool("angel"));
  });

  it("fails every trinket on a pool, quality or type, since a trinket has none", () => {
    for (const q of ["shop", "quality 1", "passive"]) {
      expect(gameData.trinkets.filter((t) => matchesQuery(parseQuery(q), t))).toEqual([]);
    }
  });

  it("puts Brimstone first among the Devil Room items that mention it", () => {
    const found = find("devil deal brimst", items).results;
    expect(found[0]?.name).toBe("Brimstone");
    expect(found.length).toBeGreaterThan(1);
    expect(found.every((i) => i.pools?.includes("devil"))).toBe(true);
  });
});

describe("filterSummary", () => {
  it("says which filters apply", () => {
    expect(filterSummary(parseQuery("angel room devil room quality 4 active").filters)).toBe(
      "found in Angel Room or Devil Room · Quality 4 · Active",
    );
    expect(filterSummary([])).toBe("");
  });
});

// dev plans/contracts/game-lines-and-lookups.md, part B
describe("find by the game's own lines", () => {
  // Made-up pickups, so no line here passes for a fact about a real one.
  const pickups = [
    { name: "Lines Only", lines: ["Grants flight", "Spectral tears"], weight: 9 },
    { name: "Short Line Too", effect: "Flight", lines: ["Isaac can fly over obstacles"], weight: 1 },
    { name: "Flight Path", weight: 0 },
    { name: "Neither", effect: "Tears up", lines: ["+0.7 tears"], weight: 9 },
  ];

  it("ranks a name first, then the short line, then the game's lines", () => {
    expect(names(find("flight", pickups))).toEqual(["Flight Path", "Short Line Too", "Lines Only"]);
    const [byLines, byEffect, byName] = pickups.map((pickup) => textScore("flight", pickup));
    expect(byLines).toBe(3);
    expect(byEffect).toBeGreaterThan(byLines!);
    expect(byName).toBeGreaterThan(byEffect!);
  });

  it("needs every word to start a word of the lines, in any of them", () => {
    expect(names(find("spectral flight", pickups))).toEqual(["Lines Only"]);
    expect(names(find("spectral homing", pickups))).toEqual([]);
    expect(names(find("obstacle", pickups))).toEqual(["Short Line Too"]);
  });

  it("needs three letters before it reads the lines", () => {
    expect(textScore("fl", pickups[0]!)).toBe(0);
    expect(textScore("fli", pickups[0]!)).toBe(3);
  });

  it("scores nothing without lines, as before they have loaded", () => {
    expect(textScore("flight", { name: "Lines Only" })).toBe(0);
    expect(textScore("flight", { name: "Lines Only", lines: [] })).toBe(0);
  });

  it("finds every item whose lines say flight, more than the short line alone finds", () => {
    const details = detailsJson as unknown as Details;
    const says = (text: string) => normalize(text).split(" ").some((word) => word.startsWith("flight"));
    const plain = gameData.items;
    const withLines = plain.map((item) => ({ ...item, lines: searchLines(details, "item", item.id) }));
    const byLines = withLines.filter((item) => says(item.lines.join(" "))).map((item) => item.name);
    const before = find("flight", plain, plain.length);
    const after = find("flight", withLines, plain.length);

    // Not vacuous: the lines add items the short line does not find, and none is lost.
    expect(byLines.length).toBeGreaterThan(0);
    expect(after.total).toBeGreaterThan(before.total);
    expect(names(after)).toEqual(expect.arrayContaining(byLines));
    expect(names(after)).toEqual(expect.arrayContaining(names(before)));
    // What the name or the short line found still comes first, in the order it had.
    expect(names(after).slice(0, before.total)).toEqual(names(before));
  });

  it("joins a room filter with the lines", () => {
    const details = detailsJson as unknown as Details;
    const withLines = gameData.items.map((item) => ({ ...item, lines: searchLines(details, "item", item.id) }));
    const found = find("angel room flight", withLines, withLines.length);
    expect(found.total).toBeGreaterThan(0);
    expect(found.results.every((item) => item.pools?.includes("angel"))).toBe(true);
  });
});

describe("matchedFirst", () => {
  const lines = ["Homing tears", "2.3x damage multiplier", "Fully heals red hearts"];

  it("moves the first line that answers the search to the front and keeps the rest in order", () => {
    expect(matchedFirst("heal", lines)).toEqual(["Fully heals red hearts", "Homing tears", "2.3x damage multiplier"]);
    expect(matchedFirst("zzz damage", lines)).toEqual(["2.3x damage multiplier", "Homing tears", "Fully heals red hearts"]);
  });

  it("leaves the lines as they are when the first answers, when none does, and for no search", () => {
    expect(matchedFirst("homing", lines)).toEqual(lines);
    expect(matchedFirst("brimstone", lines)).toEqual(lines);
    expect(matchedFirst("", lines)).toEqual(lines);
    expect(matchedFirst("heal", [])).toEqual([]);
  });

  it("hands back a list of its own", () => {
    expect(matchedFirst("homing", lines)).not.toBe(lines);
  });
});
