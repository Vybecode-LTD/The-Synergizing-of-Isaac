import { describe, expect, it } from "vitest";
import { ITEMS, TRINKETS } from "../test/fixtures";
import { gameData } from "./data";
import { pageContent } from "../seo";
import {
  type TransformationProgress,
  factLines,
  formatStat,
  progressText,
  statLines,
  totalStats,
  transformationNames,
  transformationProgress,
  unlockLine,
} from "./summary";
import type { Item, Trinket } from "./types";

const pick = (...ids: number[]) => ITEMS.filter((i) => ids.includes(i.id));

describe("formatStat", () => {
  it("signs flat changes and marks multipliers", () => {
    expect(formatStat("damage", 1.5)).toBe("+1.5");
    expect(formatStat("tears", -0.4)).toBe("−0.4");
    expect(formatStat("damageMult", 2)).toBe("×2");
    expect(formatStat("tearsMult", 0.33)).toBe("×0.33");
  });
});

describe("statLines", () => {
  it("lists an item's changes in a fixed order and skips zeros", () => {
    const lines = statLines({ luck: 1, damage: 0, tears: 0.7, damageMult: 1.5 });
    expect(lines.map((l) => `${l.label} ${l.text}`)).toEqual(["Damage ×1.5", "Tears +0.7", "Luck +1"]);
  });

  it("is empty for an item with no stats", () => {
    expect(statLines(undefined)).toEqual([]);
  });
});

describe("totalStats", () => {
  it("adds flat changes and multiplies multipliers across items and trinkets", () => {
    const lines = totalStats([...pick(1, 8, 9), TRINKETS[0]!]);
    expect(lines.map((l) => `${l.key} ${l.text}`)).toEqual([
      "damage +3.5", // 0.5 + 1 + 2
      "damageMult ×1.5",
      "tears +0.2",
      "tearsMult ×0.33",
    ]);
  });

  it("is empty for nothing", () => {
    expect(totalStats([])).toEqual([]);
  });

  it("drops a stat whose changes cancel out", () => {
    // Review finding: 0.1 + 0.2 - 0.3 is 5.6e-17 in floating point, which was shown as "+0".
    const speed = (value: number) => ({ ...ITEMS[0]!, stats: { speed: value } });
    expect(totalStats([speed(0.1), speed(0.2), speed(-0.3)])).toEqual([]);
    // Controls: a real remainder is kept, and so is a small one.
    expect(totalStats([speed(0.1), speed(0.2), speed(-0.2)]).map((l) => l.text)).toEqual(["+0.1"]);
    expect(totalStats([speed(0.01)]).map((l) => l.text)).toEqual(["+0.01"]);
  });
});

// The real data: these facts are the wiki's Repentance lists (data/transformations.json, decision 0006).
const item = (name: string) => {
  const found = gameData.items.find((i) => i.name === name);
  if (!found) throw new Error(`no item ${name}`);
  return found;
};
const trinket = (name: string) => {
  const found = gameData.trinkets.find((t) => t.name === name);
  if (!found) throw new Error(`no trinket ${name}`);
  return found;
};
const progress = (...entries: (Item | Trinket)[]) => transformationProgress(entries, gameData.transformations);
const row = (rows: TransformationProgress[], id: string) => rows.find((r) => r.id === id);

describe("transformationProgress", () => {
  it("counts as Repentance does and keeps what Repentance+ adds apart", () => {
    // Infestation counts toward Beelzebub only in Repentance+ (the tracker counted it everywhere).
    const beelzebub = row(progress(item("Halo of Flies"), item("Skatole"), item("Infestation")), "beelzebub")!;
    expect(beelzebub).toMatchObject({ count: 2, plus: 1, needs: 3, done: false, doneInPlus: true, plusOnly: false });
    expect(progressText(beelzebub)).toBe("2 of 3; 3 of 3 in Repentance+");
  });

  it("counts Skatole toward Oh Crap, which the tracker left out", () => {
    const rows = progress(item("Skatole"));
    expect(rows.map((r) => [r.id, r.count])).toEqual([
      ["beelzebub", 1],
      ["oh-crap", 1],
    ]);
  });

  it("counts a trinket where the game does: Kid's Drawing toward Guppy", () => {
    const guppy = row(progress(item("Guppy's Head"), item("Guppy's Tail"), trinket("Kid's Drawing")), "guppy")!;
    expect(guppy).toMatchObject({ count: 3, done: true });
    expect(progressText(guppy)).toBe("3 of 3, transformed");
  });

  it("shows Necromancer as a Repentance+ transformation", () => {
    const rows = progress(item("The Necronomicon"), item("Missing Page 2"), trinket("A Missing Page"));
    const necromancer = row(rows, "necromancer")!;
    expect(necromancer).toMatchObject({ count: 0, plus: 3, plusOnly: true, done: false, doneInPlus: true });
    expect(progressText(necromancer)).toBe("Repentance+ only: 3 of 3, transformed");
    expect(progressText({ ...necromancer, plus: 1, doneInPlus: false })).toBe("Repentance+ only: 1 of 3");
    // The Necronomicon still counts toward Bookworm in Repentance.
    expect(row(rows, "bookworm")).toMatchObject({ count: 1, plus: 0 });
  });

  it("no longer counts Guardian Angel toward Seraphim", () => {
    expect(progress(item("Guardian Angel")).map((r) => r.id)).toEqual(["conjoined"]);
  });

  it("carries a note where pills count too (Stompy)", () => {
    expect(row(progress(item("Leo")), "stompy")).toMatchObject({ count: 1, note: "One Makes You Larger pills count too." });
  });

  it("lists the closest first and stops counting past three", () => {
    const rows = progress(item("Brimstone"), item("Abaddon"), item("The Pact"), item("The Mark"), item("Mom's Knife"));
    expect(rows.map((r) => [r.id, r.count])).toEqual([
      ["leviathan", 4],
      ["yes-mother", 1],
    ]);
    expect(progressText(rows[0]!)).toBe("3 of 3, transformed");
    expect(progressText(rows[1]!)).toBe("1 of 3");
  });

  it("counts nothing for pickups that count toward nothing", () => {
    expect(progress(item("The Sad Onion"))).toEqual([]);
  });
});

