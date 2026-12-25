import { POOL_NAMES } from "./summary";

/** Lower-case, drop accents and punctuation, collapse spaces: "Mom's Knife" -> "moms knife". */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/['’.!?]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function isSubsequence(needle: string, haystack: string): boolean {
  let i = 0;
  for (const ch of haystack) {
    if (ch === needle[i]) i += 1;
    if (i === needle.length) return true;
  }
  return needle.length === 0;
}

/**
 * How well a name answers a query. 0 means no match; higher is better.
 * Exact > starts with > a word starts with > contains > letters in order.
 */
export function matchScore(query: string, name: string): number {
  const q = normalize(query);
  const n = normalize(name);
  if (!q) return 0;
  if (n === q) return 100;
  if (n.startsWith(q)) return 80;
  if (n.split(" ").some((word) => word.startsWith(q))) return 60;
  if (n.includes(q)) return 40;
  const squeezed = q.replace(/ /g, "");
  if (squeezed.length >= 3 && isSubsequence(squeezed, n.replace(/ /g, ""))) return 10;
  return 0;
}

// ---- Phrases: words in a search that filter instead of matching names (dev plans/contracts/search-keywords.md)

export type QueryFilter =
  | { kind: "pool"; value: string; label: string }
  | { kind: "quality"; value: number; label: string }
  | { kind: "type"; value: "active" | "passive"; label: string };

export interface ParsedQuery {
  filters: QueryFilter[];
  /** The words that are not a phrase, normalized. */
  text: string;
}

export interface Phrase {
  words: readonly string[];
  filter: QueryFilter;
}

/**
 * Other names for a pool than its own label. Like every phrase, each must stay clear of every item and
 * trinket name (search.test.ts): that is why "angel", "devil", "secret", "curse" and "treasure" are not
 * phrases on their own, and "angel" still finds Guardian Angel.
 */
const POOL_SYNONYMS: Record<string, readonly string[]> = {
  treasure: ["item room"],
  devil: ["devil deal"],
  angel: ["angel deal"],
  ultraSecret: ["ultra secret"],
  goldenChest: ["gold chest"],
  demonBeggar: ["demon beggar"],
};

const phrase = (text: string, filter: QueryFilter): Phrase => ({ words: normalize(text).split(" "), filter });

/** Every phrase the search understands, longest first, so "devil beggar" wins over "beggar". */
export const PHRASES: readonly Phrase[] = [
  ...Object.entries(POOL_NAMES).flatMap(([pool, label]) =>
    [label, ...(POOL_SYNONYMS[pool] ?? [])].map((text) => phrase(text, { kind: "pool", value: pool, label })),
  ),
  ...[0, 1, 2, 3, 4].flatMap((q) =>
    [`quality ${q}`, `q${q}`].map((text) => phrase(text, { kind: "quality", value: q, label: `Quality ${q}` })),
  ),
  phrase("active", { kind: "type", value: "active", label: "Active" }),
  phrase("passive", { kind: "type", value: "passive", label: "Passive" }),
].sort((a, b) => b.words.length - a.words.length);

/** Dropped when they follow a phrase: "angel room pool", "shop items". */
const FILLER = new Set(["pool", "pools", "item", "items"]);

function phraseAt(words: readonly string[], start: number): Phrase | undefined {
  return PHRASES.find((p) =>
    p.words.every((w, k) => {
      const word = words[start + k];
      // The last word may be a plural: "secret rooms", "devil deals", "actives".
      return word === w || (k === p.words.length - 1 && word === `${w}s`);
    }),
  );
}

/** Splits a search into the phrases it names and the words left over. */
export function parseQuery(query: string): ParsedQuery {
  const words = normalize(query).split(" ").filter(Boolean);
  const filters: QueryFilter[] = [];
  const rest: string[] = [];
  let i = 0;
  while (i < words.length) {
    const found = phraseAt(words, i);
    if (!found) {
      rest.push(...words.slice(i, i + 1));
      i += 1;
      continue;
    }
    const { kind, value } = found.filter;
    if (!filters.some((f) => f.kind === kind && f.value === value)) filters.push(found.filter);
    i += found.words.length;
    // "item" can begin a phrase of its own ("q4 item room"): only a word no phrase starts with is filler.
    if (FILLER.has(words[i] ?? "") && !phraseAt(words, i)) i += 1;
  }
  return { filters, text: rest.join(" ") };
}

