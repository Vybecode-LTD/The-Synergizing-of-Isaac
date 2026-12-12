import { describe, expect, it } from "vitest";
import { gameData } from "./data";
import type { Achievement } from "./types";
import { isLocked, unlockGroupOf, unlockGroups, worthUnlocking } from "./unlocks";

// dev plans/contracts/unlock-checklist.md
describe("unlockGroups", () => {
  it("puts a row in the first of characters, items, trinkets it unlocks, else everything else", () => {
    const a = (fields: Partial<Achievement>): Achievement => ({ id: 1, name: "x", ...fields });
    expect(unlockGroupOf(a({ characters: ["cain"], items: [1] }))).toBe("characters");
    expect(unlockGroupOf(a({ items: [1], trinkets: [2] }))).toBe("items");
    expect(unlockGroupOf(a({ trinkets: [2] }))).toBe("trinkets");
    expect(unlockGroupOf(a({}))).toBe("other");
    expect(unlockGroupOf(a({ items: [] }))).toBe("other");
  });

  it("keeps every achievement once, the groups in order and each by number", () => {
    const groups = unlockGroups(gameData.achievements);
    expect(groups.map((g) => g.id)).toEqual(["characters", "items", "trinkets", "other"]);
    const ids = groups.flatMap((g) => g.achievements.map((a) => a.id));
    expect(ids.length).toBe(641);
    expect(new Set(ids).size).toBe(641);
    for (const g of groups) {
      const own = g.achievements.map((a) => a.id);
      expect(own).toEqual([...own].sort((x, y) => x - y));
    }
    // Magdalene is a character; A Cube of Meat, two items; Swallowed Penny's achievement, a trinket.
    expect(groups[0]!.achievements[0]!.name).toBe("Magdalene");
    expect(groups[1]!.achievements.find((a) => a.id === 6)?.items).toEqual([73, 207]);
    expect(groups[2]!.achievements.some((a) => a.id === 101)).toBe(true);
  });
});

describe("isLocked", () => {
  it("is locked only when something unlocks it, the checklist is started and it isn't ticked", () => {
    expect(isLocked(29, new Set([1]), true)).toBe(true);
    expect(isLocked(29, new Set([29]), true)).toBe(false);
    expect(isLocked(undefined, new Set([1]), true)).toBe(false);
    // Nothing ticked yet: the visitor hasn't said what they have, so nothing is marked.
    expect(isLocked(29, new Set(), false)).toBe(false);
  });
});

describe("worthUnlocking", () => {
  it("ranks the locked pickups in the most synergies first, then by name, and skips what is ticked", () => {
    const all = worthUnlocking(new Set(), gameData, 1000);
    expect(all.length).toBeGreaterThan(10);
    for (let i = 1; i < all.length; i++) {
      const [a, b] = [all[i - 1]!, all[i]!];
      expect(a.synergies > b.synergies || (a.synergies === b.synergies && a.name.localeCompare(b.name, "en") <= 0)).toBe(
        true,
      );
    }
    expect(all.every((w) => w.synergies > 0)).toBe(true);
    const top = all[0]!;
    const after = worthUnlocking(new Set([top.achievement.id]), gameData, 1000);
    expect(after.some((w) => w.achievement.id === top.achievement.id)).toBe(false);
    expect(after.length).toBeLessThan(all.length);
  });

  it("counts a pickup's synergies as the site lists them, and gives ten by default", () => {
    const top = worthUnlocking(new Set(), gameData);
    expect(top.length).toBe(10);
    for (const w of top) {
      const list = w.kind === "item" ? (s: { itemIds: number[] }) => s.itemIds : (s: { trinketIds: number[] }) => s.trinketIds;
      expect(gameData.synergies.filter((s) => list(s as never).includes(w.id)).length).toBe(w.synergies);
      const record = w.kind === "item" ? gameData.itemById.get(w.id) : gameData.trinketById.get(w.id);
      expect(record?.unlock).toBe(w.achievement.id);
    }
  });
});
