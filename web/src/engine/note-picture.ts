import type { DetailKind } from "./details";
import type { GameData } from "./data";

/**
 * Which picture goes beside a condition in "What the game says" (dev plans/contracts/layout-polish.md): the
 * character, item or trinket the condition names, the pickup itself, or one of the site's own pictures.
 */
export type NotePicture =
  /** `golden`: drawn on gold, for a line that needs a golden trinket. */
  | { kind: "item" | "trinket"; id: number; golden: boolean }
  | { kind: "character"; slug: string }
  | { kind: "pill"; slug: string }
  | { kind: "own"; picture: "coin" };

type Records = Pick<GameData, "items" | "trinkets" | "characters" | "pills">;

/** The record whose whole name comes right after `word`: of "PhD" and "False PHD", the one that is there. */
function namedAfter<T extends { name: string }>(label: string, word: RegExp, records: readonly T[]): T | undefined {
  const found = word.exec(label);
  if (!found) return undefined;
  const rest = label.slice(found.index + found[0].length).toLowerCase();
  let best: T | undefined;
  for (const record of records) {
    const name = record.name.toLowerCase();
    const whole = rest.startsWith(name) && !/\w/.test(rest.charAt(name.length));
    if (whole && name.length > (best?.name.length ?? 0)) best = record;
  }
  return best;
}

/** Nothing for a condition with no one in it that this knows. */
export function notePicture(
  label: string,
  owner: { kind: DetailKind; id: number },
  data: Records,
): NotePicture | undefined {
  const character = namedAfter(label, /\bas /i, data.characters);
  if (character) return { kind: "character", slug: character.slug };

  const golden = label.startsWith("Golden");
  const goldenIsEnough = golden && !label.startsWith("Golden and");
  if ((owner.kind === "item" || owner.kind === "trinket") && (goldenIsEnough || label === "With another copy")) {
    return { kind: owner.kind, id: owner.id, golden };
  }

  const item = namedAfter(label, /\bwith /i, data.items);
  const trinket = namedAfter(label, /\bwith /i, data.trinkets);
  if (trinket && trinket.name.length > (item?.name.length ?? 0)) return { kind: "trinket", id: trinket.id, golden };
  if (item) return { kind: "item", id: item.id, golden };

  // A horse pill is the pill itself, only bigger.
  const pill = label.startsWith("Horse pill") && data.pills.find(({ id }) => id === owner.id);
  if (pill) return { kind: "pill", slug: pill.slug };
  if (label.startsWith("In Greed Mode")) return { kind: "own", picture: "coin" };
  return undefined;
}