describe("factLines", () => {
  const base = ITEMS[0]!;
  const lines = (fields: Partial<Item>) =>
    factLines({ ...base, ...fields }, pageContent.facts, gameData.achievementById).map(
      ({ label, value }) => `${label}: ${value}`,
    );

  it("writes one charge and one heart in the singular", () => {
    expect(lines({ charge: 1, devilPrice: 1 })).toEqual(["Charge: 1 charge", "Devil deal price: 1 heart container"]);
  });

  it("says a varying charge changes, rather than giving one count", () => {
    expect(lines({ charge: "varies" })).toEqual(["Charge: Changes with each use"]);
  });

  it("lists pickups as bombs, keys, coins, whatever order they come in", () => {
    expect(lines({ pickups: { coins: 3, keys: 1, bombs: 5 } })).toEqual(["Gives: 5 bombs, 1 key, 3 coins"]);
  });

  it("keeps Charge, Devil deal price, Gives, Unlock in that order", () => {
    expect(lines({ unlock: 29, pickups: { keys: 2 }, devilPrice: 2, charge: "timed" })).toEqual([
      "Charge: Recharges over time",
      "Devil deal price: 2 heart containers",
      "Gives: 2 keys",
      "Unlock: Kill Isaac with Blue Baby (achievement 29)",
    ]);
  });

  it("says nothing for a pickup the files say nothing about, and reads a trinket's unlock", () => {
    expect(lines({})).toEqual([]);
    const trinket: Trinket = { ...TRINKETS[0]!, unlock: 101 };
    expect(factLines(trinket, pageContent.facts, gameData.achievementById)).toEqual([
      { label: "Unlock", value: "Beat Challenge #15 (achievement 101)" },
    ]);
  });

  // dev plans/contracts/repentance-plus-facts.md
  it("ends with what Repentance+ changes, in the contract's order", () => {
    const plus = {
      poolsRemoved: ["beggar", "shop"],
      poolsAdded: ["devil"],
      devilPrice: 1 as const,
      charge: 4,
      quality: 3 as const,
    };
    expect(lines({ unlock: 1, plus })).toEqual([
      "Unlock: Have 7 or more max red hearts at one time (achievement 1)",
      "In Repentance+: Quality 3; 4 charges; devil deal price 1 heart container; also found in Devil Room; " +
        "no longer found in Beggar, Shop",
    ]);
  });

  it("starts the Repentance+ line with a capital, and keeps the charge's own words lower case after it", () => {
    expect(lines({ plus: { charge: "timed" } })).toEqual(["In Repentance+: Recharges over time"]);
    expect(lines({ plus: { quality: 0, charge: "special" } })).toEqual([
      "In Repentance+: Quality 0; charges its own way",
    ]);
  });

  it("names a pool it has no name for by its id rather than dropping it", () => {
    expect(lines({ plus: { poolsAdded: ["attic"] } })).toEqual(["In Repentance+: Also found in attic"]);
  });
});

// dev plans/contracts/unlock-checklist.md
describe("unlockLine", () => {
  const line = (n: number) => unlockLine(n, gameData.achievementById, pageContent.facts);

  it("says how to earn the achievement where the game's files say and the wiki agrees", () => {
    expect(line(1)).toEqual({ label: "Unlock", value: "Have 7 or more max red hearts at one time (achievement 1)" });
  });

  // dev plans/contracts/game-descriptions.md, section 4
  it("says what the wiki says where the game's files don't", () => {
    // Rune of Berkano: the file's comment is another achievement's, so the words are from
    // data/unlock-conditions.json.
    expect(line(95).value).toBe("Beat Challenge #20 (Purist) (achievement 95)");
    expect(gameData.achievements.filter((a) => !a.how)).toEqual([]);
  });

  it("says so, rather than guessing, for an achievement with no way to earn it written down", () => {
    // `validate` refuses such data; this is what a page would fall back to.
    const silent = new Map([[95, { id: 95, name: "Rune of Berkano" }]]);
    expect(unlockLine(95, silent, pageContent.facts).value).toBe(
      "Achievement 95 (the game’s files don’t say how to earn it)",
    );
  });

  it("still names an achievement the data has no record of, rather than dropping the line", () => {
    expect(line(9999).value).toBe("Achievement 9999 (the game’s files don’t say how to earn it)");
  });
});

describe("transformationNames", () => {
  const names = (record: Item | Trinket) => transformationNames(record, gameData.transformations, "{name} (Repentance+ only)");
  it("writes the Repentance ones first, then those that count only in Repentance+", () => {
    expect(names(item("Seraphim"))).toBe("Conjoined, Seraphim (Repentance+ only)");
    expect(names(trinket("Bob's Bladder"))).toBe("Bob (Repentance+ only)");
    expect(names(item("Brimstone"))).toBe("Leviathan");
  });
  it("is empty for a pickup that counts toward nothing, and keeps an unknown id visible", () => {
    expect(names(item("The Sad Onion"))).toBe("");
    expect(transformationNames({ transformations: ["mystery"] }, [], "{name}+")).toBe("mystery");
  });
});
