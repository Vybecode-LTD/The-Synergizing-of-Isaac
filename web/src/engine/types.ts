export const RATINGS = ["S", "A", "B", "C", "D"] as const;
export type Rating = (typeof RATINGS)[number];

export type StatKey =
  | "damage"
  | "damageMult"
  | "tears"
  | "tearsMult"
  | "range"
  | "speed"
  | "shotSpeed"
  | "luck"
  | "redHearts"
  | "soulHearts"
  | "blackHearts"
  | "boneHearts";

export type Stats = Partial<Record<StatKey, number>>;

export interface Item {
  id: number;
  slug: string;
  name: string;
  dlc: string;
  /** One-line effect from the item tracker. Empty for pure stat items. */
  effect: string;
  quality: 0 | 1 | 2 | 3 | 4;
  type: "active" | "passive";
  stats?: Stats;
  /** Transformations it counts toward in Repentance (data/transformations.json, decision 0006). */
  transformations?: string[];
  /** Transformations it counts toward only in Repentance+. */
  transformationsPlus?: string[];
  pools?: string[];
  /**
   * From the game's items.xml (dev plans/contracts/item-facts.md): an active's charges, or how it charges.
   * "varies": D infinity, Blank Card, Placebo and Clear Rune, whose recharge changes with what they last used.
   */
  charge?: number | "timed" | "special" | "varies";
  /** Heart containers it costs as a devil deal; set for every item in the Devil Room pool, and only those. */
  devilPrice?: 1 | 2;
  pickups?: Partial<Record<PickupKindName, number>>;
  familiar?: true;
  /** The achievement that unlocks it (data/achievements.json). */
  unlock?: number;
  /** What Repentance+ changes about it, where anything does (dev plans/contracts/repentance-plus-facts.md). */
  plus?: PlusDifferences;
}

/** Only the fields that differ in Repentance+; the record itself stays Repentance (decision 0006). */
export interface PlusDifferences {
  quality?: 0 | 1 | 2 | 3 | 4;
  charge?: number | "timed" | "special" | "varies";
  devilPrice?: 1 | 2;
  poolsAdded?: string[];
  poolsRemoved?: string[];
}

export type PickupKindName = "bombs" | "keys" | "coins";

export interface Trinket {
  id: number;
  slug: string;
  name: string;
  dlc: string;
  effect: string;
  stats?: Stats;
  transformations?: string[];
  transformationsPlus?: string[];
  /** The achievement that unlocks it. */
  unlock?: number;
}

/** What data/cards.json and data/pills.json have in common (dev plans/contracts/cards-runes-pills-pages.md). */
export interface Pill {
  id: number;
  slug: string;
  name: string;
  /** What the game says as it is picked up. Every card has one, and one pill. */
  quote?: string;
  /** The achievement that unlocks it. */
  unlock?: number;
  /** The items, then the trinkets, its own lines name: Tarot Cloth, Blank Card, The Left Hand. */
  items?: number[];
  trinkets?: number[];
}

/** The game's own types, with the soul stones apart from the other runes. */
export type CardType = "tarot" | "tarot_reverse" | "suit" | "special" | "rune" | "soul" | "object";

/** A card, a rune or a soul stone: the game's file has them as one list. */
export interface Card extends Pill {
  type: CardType;
}

/** One entry of data/transformations.json: the wiki's Repentance list, with what counts only in Repentance+. */
export interface Transformation {
  id: string;
  name: string;
  needs: number;
  page: string;
  revision: number;
  items: number[];
  trinkets: number[];
  plusItems: number[];
  plusTrinkets: number[];
  note?: string;
}

export interface Character {
  slug: string;
  name: string;
  tainted: boolean;
  gameId: number;
  /** What the game itself calls the character when it differs ("???"). */
  gameName?: string;
  startingItems?: number[];
  pocketActive?: number;
  /** The achievement that unlocks it; Isaac needs none. */
  unlock?: number;
  /**
   * What beating each path as them unlocks, by the path's slug: achievements, in the order of the path's
   * marks. Paths that unlock nothing are left out.
   */
  marks: Record<string, number[]>;
}

export type GuideSection = "rooms" | "bosses" | "challenges";

/** A room, a boss or a challenge with a page of its own (data/guide-index.json, dev plans/contracts/guides.md). */
export interface GuideEntry {
  slug: string;
  name: string;
  /** Which part of the section's list it is in: a key of `guideWords.<section>.groups` in pages.json. */
  group: string;
  /** What it is, in a line. */
  note: string;
  /** A boss's picture: the emblem of how it fights (`emblems` in web/sprite-config.json). */
  emblem?: string;
  /** A boss's health where it is first met. Left out where it is not one number. */
  health?: number;
  /** A challenge's number, who it is played as (their slug), and the achievement for winning it. */
  number?: number;
  character?: string;
  unlock?: number;
}

export type GuideIndex = Record<GuideSection, GuideEntry[]>;

/** A mod made here (data/mod-index.json, dev plans/contracts/mods.md). */
export interface Mod {
  slug: string;
  name: string;
  /** What it does, in a line. */
  note: string;
  version: string;
  /** Bytes of its zip, at `/downloads/<slug>.zip`. Left out while it is in testing: there is no download. */
  size?: number;
  /** The day that download went up. */
  updated?: string;
  /** Its number on the Steam Workshop, once it is there. */
  workshop?: string;
}

/** One of the ten ways a run can end (data/paths.json, dev plans/contracts/strategies.md). */
export interface RunPath {
  slug: string;
  name: string;
  /** Where it goes: "Downpour to the Corpse". */
  place: string;
  /** What to beat there: "Dogma and The Beast". */
  beat: string;
  /** The pickups that stand for it, by name: its picture. */
  items: string[];
  trinkets: string[];
  /** What each unlock on it is for. */
  marks: string[];
  /** The same for a tainted character, who earns one unlock where the others earn several. */
  taintedMark?: string;
}

/**
 * One of the game's achievements (data/achievements.json, dev plans/contracts/unlock-checklist.md): how to
 * earn it where the game's files say and the wiki agrees, and the items, trinkets and characters it unlocks.
 */
export interface Achievement {
  id: number;
  name: string;
  how?: string;
  /** Only in Repentance+. */
  plus?: true;
  items?: number[];
  trinkets?: number[];
  characters?: string[];
}

/** A synergy as it is written in data/synergies.json: by name, for people. */
export interface SynergyRecord {
  id: string;
  items: string[];
  trinkets: string[];
  characters: string[];
  rating: Rating;
  description: string;
}

/** A synergy resolved against the roster: by id, for the engine. */
export interface Synergy {
  id: string;
  itemIds: number[];
  trinketIds: number[];
  characterSlugs: string[];
  rating: Rating;
  description: string;
  /** Added by this visitor and stored only in their browser. */
  custom?: boolean;
  /** A custom one this visitor has also sent to the site's owner for review. */
  submitted?: boolean;
  /** Sent in by a visitor and approved by the owner: live from the server's database (decision 0008). */
  community?: boolean;
}

export interface Build {
  character: string | null;
  items: number[];
  trinkets: number[];
}

export const EMPTY_BUILD: Build = { character: null, items: [], trinkets: [] };
