import { describe, expect, it } from "vitest";
import detailsJson from "@data/details.json";
import { gameData } from "./data";
import type { Details, DetailKind } from "./details";
import { notePicture } from "./note-picture";

// dev plans/contracts/layout-polish.md, section 3
const details = detailsJson as Details;
const itemId = (name: string) => gameData.items.find((item) => item.name === name)!.id;
const trinketId = (name: string) => gameData.trinkets.find((trinket) => trinket.name === name)!.id;
const POSTER = { kind: "trinket" as const, id: trinketId("Missing Poster") };
const BRIMSTONE = { kind: "item" as const, id: itemId("Brimstone") };
const PILL = { kind: "pill" as const, id: 1 };
const CARD = { kind: "card" as const, id: 1 };

describe("the picture beside a condition", () => {
  it.each([
    ["As Keeper", "keeper"],
    // The first one named, and the whole of a name rather than the part of it another character has.
    ["As Keeper or Tainted Keeper", "keeper"],
    ["As Tainted Keeper", "tainted-keeper"],
    ["As The Lost", "the-lost"],
    ["Horse pill and as Tainted Blue Baby", "tainted-blue-baby"],
  ])("is the character's for %j", (label, slug) => {
    expect(gameData.characterBySlug.has(slug)).toBe(true);
    expect(notePicture(label, PILL, gameData)).toEqual({ kind: "character", slug });
  });

  it.each([
    ["With Jacob's Ladder and 120 Volt", "item", "Jacob's Ladder"],
    ["With The Left Hand", "trinket", "The Left Hand"],
    ["With Safety Scissors", "trinket", "Safety Scissors"],
    ["With Tarot Cloth and with The Left Hand", "item", "Tarot Cloth"],
    ["In Greed Mode and with Tarot Cloth", "item", "Tarot Cloth"],
    // Not PhD, which its name ends with.
    ["Horse pill and with False PHD", "item", "False PHD"],
  ] as const)("is the pickup's for %j", (label, kind, name) => {
    const id = kind === "item" ? itemId(name) : trinketId(name);
    expect(notePicture(label, CARD, gameData)).toEqual({ kind, id, golden: false });
  });

  it("is the trinket itself, on gold, when being golden is enough", () => {
    for (const label of ["Golden", "Golden or with Mom's Box", "Golden or with Mom's Box, or both"]) {
      expect(notePicture(label, POSTER, gameData), label).toEqual({ ...POSTER, golden: true });
    }
  });

  it("is the other pickup, on gold, when it takes both", () => {
    expect(notePicture("Golden and with Mom's Box", POSTER, gameData)).toEqual({
      kind: "item",
      id: itemId("Mom's Box"),
      golden: true,
    });
  });

  it("is the item itself for another copy of it", () => {
    expect(notePicture("With another copy", BRIMSTONE, gameData)).toEqual({ ...BRIMSTONE, golden: false });
  });

  it("is the pill itself for a horse pill, and the site's coin for Greed Mode", () => {
    const { slug } = gameData.pills.find(({ id }) => id === PILL.id)!;
    expect(notePicture("Horse pill", PILL, gameData)).toEqual({ kind: "pill", slug });
    expect(notePicture("In Greed Mode", CARD, gameData)).toEqual({ kind: "own", picture: "coin" });
  });

  it("is nothing for a condition it can't read, or a name that only starts another word", () => {
    expect(notePicture("On a Tuesday", BRIMSTONE, gameData)).toBeUndefined();
    expect(notePicture("With Brimstones", BRIMSTONE, gameData)).toBeUndefined();
    expect(notePicture("With nothing the game has", BRIMSTONE, gameData)).toBeUndefined();
  });

  it("is found for every condition the game's lines have", () => {
    const kinds: DetailKind[] = ["item", "trinket", "card", "pill"];
    const missing = new Set<string>();
    let seen = 0;
    for (const kind of kinds) {
      for (const [id, detail] of Object.entries(details[`${kind}s`] ?? {})) {
        for (const note of detail.notes ?? []) {
          seen += 1;
          if (!notePicture(note.label, { kind, id: Number(id) }, gameData)) missing.add(note.label);
        }
      }
    }
    expect([...missing]).toEqual([]);
    // 65 different labels on 27 December 2026: the loop above read the real file.
    expect(seen).toBeGreaterThan(500);
  });
});
