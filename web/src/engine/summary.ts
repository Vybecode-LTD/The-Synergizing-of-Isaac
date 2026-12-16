import pagesJson from "@data/content/pages.json";
import type { Achievement, Item, StatKey, Stats, Transformation, Trinket } from "./types";

export const STAT_LABELS: Record<StatKey, string> = {
  damage: "Damage",
  damageMult: "Damage",
  tears: "Tears",
  tearsMult: "Tears",
  range: "Range",
  speed: "Speed",
  shotSpeed: "Shot speed",
  luck: "Luck",
  redHearts: "Red hearts",
  soulHearts: "Soul hearts",
  blackHearts: "Black hearts",
  boneHearts: "Bone hearts",
};

const MULTIPLIERS: ReadonlySet<StatKey> = new Set<StatKey>(["damageMult", "tearsMult"]);
const ORDER: StatKey[] = [
  "damage",
  "damageMult",
  "tears",
  "tearsMult",
  "range",
  "speed",
  "shotSpeed",
  "luck",
  "redHearts",
  "soulHearts",
  "blackHearts",
  "boneHearts",
];

function trim(n: number): string {
  return String(Math.round(n * 100) / 100);
}

/** "+1.5", "-0.4" or, for multipliers, "x2". */
export function formatStat(key: StatKey, value: number): string {
  if (MULTIPLIERS.has(key)) return `×${trim(value)}`;
  return `${value > 0 ? "+" : "−"}${trim(Math.abs(value))}`;
}

export interface StatLine {
  key: StatKey;
  label: string;
  value: number;
  text: string;
}

/** One entry per stat an item changes, in a fixed order. */
export function statLines(stats: Stats | undefined): StatLine[] {
  if (!stats) return [];
  return ORDER.filter((key) => stats[key] !== undefined && stats[key] !== 0).map((key) => {
    const value = stats[key]!;
    return { key, label: STAT_LABELS[key], value, text: formatStat(key, value) };
  });
}

/** "Tears +0.72", "Damage ×2": the same lines as words. Mirrors `stat_texts` in api/app/gamedata.py. */
export function statTexts(stats: Stats | undefined): string[] {
  return statLines(stats).map((line) => `${line.label} ${line.text}`);
}

/** The pools an item is found in, by the names the pages show, A to Z. Mirrors `GameData.pool_names`. */
export function poolNames(pools: readonly string[] | undefined): string[] {
  const key = (name: string) => name.toLowerCase();
  return (pools ?? [])
    .map((pool) => POOL_NAMES[pool] ?? pool)
    .sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
}

/**
 * The raw stat changes of a build: flat changes added up, multipliers multiplied.
 * These are the items' own numbers, before the game's damage and fire-rate
 * formulas and caps, so they are a tally of what you picked up, not a final stat.
 */
export function totalStats(entries: readonly (Item | Trinket)[]): StatLine[] {
  const totals: Stats = {};
  for (const entry of entries) {
    for (const [k, value] of Object.entries(entry.stats ?? {})) {
      const key = k as StatKey;
      totals[key] = MULTIPLIERS.has(key) ? (totals[key] ?? 1) * value : (totals[key] ?? 0) + value;
    }
  }
  // To the two places that are shown, so changes that cancel out (0.1 + 0.2 - 0.3) are exactly nothing.
  for (const key of Object.keys(totals) as StatKey[]) totals[key] = Math.round(totals[key]! * 100) / 100;
  for (const key of MULTIPLIERS) if (totals[key] === 1) delete totals[key];
  return statLines(totals);
}

export interface TransformationProgress {
  id: string;
  name: string;
  /** Pickups that count in Repentance. */
  count: number;
  /** Pickups that count only in Repentance+, on top of `count`. */
  plus: number;
  needs: number;
  done: boolean;
  doneInPlus: boolean;
  /** The transformation exists only in Repentance+ (Necromancer). */
  plusOnly: boolean;
  note?: string;
}

/**
 * Progress toward each transformation the build has started, counted as Repentance counts it, with what
 * Repentance+ adds (decision 0006). Items and trinkets both count where the game counts them. Closest first.
 */
export function transformationProgress(
  entries: readonly (Item | Trinket)[],
  transformations: readonly Transformation[],
): TransformationProgress[] {
  const counts = new Map<string, { count: number; plus: number }>();
  const tally = (id: string) => counts.get(id) ?? counts.set(id, { count: 0, plus: 0 }).get(id)!;
  for (const entry of entries) {
    for (const id of entry.transformations ?? []) tally(id).count += 1;
    for (const id of entry.transformationsPlus ?? []) tally(id).plus += 1;
  }
  return transformations
    .filter((t) => counts.has(t.id))
    .map((t) => {
      const { count, plus } = counts.get(t.id)!;
      const plusOnly = t.items.length === 0 && t.trinkets.length === 0;
      return {
        id: t.id,
        name: t.name,
        count,
        plus,
        needs: t.needs,
        done: !plusOnly && count >= t.needs,
        doneInPlus: count + plus >= t.needs,
        plusOnly,
        ...(t.note ? { note: t.note } : {}),
      };
    })
    .sort((a, b) => b.count - a.count || b.plus - a.plus || a.name.localeCompare(b.name));
}

/** "2 of 3; 3 of 3 in Repentance+", "3 of 3, transformed", "Repentance+ only: 1 of 3". */
export function progressText(t: TransformationProgress): string {
  const of = (n: number) => `${Math.min(n, t.needs)} of ${t.needs}`;
  if (t.plusOnly) return `Repentance+ only: ${of(t.plus)}${t.doneInPlus ? ", transformed" : ""}`;
  if (t.done) return `${of(t.count)}, transformed`;
  return t.plus > 0 ? `${of(t.count)}; ${of(t.count + t.plus)} in Repentance+` : of(t.count);
}

