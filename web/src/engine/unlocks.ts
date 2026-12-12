import type { GameData } from "./data";
import type { Achievement } from "./types";

/**
 * The unlock checklist's rules (dev plans/contracts/unlock-checklist.md). `unlockGroups` mirrors
 * `GameData.unlock_groups` in api/app/gamedata.py and is checked through data/tests/parity.json.
 */

export const UNLOCK_GROUP_IDS = ["characters", "items", "trinkets", "other"] as const;
export type UnlockGroupId = (typeof UNLOCK_GROUP_IDS)[number];

export interface UnlockGroup {
  id: UnlockGroupId;
  achievements: Achievement[];
}

/** Where an achievement's row sits: the first of characters, items and trinkets it unlocks, else everything else. */
export function unlockGroupOf(a: Achievement): UnlockGroupId {
  if (a.characters?.length) return "characters";
  if (a.items?.length) return "items";
  if (a.trinkets?.length) return "trinkets";
  return "other";
}

/** Every achievement in its group, groups in a fixed order, each by achievement number. */
export function unlockGroups(achievements: Achievement[]): UnlockGroup[] {
  const groups = UNLOCK_GROUP_IDS.map((id) => ({ id, achievements: [] as Achievement[] }));
  const byId = new Map(groups.map((g) => [g.id, g]));
  for (const a of [...achievements].sort((x, y) => x.id - y.id)) byId.get(unlockGroupOf(a))!.achievements.push(a);
  return groups;
}

/** Locked only when something unlocks it, the visitor has started a checklist, and hasn't ticked it. */
export function isLocked(unlock: number | undefined, have: ReadonlySet<number>, started: boolean): boolean {
  return unlock !== undefined && started && !have.has(unlock);
}

export interface WorthUnlocking {
  kind: "item" | "trinket";
  id: number;
  slug: string;
  name: string;
  synergies: number;
  achievement: Achievement;
}

/**
 * "Worth unlocking next": the items and trinkets still locked that take part in the most synergies on the site,
 * most first, then by name. A pickup in none is left out: unlocking it adds nothing the builder knows about.
 */
export function worthUnlocking(have: ReadonlySet<number>, data: GameData, limit = 10): WorthUnlocking[] {
  const counts = { item: new Map<number, number>(), trinket: new Map<number, number>() };
  for (const s of data.synergies) {
    for (const id of new Set(s.itemIds)) counts.item.set(id, (counts.item.get(id) ?? 0) + 1);
    for (const id of new Set(s.trinketIds)) counts.trinket.set(id, (counts.trinket.get(id) ?? 0) + 1);
  }
  const found: WorthUnlocking[] = [];
  for (const [kind, records] of [
    ["item", data.items],
    ["trinket", data.trinkets],
  ] as const) {
    for (const r of records) {
      const achievement = r.unlock === undefined ? undefined : data.achievementById.get(r.unlock);
      const synergies = counts[kind].get(r.id) ?? 0;
      if (!achievement || have.has(achievement.id) || synergies === 0) continue;
      found.push({ kind, id: r.id, slug: r.slug, name: r.name, synergies, achievement });
    }
  }
  return found
    .sort((a, b) => b.synergies - a.synergies || a.name.localeCompare(b.name, "en"))
    .slice(0, limit);
}