/** What a filtered list says it shows: "found in Angel Room or Devil Room · Quality 4". */
export function filterSummary(filters: readonly QueryFilter[]): string {
  const of = (kind: QueryFilter["kind"]) => filters.filter((f) => f.kind === kind).map((f) => f.label);
  const pools = of("pool");
  return [pools.length ? `found in ${pools.join(" or ")}` : "", of("quality").join(" or "), of("type").join(" or ")]
    .filter(Boolean)
    .join(" · ");
}

/** The search an item page links a pool with: "angel room" for the Angel Room. */
export function poolSearch(pool: string): string {
  return normalize(POOL_NAMES[pool] ?? pool);
}

// ---- Matching -----------------------------------------------------------------------------------------------

export interface Findable {
  name: string;
  effect?: string;
  /** The game's own description lines (engine/details.ts `searchLines`), once their chunk has loaded. */
  lines?: readonly string[];
  /** Tie-break when two names match equally well: higher first. */
  weight?: number;
  pools?: readonly string[];
  quality?: number;
  type?: "active" | "passive";
}

/** Every word of a normalized search starts a word of the text. */
function everyWordStarts(q: string, text: string): boolean {
  const words = normalize(text).split(" ");
  return q.split(" ").every((w) => words.some((e) => e.startsWith(w)));
}

/**
 * A name match scores as `matchScore` does; failing that, 5 when every word starts a word of the effect,
 * and failing that, 3 when every word starts a word of the game's own lines
 * (dev plans/contracts/game-lines-and-lookups.md). So a name comes before the short line, and both before
 * the game's lines.
 */
export function textScore(text: string, entry: Findable): number {
  const byName = matchScore(text, entry.name);
  if (byName > 0) return byName;
  const q = normalize(text);
  if (q.length < 3) return 0;
  if (entry.effect && everyWordStarts(q, entry.effect)) return 5;
  if (entry.lines?.length && everyWordStarts(q, entry.lines.join(" "))) return 3;
  return 0;
}

/**
 * The lines, with the first one in which a word of the search starts a word moved to the front: a row with
 * room for one line then shows the line that answers the search. Unchanged when none does.
 */
export function matchedFirst(text: string, lines: readonly string[]): string[] {
  const words = normalize(text).split(" ").filter(Boolean);
  const at = lines.findIndex((line) => {
    const lineWords = normalize(line).split(" ");
    return words.some((w) => lineWords.some((e) => e.startsWith(w)));
  });
  return at <= 0 ? [...lines] : [lines[at]!, ...lines.slice(0, at), ...lines.slice(at + 1)];
}

function passes(filter: QueryFilter, entry: Findable): boolean {
  switch (filter.kind) {
    case "pool":
      return entry.pools?.includes(filter.value) ?? false;
    case "quality":
      return entry.quality === filter.value;
    case "type":
      return entry.type === filter.value;
  }
}

/**
 * How well an entry answers a parsed search, 0 for not at all. Filters of one kind are OR'd and kinds are
 * AND'd, as the toggle groups are; an entry without the property (a trinket has no pool) fails them.
 */
export function queryScore({ filters, text }: ParsedQuery, entry: Findable): number {
  for (const kind of new Set(filters.map((f) => f.kind))) {
    if (!filters.some((f) => f.kind === kind && passes(f, entry))) return 0;
  }
  return text ? textScore(text, entry) : 1;
}

export function matchesQuery(parsed: ParsedQuery, entry: Findable): boolean {
  return queryScore(parsed, entry) > 0;
}

export interface Found<T> {
  /** The best `limit` matches, best first. */
  results: T[];
  /** How many matched in all. */
  total: number;
  filters: QueryFilter[];
}

/** The best matches for a search, best first. An empty search matches nothing. */
export function find<T extends Findable>(query: string, entries: readonly T[], limit = 8): Found<T> {
  const parsed = parseQuery(query);
  if (parsed.filters.length === 0 && !parsed.text) return { results: [], total: 0, filters: [] };
  const scored: { entry: T; score: number }[] = [];
  for (const entry of entries) {
    const score = queryScore(parsed, entry);
    if (score > 0) scored.push({ entry, score });
  }
  scored.sort(
    (a, b) =>
      b.score - a.score ||
      (b.entry.weight ?? 0) - (a.entry.weight ?? 0) ||
      a.entry.name.length - b.entry.name.length ||
      a.entry.name.localeCompare(b.entry.name),
  );
  return { results: scored.slice(0, limit).map((s) => s.entry), total: scored.length, filters: parsed.filters };
}
