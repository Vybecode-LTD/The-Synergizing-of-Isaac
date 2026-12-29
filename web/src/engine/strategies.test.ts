import { afterEach, describe, expect, it, vi } from "vitest";
import strategiesJson from "@data/strategies.json";
import { createGameData, gameData } from "./data";
import {
  type CharacterStrategy,
  characterStrategy,
  loadStrategies,
  type NamedPickups,
  PAGE_STRATEGIES_ELEMENT_ID,
  pathRewards,
  readPageStrategies,
  type Strategies,
  strategyPickups,
} from "./strategies";

// dev plans/contracts/strategies.md
const strategies = strategiesJson as unknown as Strategies;
const path = (slug: string) => gameData.paths.find((p) => p.slug === slug)!;
const character = (slug: string) => gameData.characterBySlug.get(slug)!;
const rewards = (who: string, where: string) =>
  pathRewards(character(who), path(where), gameData).map(({ label, achievement }) => [label, achievement.name]);

afterEach(() => vi.restoreAllMocks());

describe("what a path unlocks", () => {
  it("names the boss only where the path has more than one", () => {
    expect(rewards("azazel", "mother")).toEqual([["", "Devil's Crown"]]);
    expect(rewards("azazel", "cathedral-and-chest")).toEqual([
      ["Isaac", "Satanic Bible"],
      ["???", "Abaddon"],
    ]);
  });

  it("gives a tainted character one unlock for a group of bosses, and none for Mom's Heart", () => {
    const group = [["Isaac, ???, Satan and The Lamb", "Kid's Drawing"]];
    expect(rewards("tainted-lost", "cathedral-and-chest")).toEqual(group);
    expect(rewards("tainted-lost", "sheol-and-dark-room")).toEqual(group);
    expect(rewards("tainted-lost", "moms-heart")).toEqual([]);
  });
});

describe("the pickups a strategy names", () => {
  it("finds each in its own list, in the order items, trinkets, cards, pills", () => {
    const found = strategyPickups(
      { pills: ["I'm Drowsy..."], cards: ["Chaos Card"], trinkets: ["Strange Key"], items: ["Brimstone", "Tammy's Head"] },
      gameData,
    );
    expect(found.map(({ list, record }) => `${list}/${record.slug}`)).toEqual([
      "items/brimstone",
      "items/tammys-head",
      "trinkets/strange-key",
      "cards/chaos-card",
      expect.stringMatching(/^pills\/im-drowsy/),
    ]);
  });

  it("leaves out a name the roster does not have, and finds nothing where none is named", () => {
    expect(strategyPickups({ items: ["Brimstome"] }, gameData)).toEqual([]);
    expect(strategyPickups({}, gameData)).toEqual([]);
  });

  it("knows every name in the file", () => {
    const named: NamedPickups[] = [
      ...gameData.paths,
      ...Object.values(strategies.paths),
      ...Object.values(strategies.characters).flatMap((c) => (c as CharacterStrategy).approaches),
    ];
    for (const record of named) {
      const names = [record.items, record.trinkets, record.cards, record.pills].flatMap((list) => list ?? []);
      expect(strategyPickups(record, gameData).map((pickup) => pickup.record.name)).toEqual(names);
    }
    expect(named.length).toBeGreaterThan(100);
  });
});

describe("the roster's paths", () => {
  it("has a note for every path from every character, and no path where the data has none", () => {
    expect(gameData.paths).toHaveLength(10);
    expect(Object.keys(strategies.characters)).toEqual(gameData.characters.map((c) => c.slug));
    for (const entry of Object.values(strategies.characters)) {
      expect(Object.keys(entry.paths)).toEqual(gameData.paths.map((p) => p.slug));
    }
    expect(createGameData([], [], [], []).paths).toEqual([]);
  });
});

describe("the part the server sends with a page", () => {
  const block = (content: string, sentFor = "/strategies/azazel") => {
    const doc = document.implementation.createHTMLDocument();
    const el = doc.createElement("script");
    el.id = PAGE_STRATEGIES_ELEMENT_ID;
    el.setAttribute("data-path", sentFor);
    el.textContent = content;
    doc.head.append(el);
    return doc;
  };

  it("is read on the page it was sent for, and on no other", () => {
    const doc = block(JSON.stringify({ paths: {}, characters: { azazel: strategies.characters.azazel } }));
    expect(readPageStrategies(doc, "/strategies/azazel")?.characters.azazel).toEqual(strategies.characters.azazel);
    expect(readPageStrategies(doc, "/strategies/azazel/")).not.toBeNull();
    expect(readPageStrategies(doc, "/strategies/mother")).toBeNull();
  });

  it("is nothing when it is missing, broken or another shape", () => {
    expect(readPageStrategies(document.implementation.createHTMLDocument(), "/strategies/azazel")).toBeNull();
    for (const content of ["{", "[]", "null", '{"paths": {}}', '{"paths": [], "characters": {}}']) {
      expect(readPageStrategies(block(content), "/strategies/azazel"), content).toBeNull();
    }
  });
});

describe("a character's whole strategy", () => {
  it("is not the notes a path's page was sent of them", () => {
    const notes: Strategies = { paths: {}, characters: { azazel: { paths: { mother: "Fly over the tracks." } } } };
    expect(characterStrategy(notes, "azazel")).toBeUndefined();
    expect(characterStrategy(null, "azazel")).toBeUndefined();
    expect(characterStrategy(strategies, "azazel")).toBe(strategies.characters.azazel);
  });
});

describe("loading them", () => {
  it("fetches the file once however many pages ask", async () => {
    const first = loadStrategies();
    expect(loadStrategies()).toBe(first);
    expect((await first).characters.azazel).toEqual(strategies.characters.azazel);
  });

  it("can be tried again after a fetch that failed", async () => {
    vi.resetModules();
    vi.doMock("@data/strategies.json", () => {
      throw new Error("offline");
    });
    const fresh = await import("./strategies");
    await expect(fresh.loadStrategies()).rejects.toThrow();
    // Positive control for the retry: the same module, once the file can be had.
    vi.doUnmock("@data/strategies.json");
    await expect(fresh.loadStrategies()).resolves.toHaveProperty("paths.mother.short", strategies.paths.mother!.short);
  });
});
