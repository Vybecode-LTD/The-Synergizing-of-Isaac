import { describe, expect, it } from "vitest";
import { CHARACTERS, ITEMS, RECORDS, TRINKETS, world } from "../test/fixtures";
import { MAX_CHOICES, bestFit, compareChoices, fitReason, partnersText, readChoices, type Choice } from "./choices";
import { createGameData } from "./data";
import type { Build, Item, Transformation } from "./types";

const build = (items: number[] = [], trinkets: number[] = [], character: string | null = null): Build => ({
  character,
  items,
  trinkets,
});
const ids = (list: { id: string }[]) => list.map((s) => s.id);

/** The fixture world with Leviathan (Brim, Pact and Mark count; Plus counts only in Repentance+). */
const LEVIATHAN: Transformation = {
  id: "leviathan",
  name: "Leviathan",
  needs: 3,
  page: "Leviathan",
  revision: 1,
  items: [1, 8, 9],
  trinkets: [],
  plusItems: [10],
  plusTrinkets: [],
};
const PLUS: Item = {
  id: 10,
  slug: "plus",
  name: "Plus",
  dlc: "Repentance+",
  effect: "",
  quality: 1,
  type: "passive",
  transformationsPlus: ["leviathan"],
};
const PACT_KID = { slug: "pact-kid", name: "Pact Kid", tainted: false, gameId: 3, startingItems: [8], marks: {} };
const tworld = createGameData([...ITEMS, PLUS], TRINKETS, [...CHARACTERS, PACT_KID], RECORDS, [LEVIATHAN]);

describe("compareChoices", () => {
  it("lists what each choice would add, in the order given", () => {
    const [tammy, tech] = compareChoices(build([1]), world, [
      { kind: "item", id: 2 },
      { kind: "item", id: 4 },
    ]);
    expect(tammy).toMatchObject({ kind: "item", id: 2, best: "S" });
    expect(ids(tammy!.gains)).toEqual(["brim+tammy"]);
    expect(tech).toMatchObject({ kind: "item", id: 4, best: "A" });
    expect(ids(tech!.gains)).toEqual(["brim+tech"]);
  });

  it("leaves out what the build already has, and orders the gains best first", () => {
    const [tech] = compareChoices(build([1, 2, 3]), world, [{ kind: "item", id: 4 }]);
    // brim+tammy is already there; Tech brings the A pair, the A trio and the B pair.
    expect(ids(tech!.gains)).toEqual(["brim+knife+tech", "brim+tech", "knife+tech"]);
  });

  it("gains nothing and has no best rating when nothing is completed", () => {
    const [onion] = compareChoices(build([1]), world, [{ kind: "item", id: 6 }]);
    expect(onion).toMatchObject({ gains: [], best: null, transformations: [] });
  });

  it("counts a character's own synergy only for that character, and what the character starts with", () => {
    const pick = [{ kind: "item" as const, id: 5 }];
    expect(ids(compareChoices(build([], [], "zed"), world, pick)[0]!.gains)).toEqual(["right+c-zed"]);
    expect(ids(compareChoices(build([], [], "lil"), world, pick)[0]!.gains)).toEqual(["right+c-lil"]);
    expect(compareChoices(build(), world, pick)[0]!.gains).toEqual([]);
    // Lil starts with Box, so Tech completes box+tech for her.
    expect(ids(compareChoices(build([], [], "lil"), world, [{ kind: "item", id: 4 }])[0]!.gains)).toEqual([
      "box+tech",
    ]);
  });

  it("compares a trinket, with its own synergy and stats", () => {
    const [horn] = compareChoices(build([1]), world, [{ kind: "trinket", id: 1 }]);
    expect(ids(horn!.gains)).toEqual(["brim+t-horn", "t-horn"]);
    expect(horn!.stats.map((s) => s.text)).toEqual(["+2"]);
  });

  it("gives the choice's own stat changes, not the build's", () => {
    const [mark] = compareChoices(build([6]), world, [{ kind: "item", id: 9 }]);
    expect(mark!.stats.map((s) => `${s.label} ${s.text}`)).toEqual(["Damage +1", "Damage ×1.5"]);
  });

  it("says when a choice completes a transformation, and when the build had already finished it", () => {
    const [mark] = compareChoices(build([1, 8]), tworld, [{ kind: "item", id: 9 }]);
    expect(mark!.transformations).toEqual([
      expect.objectContaining({ id: "leviathan", name: "Leviathan", completes: true, completesInPlus: true }),
    ]);
    expect(mark!.transformations[0]!.after).toMatchObject({ count: 3, needs: 3, done: true });

    const [one] = compareChoices(build([]), tworld, [{ kind: "item", id: 9 }]);
    expect(one!.transformations[0]).toMatchObject({ completes: false, completesInPlus: false });
    expect(one!.transformations[0]!.after).toMatchObject({ count: 1 });

    // Already transformed: one more counts, but completes nothing.
    const [more] = compareChoices(build([1, 8, 9]), tworld, [{ kind: "item", id: 10 }]);
    expect(more!.transformations[0]).toMatchObject({ completes: false, completesInPlus: false });
  });

  it("counts what the character starts with toward a transformation", () => {
    // Pact Kid starts with Pact: Brim and Mark finish Leviathan.
    const [mark] = compareChoices(build([1], [], "pact-kid"), tworld, [{ kind: "item", id: 9 }]);
    expect(mark!.transformations[0]).toMatchObject({ completes: true });
  });

  it("counts a Repentance+ only pickup toward Repentance+ alone", () => {
    const [plus] = compareChoices(build([1, 8]), tworld, [{ kind: "item", id: 10 }]);
    expect(plus!.transformations[0]).toMatchObject({ completes: false, completesInPlus: true });
    expect(plus!.transformations[0]!.after).toMatchObject({ count: 2, plus: 1, doneInPlus: true });
  });

  it("lists only the transformations the choice itself counts toward", () => {
    const [tech] = compareChoices(build([1]), tworld, [{ kind: "item", id: 4 }]);
    expect(tech!.transformations).toEqual([]);
  });

  it("takes at most four choices", () => {
    expect(MAX_CHOICES).toBe(4);
  });
});

