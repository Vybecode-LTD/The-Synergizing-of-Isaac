import parityJson from "@data/tests/parity.json";
import { describe, expect, it } from "vitest";
import {
  cardGroups,
  mainPools,
  pocketLists,
  pocketRelated,
  poolList,
  related,
  transformationMembers,
} from "./engine/browse";
import { gameData } from "./engine/data";
import {
  birthrightLines,
  birthrightRows,
  type DetailKind,
  detailFor,
  detailRows,
  detailTexts,
  loadDetails,
} from "./engine/details";
import { GUIDE_SECTIONS, loadGuides } from "./engine/guides";
import { modFile } from "./engine/mods";
import { factLines, transformationNames, unlockLine } from "./engine/summary";
import { loadStrategies, pathRewards, strategyPickups } from "./engine/strategies";
import { awaitingCharacter, findSynergies, suggestAdditions } from "./engine/synergy";
import type { Build } from "./engine/types";
import { unlockGroups } from "./engine/unlocks";
import { clamp, describePage, fitTitle, joinNames, longDate, pageContent } from "./seo";

/**
 * data/tests/parity.json is written by the API (`python -m app.parity`). These tests compute the same
 * things in the browser's code. A difference means the server and the app would tell a crawler and a
 * person two different things.
 */
describe("the browser agrees with the server", () => {
  it("has cases to check", () => {
    expect(parityJson.pages.length).toBeGreaterThanOrEqual(12);
    expect(parityJson.builds.length).toBeGreaterThanOrEqual(8);
    expect(parityJson.countsToward.length).toBeGreaterThanOrEqual(9);
    expect(parityJson.pools).toHaveLength(24);
    expect(parityJson.transformationMembers).toHaveLength(15);
    expect(parityJson.unlockGroups).toHaveLength(4);
    expect(parityJson.characterUnlocks.some((c) => c.line === null)).toBe(true);
    // Every achievement says how to earn it now (contracts/game-descriptions.md): none is a bare number.
    expect(parityJson.characterUnlocks.some((c) => c.line?.[1]?.startsWith("Achievement"))).toBe(false);
    expect(parityJson.details.some((d) => d.lines.length === 0)).toBe(true);
    expect(parityJson.details.filter((d) => d.lines.length > 1).length).toBeGreaterThanOrEqual(8);
    expect(parityJson.birthright.every((b) => b.lines.length > 0)).toBe(true);
  });

  // dev plans/contracts/strategies.md
  it.each(parityJson.strategyRewards.map((r) => [r.slug, r] as const))("gives %s the same unlock on every path", (slug, expected) => {
    const character = gameData.characterBySlug.get(slug)!;
    const found = gameData.paths.map((path) => [
      path.slug,
      pathRewards(character, path, gameData).map(({ label, achievement }) => [label, achievement.id]),
    ]);
    expect(Object.fromEntries(found)).toEqual(expected.paths);
    expect(found).toHaveLength(10);
  });

  it("links the same pickups as what helps on each path", async () => {
    const { paths } = await loadStrategies();
    const found = Object.entries(paths).map(([slug, strategy]) => [
      slug,
      strategyPickups(strategy, gameData).map(({ list, record }) => `/${list}/${record.slug}`),
    ]);
    expect(Object.fromEntries(found)).toEqual(parityJson.strategyPickups);
    expect(found).toHaveLength(10);
  });

  // dev plans/contracts/guides.md
  it("links the same pickups as what helps in each guide", async () => {
    const guides = await loadGuides();
    const found = GUIDE_SECTIONS.flatMap((section) =>
      Object.entries(guides[section]).map(([slug, guide]) => [
        `/${section}/${slug}`,
        strategyPickups(guide, gameData).map(({ list, record }) => `/${list}/${record.slug}`),
      ]),
    );
    expect(Object.fromEntries(found)).toEqual(parityJson.guidePickups);
    expect(found.length).toBeGreaterThan(150);
  });

  // dev plans/contracts/mods.md
  it("says the same size of every download", () => {
    const ready = gameData.mods.filter((mod) => mod.size !== undefined);
    expect(Object.fromEntries(ready.map((mod) => [mod.slug, modFile(mod.size!)]))).toEqual(parityJson.modFiles);
    expect(ready.length).toBeGreaterThan(0);
  });

  // dev plans/contracts/unlock-checklist.md
  it("puts every achievement in the same group of the unlocks checklist", () => {
    expect(unlockGroups(gameData.achievements).map((g) => ({ id: g.id, achievements: g.achievements.map((a) => a.id) }))).toEqual(
      parityJson.unlockGroups,
    );
  });

  it.each(parityJson.characterUnlocks.map((c) => [c.slug, c] as const))("writes %s's Unlock line the same way", (slug, expected) => {
    const unlock = gameData.characterBySlug.get(slug)?.unlock;
    const line = unlock === undefined ? null : unlockLine(unlock, gameData.achievementById, pageContent.facts);
    expect(line && [line.label, line.value]).toEqual(expected.line);
  });

  // dev plans/contracts/game-descriptions.md
  it.each(parityJson.details.map((d) => [`${d.kind} ${d.id}`, d] as const))(
    "writes what the game says about %s the same way",
    async (_name, expected) => {
      const details = await loadDetails();
      const detail = detailFor(details, expected.kind as DetailKind, expected.id);
      expect(detailTexts(detail, pageContent.details)).toEqual(expected.lines);
    },
  );

  it.each(parityJson.birthright.map((b) => [b.slug, b] as const))("writes Birthright for %s the same way", async (slug, expected) => {
    expect(birthrightLines(await loadDetails(), slug)).toEqual(expected.lines);
  });

  // dev plans/contracts/game-lines-and-lookups.md: the three list pages have the same rows in the same order.
  it.each(["abyss", "wisp"] as const)("lists the same items on the %s page, in the same order", async (part) => {
    const ids = detailRows(await loadDetails(), gameData, part).map((row) => row.id);
    expect(ids.length).toBeGreaterThan(100);
    expect(ids).toEqual(parityJson.detailRows[part]);
  });

  it("lists the same characters on the Birthright page, in the same order", async () => {
    const slugs = birthrightRows(await loadDetails(), gameData).map((row) => row.slug);
    expect(slugs).toHaveLength(gameData.characters.length);
    expect(slugs).toEqual(parityJson.birthrightRows);
  });

  it("gives every pool the same address and the same lists", () => {
    expect(poolList(gameData)).toEqual(parityJson.pools);
  });

  it("offers the same pickups next on an item's and a trinket's page", () => {
    const groups = mainPools(gameData);
    expect(parityJson.related.some((r) => r.pool === null && r.kind === "item")).toBe(true);
    expect(new Set(parityJson.related.map((r) => r.pool)).size).toBeGreaterThanOrEqual(3);
    for (const { kind, id, pool, ids } of parityJson.related) {
      expect(related(kind as "item" | "trinket", id, groups, gameData.trinkets)).toEqual({ pool, ids });
    }
  });

  // dev plans/contracts/cards-runes-pills-pages.md
  it("puts every card in the same section, and offers the same cards and pills next", () => {
    expect(cardGroups(gameData).map((g) => ({ type: g.type, cards: g.cards.map((c) => c.id) }))).toEqual(
      parityJson.cardGroups,
    );
    expect(parityJson.pocketRelated.some((r) => r.ids.length < 6)).toBe(true);
    for (const { kind, id, ids } of parityJson.pocketRelated) {
      const record = (kind === "card" ? gameData.cards : gameData.pills).find((r) => r.id === id)!;
      expect(pocketRelated(kind as "card" | "pill", record, gameData).map((r) => r.id)).toEqual(ids);
    }
  });

  it("links the same list from the pickups the cards and pills name", () => {
    expect(new Set(parityJson.pocketLists.map((p) => p.lists.join()))).toEqual(new Set(["cards", "pills", ""]));
    for (const { kind, id, lists } of parityJson.pocketLists) {
      expect(pocketLists(kind as "item" | "trinket", id, gameData)).toEqual(lists);
    }
  });

  it("has pages with and without synergies, and one of each kind without", () => {
    const without = parityJson.pages.filter((p) => p.answer && !/ has \d/.test(p.answer)).map((p) => p.kind);
    expect(new Set(without)).toEqual(new Set(["item", "trinket", "character"]));
    expect(parityJson.pages.some((p) => p.kind === "item" && p.title.includes("Synergies"))).toBe(true);
  });

  it("counts the same pickups toward each transformation", () => {
    const members = gameData.transformations.map((t) => ({
      id: t.id,
      members: transformationMembers(t, gameData).map(({ kind, record, plusOnly }) => [kind, record.id, plusOnly]),
    }));
    expect(members).toEqual(parityJson.transformationMembers);
  });

  it.each(parityJson.countsToward.map((c) => [`${c.kind} ${c.id}`, c] as const))(
    "writes what %s counts toward the same way",
    (_, expected) => {
      const record =
        expected.kind === "item" ? gameData.itemById.get(expected.id) : gameData.trinketById.get(expected.id);
      expect(transformationNames(record!, gameData.transformations, pageContent.copy.repentancePlusOnly)).toBe(
        expected.names,
      );
    },
  );

  it("has fact cases, with every kind of line among them", () => {
    const labels = new Set(parityJson.facts.flatMap((f) => f.lines.map(([label]) => label)));
    expect([...labels].sort()).toEqual(
      [
        pageContent.facts.charge,
        pageContent.facts.devilPrice,
        pageContent.facts.gives,
        pageContent.facts.unlock,
        pageContent.facts.plus,
      ].sort(),
    );
    expect(parityJson.facts.some((f) => f.lines.length === 0)).toBe(true);
    // Every part of the "In Repentance+" line is among the cases (contracts/repentance-plus-facts.md).
    const plusParts = parityJson.facts.map((f) => gameData.itemById.get(f.id)?.plus ?? {});
    for (const part of ["quality", "charge", "devilPrice", "poolsAdded", "poolsRemoved"]) {
      expect(plusParts.some((plus) => part in plus)).toBe(true);
    }
  });

  it.each(parityJson.facts.map((f) => [`${f.kind} ${f.id}`, f] as const))(
    "writes the game's facts about %s the same way",
    (_, expected) => {
      const record =
        expected.kind === "item" ? gameData.itemById.get(expected.id) : gameData.trinketById.get(expected.id);
      expect(factLines(record!, pageContent.facts, gameData.achievementById).map(({ label, value }) => [label, value])).toEqual(expected.lines);
    },
  );

  it.each(parityJson.pages.map((p) => [p.path, p] as const))("describes %s the same way", (path, expected) => {
    const page = describePage(path, gameData, parityJson.domain);
    expect({
      path,
      kind: page.kind,
      title: page.title,
      description: page.description,
      h1: page.h1,
      lede: page.lede,
      answer: page.answer,
    }).toEqual(expected);
  });

  it.each(parityJson.builds.map((b) => [JSON.stringify(b.build), b] as const))(
    "finds the same synergies for %s",
    (_, expected) => {
      const build = expected.build as Build;
      expect(findSynergies(build, gameData).map((s) => s.id)).toEqual(expected.matched);
      expect(awaitingCharacter(build, gameData).map((s) => s.id)).toEqual(expected.awaitingCharacter);
      expect(
        suggestAdditions(build, gameData).map((s) => ({
          kind: s.kind,
          id: s.id,
          best: s.best,
          completes: s.completes.map((c) => c.id),
        })),
      ).toEqual(expected.suggestions);
    },
  );
});

