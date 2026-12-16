import pagesJson from "@data/content/pages.json";
import transformationsJson from "@data/transformations.json";
import type { GameData } from "./data";
import type { Item, Transformation, Trinket } from "./types";

/**
 * Item pools and transformations as pages (dev plans/contracts/pool-and-transformation-pages.md).
 * Mirrors `pool_slug`, `GameData.pool_list` and `GameData.transformation_members` in api/app/gamedata.py.
 */

export interface Pool {
  /** The game's pool id, as items.json writes it ("devil"). */
  id: string;
  slug: string;
  name: string;
  /** Item ids in the pool in Repentance, highest quality first, then by name. */
  items: number[];
  /** Items Repentance+ adds to the pool, and takes out of it (from each item's `plus`). */
  plusAdded: number[];
  plusRemoved: number[];
}

/** "Mom's Chest" -> "moms-chest": the address of a pool's page. */
export function poolSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/['\u2019]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const POOL_NAMES: Record<string, string> = pagesJson.poolNames;

function ordered(items: Item[]): number[] {
  // Code-point order on names, as Python's sorted() does, so both sides list a pool the same way.
  return [...items]
    .sort((a, b) => b.quality - a.quality || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    .map((i) => i.id);
}

/** Every item pool, in the order pages.json names them. */
export function poolList(data: Pick<GameData, "items">): Pool[] {
  return Object.entries(POOL_NAMES).map(([id, name]) => ({
    id,
    slug: poolSlug(name),
    name,
    items: ordered(data.items.filter((i) => i.pools?.includes(id))),
    plusAdded: ordered(data.items.filter((i) => i.plus?.poolsAdded?.includes(id))),
    plusRemoved: ordered(data.items.filter((i) => i.plus?.poolsRemoved?.includes(id))),
  }));
}

/** How many neighbours a pickup's page links to on each side of it. Mirrors NEIGHBOURS in gamedata.py. */
const NEIGHBOURS = 3;

/** The NEIGHBOURS on each side of `own` in a list, moved along at its ends so the count holds. */
export function beside(ids: readonly number[], own: number): number[] {
  const at = ids.indexOf(own);
  const size = 2 * NEIGHBOURS + 1;
  const start = Math.max(0, Math.min(at - NEIGHBOURS, ids.length - size));
  return ids.slice(start, start + size).filter((id) => id !== own);
}

/** A main pool's name and the items it is the main pool of; no name for the ones without one. */
export interface PoolGroup {
  pool: string | null;
  ids: number[];
}

/**
 * Every item once, under its main pool: the first that holds it, in the order the pages name them. Last, by
 * number, the ones no pool holds, with any whose main pool has too few of its own to fill a page's list.
 * Mirrors `GameData._main_pools` in api/app/gamedata.py.
 */
export function mainPools(data: Pick<GameData, "items">): PoolGroup[] {
  const placed = new Set<number>();
  const groups: PoolGroup[] = [];
  for (const pool of poolList(data)) {
    const own = pool.items.filter((id) => !placed.has(id));
    if (own.length > 2 * NEIGHBOURS) {
      groups.push({ pool: pool.name, ids: own });
      for (const id of own) placed.add(id);
    }
  }
  return [...groups, { pool: null, ids: data.items.map((i) => i.id).filter((id) => !placed.has(id)) }];
}

/**
 * What a pickup's page offers next, so that no page is a dead end and each is linked from several others: an
 * item's neighbours among the items with the same main pool, best quality first; a trinket's by number.
 * Mirrors `GameData.related` in api/app/gamedata.py; checked through data/tests/parity.json.
 */
export function related(
  kind: "item" | "trinket",
  id: number,
  groups: readonly PoolGroup[],
  trinkets: readonly Trinket[],
): PoolGroup {
  if (kind === "trinket") return { pool: null, ids: beside(trinkets.map((t) => t.id), id) };
  const group = groups.find((g) => g.ids.includes(id))!;
  return { pool: group.pool, ids: beside(group.ids, id) };
}

export interface Member {
  kind: "item" | "trinket";
  record: Item | Trinket;
  plusOnly: boolean;
}

/** Every pickup that counts: items, then trinkets, Repentance's before Repentance+'s, each in the file's order. */
export function transformationMembers(t: Transformation, data: Pick<GameData, "itemById" | "trinketById">): Member[] {
  const items = (ids: number[], plusOnly: boolean): Member[] =>
    ids.map((id) => ({ kind: "item", record: data.itemById.get(id)!, plusOnly }));
  const trinkets = (ids: number[], plusOnly: boolean): Member[] =>
    ids.map((id) => ({ kind: "trinket", record: data.trinketById.get(id)!, plusOnly }));
  return [...items(t.items, false), ...trinkets(t.trinkets, false), ...items(t.plusItems, true), ...trinkets(t.plusTrinkets, true)];
}

/** Necromancer counts only in Repentance+: its page counts what Repentance+ counts. */
export function transformationCount(t: Transformation): { n: number; plusOnly: boolean } {
  const counted = t.items.length + t.trinkets.length;
  return counted > 0 ? { n: counted, plusOnly: false } : { n: t.plusItems.length + t.plusTrinkets.length, plusOnly: true };
}

/**
 * "Any 3 of 8", or, when the list is shorter than what it needs (Stompy: 2 items, and pills make up the
 * rest), "3 in all, from 2 and more". Mirrors `transformation_needs` in api/app/pages.py.
 */
export function transformationNeeds(t: Transformation, key: "transformationNeeds" | "transformationChoose"): string {
  const { n } = transformationCount(t);
  const template = n < t.needs ? pagesJson.copy[`${key}More`] : pagesJson.copy[key];
  return template.replace("{needs}", String(t.needs)).replace("{n}", String(n));
}

/** The wiki page a transformation's list was read from. */
export function wikiPageUrl(page: string): string {
  return `${transformationsJson.source}wiki/${encodeURIComponent(page.replace(/ /g, "_"))}`;
}
