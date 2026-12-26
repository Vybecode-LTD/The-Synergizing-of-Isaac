import { describe, expect, it } from "vitest";
import {
  around,
  poolList,
  poolSlug,
  transformationCount,
  transformationMembers,
  transformationNeeds,
  wikiPageUrl,
} from "./browse";
import { gameData } from "./data";
import type { Item } from "./types";

const transformation = (id: string) => gameData.transformations.find((t) => t.id === id)!;
const names = (ids: number[]) => ids.map((id) => gameData.itemById.get(id)!.name);

// dev plans/contracts/cards-runes-pills-pages.md
describe("the ones around it in a list that runs round", () => {
  const ten = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

  it("is three on each side, in the list's order, and every link is returned", () => {
    expect(around(ten, 15)).toEqual([12, 13, 14, 16, 17, 18]);
    expect(around(ten, 11)).toEqual([12, 13, 14, 18, 19, 20]);
    expect(around(ten, 20)).toEqual([11, 12, 13, 17, 18, 19]);
    for (const own of ten) for (const other of around(ten, own)) expect(around(ten, other)).toContain(own);
  });

  it("is all the others when the list is short", () => {
    expect(around([1, 2, 3], 2)).toEqual([1, 3]);
    expect(around([1, 2, 3, 4, 5, 6, 7], 1)).toEqual([2, 3, 4, 5, 6, 7]);
    expect(around([1], 1)).toEqual([]);
  });
});

describe("item pools", () => {
  it.each([
    ["Devil Room", "devil-room"],
    ["Mom's Chest", "moms-chest"],
    ["Mom’s Chest", "moms-chest"],
    ["Ultra Secret Room", "ultra-secret-room"],
    ["  Odd -- Name!  ", "odd-name"],
  ])("gives %s the address %s", (name, slug) => {
    expect(poolSlug(name)).toBe(slug);
  });

  it("has a page for every pool an item is found in, each at its own address", () => {
    const pools = poolList(gameData);
    expect(pools).toHaveLength(24);
    expect(new Set(pools.map((p) => p.slug)).size).toBe(24);
    const inData = new Set(gameData.items.flatMap((i) => i.pools ?? []));
    for (const pool of inData) expect(pools.map((p) => p.id)).toContain(pool);
  });

  it("lists a pool best quality first, then by name", () => {
    const devil = poolList(gameData).find((p) => p.slug === "devil-room")!;
    const items = devil.items.map((id) => gameData.itemById.get(id)!);
    expect(items[0]!.name).toBe("Abyss");
    for (let n = 1; n < items.length; n++) {
      const [a, b] = [items[n - 1]!, items[n]!];
      expect(a.quality > b.quality || (a.quality === b.quality && a.name < b.name)).toBe(true);
    }
  });

  it("takes what Repentance+ adds and removes from each item's plus", () => {
    const pools = poolList(gameData);
    const devil = pools.find((p) => p.id === "devil")!;
    expect(names(devil.plusAdded)).toEqual(["Dry Baby"]);
    expect(names(devil.plusRemoved)).toEqual(["Brother Bobby", "Sister Maggy"]);
    expect(devil.items).not.toContain(gameData.itemBySlug.get("dry-baby")!.id);
    expect(pools.find((p) => p.id === "angel")).toMatchObject({ plusAdded: [], plusRemoved: [] });
  });

  it("orders names by code point, as the server does", () => {
    const item = (id: number, name: string): Item => ({ ...gameData.items[0]!, id, name, quality: 2, pools: ["shop"] });
    const pool = poolList({ items: [item(1, "b"), item(2, "B"), item(3, "a")] }).find((p) => p.id === "shop")!;
    expect(pool.items).toEqual([2, 3, 1]);
  });
});

describe("transformations", () => {
  it("lists items, then trinkets, then what only Repentance+ counts", () => {
    const guppy = transformationMembers(transformation("guppy"), gameData);
    expect(guppy).toHaveLength(8);
    expect(guppy.at(-1)).toMatchObject({ kind: "trinket", plusOnly: false });
    expect(guppy.at(-1)!.record.name).toBe("Kid's Drawing");
    const bob = transformationMembers(transformation("bob"), gameData);
    expect(bob.at(-1)).toMatchObject({ kind: "trinket", plusOnly: true });
    expect(bob.at(-1)!.record.name).toBe("Bob's Bladder");
  });

  it("counts what Repentance counts, or what Repentance+ counts for Necromancer", () => {
    expect(transformationCount(transformation("guppy"))).toEqual({ n: 8, plusOnly: false });
    expect(transformationCount(transformation("necromancer"))).toEqual({ n: 3, plusOnly: true });
  });

  it("never asks for more of a list than it holds", () => {
    expect(transformationNeeds(transformation("guppy"), "transformationNeeds")).toBe("Any 3 of 8");
    expect(transformationNeeds(transformation("guppy"), "transformationChoose")).toBe("any 3 of these 8 items and trinkets");
    // Stompy needs 3 and lists 2 items: One Makes You Larger pills make up the rest.
    expect(transformationNeeds(transformation("stompy"), "transformationNeeds")).toBe("3 in all, from 2 and more");
    expect(transformationNeeds(transformation("stompy"), "transformationChoose")).toBe(
      "3 in all: these 2 count, and so do the pickups noted below",
    );
    const short = gameData.transformations.filter((t) => transformationCount(t).n < t.needs).map((t) => t.id);
    expect(short).toEqual(["stompy"]);
  });

  it("links the wiki page its list was read from", () => {
    expect(wikiPageUrl("Yes Mother?")).toBe("https://bindingofisaacrebirth.wiki.gg/wiki/Yes_Mother%3F");
    expect(wikiPageUrl("Spider Baby")).toBe("https://bindingofisaacrebirth.wiki.gg/wiki/Spider_Baby");
  });
});