describe("page text rules", () => {
  it("keeps every title within 60 characters and every description within 160", () => {
    const paths = [
      "/",
      "/items",
      "/trinkets",
      "/characters",
      "/synergies",
      "/pools",
      "/transformations",
      "/cards",
      "/pills",
      "/unlocks",
      "/about",
      ...poolList(gameData).map((p) => `/pools/${p.slug}`),
      ...gameData.transformations.map((t) => `/transformations/${t.id}`),
      ...gameData.items.map((i) => `/items/${i.slug}`),
      ...gameData.trinkets.map((t) => `/trinkets/${t.slug}`),
      ...gameData.characters.map((c) => `/characters/${c.slug}`),
      ...gameData.cards.map((c) => `/cards/${c.slug}`),
      ...gameData.pills.map((p) => `/pills/${p.slug}`),
    ];
    const tooLong = paths.map((p) => describePage(p)).filter((p) => p.title.length > 60 || p.description.length > 160);
    expect(tooLong.map((p) => p.path)).toEqual([]);
    expect(new Set(paths.map((p) => describePage(p).title)).size).toBe(paths.length);
  });

  it("picks the first title that fits, or the last one", () => {
    expect(fitTitle(["{name} is long enough to overflow the sixty character limit for sure", "{name} short"], { name: "X" })).toBe(
      "X short",
    );
    expect(fitTitle(["{name} fits"], { name: "X" })).toBe("X fits");
  });

  it("cuts a long description at a word and marks the cut", () => {
    const long = `${"word ".repeat(40)}end`;
    const cut = clamp(long);
    expect(cut.length).toBeLessThanOrEqual(160);
    expect(cut.endsWith("…")).toBe(true);
    expect(cut).not.toMatch(/ …$/);
    expect(clamp("short")).toBe("short");
  });

  it("joins names and writes dates the way the server does", () => {
    expect(joinNames([])).toBe("");
    expect(joinNames(["A"])).toBe("A");
    expect(joinNames(["A", "B"])).toBe("A and B");
    expect(joinNames(["A", "B", "C"])).toBe("A, B and C");
    expect(longDate("2026-11-24")).toBe("24 November 2026");
  });

  it("sends an unknown address to the not-found page", () => {
    expect(describePage("/items/not-a-real-item").kind).toBe("notFound");
    expect(describePage("/items/brimstone/extra").kind).toBe("notFound");
    expect(describePage("/items/").kind).toBe("items");
  });
});