/**
 * What a pickup counts toward, as both sides write it: "Conjoined, Seraphim (Repentance+ only)".
 * Mirrors `GameData.transformation_names` in api/app/gamedata.py; checked through data/tests/parity.json.
 */
export function transformationNames(
  record: Pick<Item, "transformations" | "transformationsPlus">,
  transformations: readonly Transformation[],
  plusOnlyTemplate: string,
): string {
  const names = new Map(transformations.map((t) => [t.id, t.name]));
  const name = (id: string) => names.get(id) ?? id;
  return [
    ...(record.transformations ?? []).map(name),
    ...(record.transformationsPlus ?? []).map((id) => plusOnlyTemplate.replace("{name}", name(id))),
  ].join(", ");
}

/** The words `factLines` writes with: the `facts` block of data/content/pages.json. */
export interface FactWords {
  charge: string;
  charges: string[];
  chargeTimed: string;
  chargeSpecial: string;
  chargeVaries: string;
  devilPrice: string;
  hearts: string[];
  gives: string;
  bombs: string[];
  keys: string[];
  coins: string[];
  unlock: string;
  unlockHow: string;
  unlockUnknown: string;
  plus: string;
  plusQuality: string;
  plusCharge: string;
  plusDevilPrice: string;
  plusPoolsAdded: string;
  plusPoolsRemoved: string;
}

export interface FactLine {
  label: string;
  value: string;
}

/** "{n} charge" or "{n} charges", from a [one, many] pair. */
export function counted([one, many]: string[], n: number): string {
  return ((n === 1 ? one : many) ?? "").replace("{n}", String(n));
}

/**
 * What the game's files say about a pickup beyond its effect (dev plans/contracts/item-facts.md), in order:
 * Charge, Devil deal price, Gives, Unlock, In Repentance+ (contracts/repentance-plus-facts.md); each only
 * when it applies. Mirrors `GameData.fact_lines` in
 * api/app/gamedata.py; checked through data/tests/parity.json.
 */
function chargeValue(charge: NonNullable<Item["charge"]>, words: FactWords): string {
  if (charge === "timed") return words.chargeTimed;
  if (charge === "special") return words.chargeSpecial;
  if (charge === "varies") return words.chargeVaries;
  return counted(words.charges, charge);
}

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
const upperFirst = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * "Quality 2; devil deal price 1 heart container; also in Devil Room": what Repentance+ changes, in the
 * order dev plans/contracts/repentance-plus-facts.md gives. Empty when nothing does.
 */
function plusValue(plus: NonNullable<Item["plus"]>, words: FactWords): string {
  const pools = (ids: string[]) => ids.map((id) => POOL_NAMES[id] ?? id).join(", ");
  const parts: string[] = [];
  if (plus.quality !== undefined) parts.push(words.plusQuality.replace("{n}", String(plus.quality)));
  if (plus.charge !== undefined) {
    parts.push(words.plusCharge.replace("{charge}", lowerFirst(chargeValue(plus.charge, words))));
  }
  if (plus.devilPrice !== undefined) {
    parts.push(words.plusDevilPrice.replace("{hearts}", counted(words.hearts, plus.devilPrice)));
  }
  if (plus.poolsAdded) parts.push(words.plusPoolsAdded.replace("{pools}", pools(plus.poolsAdded)));
  if (plus.poolsRemoved) parts.push(words.plusPoolsRemoved.replace("{pools}", pools(plus.poolsRemoved)));
  return upperFirst(parts.join("; "));
}

/**
 * "Unlock: Beat Chest with Cain (achievement 75)", or the achievement alone where the game's files don't say how
 * (dev plans/contracts/unlock-checklist.md). Item, trinket and character pages all use it. Mirrors
 * `GameData.unlock_line` in api/app/gamedata.py; checked through data/tests/parity.json.
 */
export function unlockLine(n: number, achievements: ReadonlyMap<number, Achievement>, words: FactWords): FactLine {
  const how = achievements.get(n)?.how;
  const template = how ? words.unlockHow : words.unlockUnknown;
  return { label: words.unlock, value: template.replace("{how}", how ?? "").replace("{n}", String(n)) };
}

export function factLines(
  record: Item | Trinket,
  words: FactWords,
  achievements: ReadonlyMap<number, Achievement>,
): FactLine[] {
  const lines: FactLine[] = [];
  // A trinket has none of the item-only fields, so reading it as a partial item finds nothing there.
  const item: Partial<Item> = record;
  if (item.charge !== undefined) {
    lines.push({ label: words.charge, value: chargeValue(item.charge, words) });
  }
  if (item.devilPrice !== undefined) {
    lines.push({ label: words.devilPrice, value: counted(words.hearts, item.devilPrice) });
  }
  const pickups = (["bombs", "keys", "coins"] as const).flatMap((kind) => {
    const n = item.pickups?.[kind];
    return n ? [counted(words[kind], n)] : [];
  });
  if (pickups.length > 0) lines.push({ label: words.gives, value: pickups.join(", ") });
  if (record.unlock !== undefined) lines.push(unlockLine(record.unlock, achievements, words));
  if (item.plus) lines.push({ label: words.plus, value: plusValue(item.plus, words) });
  return lines;
}

/** The game's pool ids by the names the pages show: one copy, data/content/pages.json, read by both sides. */
export const POOL_NAMES: Record<string, string> = pagesJson.poolNames;
