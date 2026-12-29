import type { GameData } from "./data";
import { readPageBlock } from "./page-block";
import type { Achievement, Card, Character, Item, Pill, RunPath, Trinket } from "./types";

/**
 * How to beat each path, with every character (dev plans/contracts/strategies.md): data/strategies.json, written
 * by hand from what the wiki says. Loaded on demand, in a chunk of its own, as details.json is. The paths
 * themselves are data/paths.json, which every page has: their names are in titles.
 */

/** Pickups by name, as the file writes them for people. A list that would be empty is left out. */
export interface NamedPickups {
  items?: string[];
  trinkets?: string[];
  cards?: string[];
  pills?: string[];
}

export interface StrategySource {
  page: string;
  revision: number;
}

export interface PathStrategy extends NamedPickups {
  short: string;
  /** How to get there, how the fight goes, and what else is worth knowing. */
  reach: string[];
  fight: string[];
  tips: string[];
  /** Items to leave alone on this path, by name. */
  avoid?: string[];
  sources: StrategySource[];
}

export interface Approach extends NamedPickups {
  name: string;
  text: string;
}

/** What a path's page needs of a character. */
export interface CharacterNotes {
  /** What to do on each path, by the path's slug. */
  paths: Record<string, string>;
  /** The paths they do well on, and the ones they find hard. */
  suits?: string[];
  hard?: string[];
}

export interface CharacterStrategy extends CharacterNotes {
  short: string;
  strengths: string[];
  dangers: string[];
  approaches: Approach[];
  sources: StrategySource[];
}

/**
 * The file, or the part of it a page was sent with: a character's page has that character alone; a path's page
 * has the path, and each character's notes for it (`CharacterNotes`, nothing else of theirs).
 */
export interface Strategies {
  paths: Record<string, PathStrategy>;
  characters: Record<string, CharacterStrategy | CharacterNotes>;
}

/** A character's whole strategy, or undefined until it is here: their notes from a path's page are not it. */
export function characterStrategy(strategies: Strategies | null, slug: string): CharacterStrategy | undefined {
  const entry = strategies?.characters[slug];
  return entry && "approaches" in entry ? entry : undefined;
}

/**
 * One unlock, and what it is for: "Isaac", or for a tainted character "Isaac, ???, Satan and The Lamb". No
 * label where it would only repeat the path's name: Mother's unlock on Mother.
 */
export interface PathReward {
  label: string;
  achievement: Achievement;
}

/** What a character unlocks on a path. Mirrors `GameData.path_rewards`; checked through data/tests/parity.json. */
export function pathRewards(
  character: Pick<Character, "marks" | "tainted">,
  path: RunPath,
  data: Pick<GameData, "achievementById">,
): PathReward[] {
  const labels = character.tainted && path.taintedMark ? [path.taintedMark] : path.marks;
  return (character.marks[path.slug] ?? []).map((id, index) => ({
    label: labels[index] === path.name ? "" : labels[index]!,
    achievement: data.achievementById.get(id)!,
  }));
}

export type StrategyPickup =
  | { list: "items"; record: Item }
  | { list: "trinkets"; record: Trinket }
  | { list: "cards"; record: Card }
  | { list: "pills"; record: Pill };

/**
 * Every pickup a strategy names: its items, trinkets, cards, then pills. `validate` in scripts/gamedata.py
 * stops a name the roster does not have. Mirrors `GameData.strategy_pickups`.
 */
export function strategyPickups(
  named: NamedPickups,
  data: Pick<GameData, "items" | "trinkets" | "cards" | "pills">,
): StrategyPickup[] {
  const lists = ["items", "trinkets", "cards", "pills"] as const;
  return lists.flatMap((list) =>
    (named[list] ?? []).flatMap((name) => {
      const record = data[list].find((r) => r.name === name);
      return record ? [{ list, record } as StrategyPickup] : [];
    }),
  );
}

/** The element the server puts a page's own strategy in (api/app/server_copy.py, STRATEGIES_ELEMENT_ID). */
export const PAGE_STRATEGIES_ELEMENT_ID = "page-strategies";

/** What the server sent with this page, or null: on the dev server, in tests, and on any other page. */
export function readPageStrategies(doc?: Document, path?: string): Strategies | null {
  return readPageBlock<Strategies>(PAGE_STRATEGIES_ELEMENT_ID, ["paths", "characters"], doc, path);
}

let pending: Promise<Strategies> | undefined;

/** The strategies, fetched once however many pages ask. A failed fetch can be tried again. */
export function loadStrategies(): Promise<Strategies> {
  pending ??= import("@data/strategies.json")
    .then((module) => module.default as unknown as Strategies)
    .catch((error: unknown) => {
      pending = undefined;
      throw error;
    });
  return pending;
}