describe("bestFit", () => {
  const choose = (b: Build, picks: [kind: "item" | "trinket", id: number][], data = world): Choice[] =>
    compareChoices(
      b,
      data,
      picks.map(([kind, id]) => ({ kind, id })),
    );

  it("picks the best rating first", () => {
    expect(bestFit(choose(build([1]), [["item", 4], ["item", 2]]))).toBe(1);
  });

  it("then the most synergies", () => {
    // With Brim and Knife, Tech brings A, A and B; Horn brings B and C.
    const choices = choose(build([1, 3]), [["item", 4], ["trinket", 1]]);
    expect(choices.map((c) => c.best)).toEqual(["A", "B"]);
    expect(bestFit(choices)).toBe(0);
    // The same best rating, A, from one synergy against three: the three win.
    const one = { ...choices[0]!, gains: choices[0]!.gains.slice(0, 1) };
    expect(bestFit([one, choices[0]!])).toBe(1);
  });

  it("then a finished transformation", () => {
    const [mark, plus] = choose(build([1, 8]), [["item", 9], ["item", 10]], tworld);
    expect(mark!.gains).toEqual([]);
    expect(bestFit([plus!, mark!])).toBe(1);
  });

  it("lets a later, better choice break a tie between earlier ones", () => {
    expect(bestFit(choose(build([1]), [["item", 4], ["item", 4], ["item", 2]]))).toBe(2);
  });

  it("names no fit for one choice, a tie, or when nothing is gained", () => {
    expect(bestFit(choose(build([1]), [["item", 2]]))).toBeNull();
    const [a, b] = choose(build([1]), [["item", 4], ["item", 4]]);
    expect(bestFit([a!, b!])).toBeNull();
    expect(bestFit(choose(build([1]), [["item", 6], ["item", 7]]))).toBeNull();
    expect(bestFit([])).toBeNull();
  });
});

describe("readChoices", () => {
  it("keeps known pickups, once each, four at most", () => {
    const raw = [
      { kind: "item", id: 1 },
      { kind: "item", id: 1 },
      { kind: "trinket", id: 1 },
      { kind: "item", id: 999 },
      { kind: "rune", id: 2 },
      { kind: "item", id: "2" },
      null,
      { kind: "item", id: 2 },
      { kind: "item", id: 3 },
      { kind: "item", id: 4 },
    ];
    expect(readChoices(raw, world)).toEqual([
      { kind: "item", id: 1 },
      { kind: "trinket", id: 1 },
      { kind: "item", id: 2 },
      { kind: "item", id: 3 },
    ]);
  });

  it("reads anything else as no choices", () => {
    expect(readChoices("i=1", world)).toEqual([]);
    expect(readChoices(null, world)).toEqual([]);
  });
});

describe("fitReason and partnersText", () => {
  it("says why a choice fits: its best synergy, with whom", () => {
    const [tammy] = compareChoices(build([1]), world, [{ kind: "item", id: 2 }]);
    expect(fitReason(tammy!, world)).toBe("S synergy with Brim");
  });

  it("or the transformation it completes", () => {
    const [mark] = compareChoices(build([1, 8]), tworld, [{ kind: "item", id: 9 }]);
    expect(fitReason(mark!, tworld)).toBe("Completes Leviathan");
  });

  it("names the other pieces of a synergy, or the character", () => {
    const trio = world.synergies.find((s) => s.id === "brim+knife+tech")!;
    expect(partnersText(trio, "item", 4, world)).toBe("with Brim and Knife");
    const horn = world.synergies.find((s) => s.id === "brim+t-horn")!;
    expect(partnersText(horn, "trinket", 1, world)).toBe("with Brim");
    const zed = world.synergies.find((s) => s.id === "right+c-zed")!;
    expect(partnersText(zed, "item", 5, world)).toBe("for this character");
  });

  it("calls a pickup's synergy with nothing else what it is: on its own", () => {
    const horn = world.synergies.find((s) => s.id === "t-horn")!;
    expect(partnersText(horn, "trinket", 1, world)).toBe("on its own");
    const [choice] = compareChoices(build([6]), world, [{ kind: "trinket", id: 1 }]);
    expect(fitReason(choice!, world)).toBe("C synergy on its own");
  });
});
