import type { GameData } from "./data";
import { statLines, transformationProgress, type StatLine, type TransformationProgress } from "./summary";
import { effectiveItems, findSynergies, type PickupKind } from "./synergy";
import { RATINGS, type Build, type Item, type Rating, type Synergy, type Trinket } from "./types";

/** "Which should I take?" (dev plans/contracts/which-should-i-take.md): what each of a few choices would add. */
export const MAX_CHOICES = 4;

export interface Pick {
  kind: PickupKind;
  id: number;
}

export interface ChoiceTransformation {
  id: string;
  name: string;
  /** The build's progress with the choice taken. */
  after: TransformationProgress;
  /** Repentance's count reaches what it needs with the choice, and did not without it. */
  completes: boolean;
  /** The same, counted as Repentance+ counts. */
  completesInPlus: boolean;
}

export interface Choice extends Pick {
  /** Synergies the build has with the choice and not without it, best first. */
  gains: Synergy[];
  best: Rating | null;
  /** The transformations the choice itself counts toward. */
  transformations: ChoiceTransformation[];
  /** The choice's own stat changes. */
  stats: StatLine[];
}

/** Choices kept in the browser, checked as the address bar's build is: known pickups, no repeats, four at most. */
export function readChoices(raw: unknown, data: GameData): Pick[] {
  if (!Array.isArray(raw)) return [];
  const picks: Pick[] = [];
  for (const entry of raw as unknown[]) {
    if (typeof entry !== "object" || entry === null) continue;
    const { kind, id } = entry as Record<string, unknown>;
    if ((kind !== "item" && kind !== "trinket") || typeof id !== "number") continue;
    if (!recordOf({ kind, id }, data) || picks.some((p) => p.kind === kind && p.id === id)) continue;
    picks.push({ kind, id });
    if (picks.length === MAX_CHOICES) break;
  }
  return picks;
}

function recordOf(pick: Pick, data: GameData): Item | Trinket | undefined {
  return pick.kind === "item" ? data.itemById.get(pick.id) : data.trinketById.get(pick.id);
}

/** What the build holds, as records: the character's starting items count, and nothing counts twice. */
function entries(build: Build, data: GameData): (Item | Trinket)[] {
  const items = [...effectiveItems(build, data)].map((id) => data.itemById.get(id));
  const trinkets = [...new Set(build.trinkets)].map((id) => data.trinketById.get(id));
  return [...items, ...trinkets].filter((entry) => entry !== undefined);
}

function taking(build: Build, pick: Pick): Build {
  return pick.kind === "item"
    ? { ...build, items: [...build.items, pick.id] }
    : { ...build, trinkets: [...build.trinkets, pick.id] };
}

/** One entry per pick, in the order given: what taking it would add to this build. */
export function compareChoices(
  build: Build,
  data: GameData,
  picks: readonly Pick[],
  synergies: Synergy[] = data.synergies,
): Choice[] {
  const had = new Set(findSynergies(build, data, synergies).map((s) => s.id));
  const before = new Map(transformationProgress(entries(build, data), data.transformations).map((t) => [t.id, t]));

  return picks.map((pick) => {
    const record = recordOf(pick, data);
    const next = taking(build, pick);
    const gains = findSynergies(next, data, synergies).filter((s) => !had.has(s.id));
    const counts = new Set([...(record?.transformations ?? []), ...(record?.transformationsPlus ?? [])]);
    const transformations = transformationProgress(entries(next, data), data.transformations)
      .filter((t) => counts.has(t.id))
      .map((after) => {
        const was = before.get(after.id);
        return {
          id: after.id,
          name: after.name,
          after,
          completes: after.done && !was?.done,
          completesInPlus: after.doneInPlus && !was?.doneInPlus,
        };
      });
    return {
      ...pick,
      gains,
      best: gains[0]?.rating ?? null,
      transformations,
      stats: statLines(record?.stats),
    };
  });
}

/** Lower is better, compared in turn: the best gain's rating, the number of gains, the transformations completed. */
function score(choice: Choice): number[] {
  return [
    choice.best === null ? RATINGS.length : RATINGS.indexOf(choice.best),
    -choice.gains.length,
    -choice.transformations.filter((t) => t.completes).length,
  ];
}

function compareScores(a: number[], b: number[]): number {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i]! - b[i]!;
  return 0;
}

/**
 * The index of the one choice that leads by known synergies, then transformations. Null with fewer than
 * two choices, or a tie at the top. (Choices that add nothing all score the worst possible, so they can
 * only tie with each other, never lead alone.)
 */
export function bestFit(choices: readonly Choice[]): number | null {
  if (choices.length < 2) return null;
  let lead = 0;
  let tied = false;
  for (let i = 1; i < choices.length; i++) {
    const order = compareScores(score(choices[i]!), score(choices[lead]!));
    if (order < 0) {
      lead = i;
      tied = false;
    } else if (order === 0) {
      tied = true;
    }
  }
  return tied ? null : lead;
}

function nameOf(kind: PickupKind, id: number, data: GameData): string {
  return (kind === "item" ? data.itemById.get(id)?.name : data.trinketById.get(id)?.name) ?? "";
}

/** "with Brimstone and Tech X": the other pieces of a synergy this pickup completes. */
export function partnersText(synergy: Synergy, kind: PickupKind, id: number, data: GameData): string {
  const names = [
    ...synergy.itemIds.filter((i) => !(kind === "item" && i === id)).map((i) => nameOf("item", i, data)),
    ...synergy.trinketIds.filter((t) => !(kind === "trinket" && t === id)).map((t) => nameOf("trinket", t, data)),
  ];
  if (names.length === 0) return synergy.characterSlugs.length > 0 ? "for this character" : "on its own";
  return `with ${new Intl.ListFormat("en", { type: "conjunction" }).format(names)}`;
}

/** Why a choice is the best fit: "S synergy with Brimstone", or "Completes Guppy". */
export function fitReason(choice: Choice, data: GameData): string {
  const first = choice.gains[0];
  if (first) return `${first.rating} synergy ${partnersText(first, choice.kind, choice.id, data)}`;
  const done = choice.transformations.find((t) => t.completes);
  return done ? `Completes ${done.name}` : "";
}
