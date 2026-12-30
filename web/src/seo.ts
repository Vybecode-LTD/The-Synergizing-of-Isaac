import aboutJson from "@data/content/about.json";
import pagesJson from "@data/content/pages.json";
import metaJson from "@data/meta.json";
import { poolList, transformationCount, transformationNeeds, worksWith, type Pool } from "./engine/browse";
import { gameData, type GameData } from "./engine/data";
import { poolNames, statTexts, unlockLine } from "./engine/summary";
import { synergiesFor, topPartners, type SubjectKind } from "./engine/synergy";
import type { Card, Character, GuideSection, Item, Pill, Transformation, Trinket } from "./engine/types";
import { SITE } from "./site";

/**
 * What each public page is called and says about itself, filled from data/content/pages.json.
 * api/app/pages.py does the same on the server; both are checked against data/tests/parity.json.
 */

type Values = Record<string, string | number>;
type Template = {
  titles: string[];
  description: string;
  h1: string;
  lede: string;
  answer?: string;
  answerNone?: string;
  /** For an item, trinket or character with no synergies, so no page promises what it lacks. */
  titlesNone?: string[];
  descriptionNone?: string;
};

export type PageKind =
  | "home"
  | "items"
  | "item"
  | "trinkets"
  | "trinket"
  | "characters"
  | "character"
  | "synergies"
  | "pools"
  | "pool"
  | "transformations"
  | "transformation"
  | "cards"
  | "card"
  | "pills"
  | "pill"
  | "unlocks"
  | "abyssLocusts"
  | "virtuesWisps"
  | "birthright"
  | "strategies"
  | "strategy"
  | "path"
  | "rooms"
  | "room"
  | "bosses"
  | "boss"
  | "challenges"
  | "challenge"
  | "mods"
  | "mod"
  | "about"
  | "admin"
  | "notFound";

export interface PageMeta {
  kind: PageKind;
  path: string;
  title: string;
  description: string;
  h1: string;
  lede: string;
  answer: string;
  subject?: Item | Trinket | Character;
  /** The pool or transformation a pool or transformation page is about. */
  pool?: Pool;
  transformation?: Transformation;
}

const TITLE_LIMIT = 60;
const DESCRIPTION_LIMIT = 160;
const templates = pagesJson as unknown as Record<PageKind, Template>;
export const pageContent = pagesJson;
export const aboutContent = aboutJson;

export function fill(template: string, values: Values): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));
}

/** Length in characters as Python counts them, so both sides cut in the same place. */
const chars = (text: string) => [...text];

export function fitTitle(titles: string[], values: Values): string {
  const filled = titles.map((t) => fill(t, values));
  return filled.find((t) => chars(t).length <= TITLE_LIMIT) ?? filled[filled.length - 1]!;
}

export function clamp(text: string, limit = DESCRIPTION_LIMIT): string {
  const all = chars(text);
  if (all.length <= limit) return text;
  let cut = all.slice(0, limit - 1).join("");
  if (cut.includes(" ")) cut = cut.slice(0, cut.lastIndexOf(" "));
  return `${cut.replace(/[ ,;:.]+$/, "")}…`;
}

export function joinNames(names: string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

export function longDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function siteValues(data: GameData = gameData, domain: string = SITE.domain): Values {
  return {
    domain,
    game: SITE.game,
    items: data.items.length,
    trinkets: data.trinkets.length,
    characters: data.characters.length,
    synergies: data.synergies.length,
    pools: Object.keys(pagesJson.poolNames).length,
    transformations: data.transformations.length,
    cards: data.cards.length,
    pills: data.pills.length,
    routes: data.paths.length,
    challenges: data.guides.challenges.length,
    achievements: data.achievements.length,
    achievementsBase: data.achievements.filter((a) => !a.plus).length,
    achievementsHow: data.achievements.filter((a) => a.how).length,
    updated: longDate(metaJson.updated),
  };
}

function subjectValues(data: GameData, kind: SubjectKind, record: Item | Trinket | Character): Values {
  const key = kind === "character" ? (record as Character).slug : (record as Item | Trinket).id;
  const count = synergiesFor(kind, key, data.synergies).length;
  const top = topPartners(kind, key, data);
  const fallback = kind === "item" ? pagesJson.fallbacks.itemEffect : kind === "trinket" ? pagesJson.fallbacks.trinketEffect : "";
  const words = pagesJson.meta;
  // An item with no words of its own is all numbers: "Tears +0.72" says what it does.
  const effect =
    "effect" in record ? record.effect.replace(/\.+$/, "") || statTexts(record.stats).join(", ") || fallback : fallback;
  const pools = poolNames("pools" in record ? record.pools : undefined);
  const start = kind === "character" ? startingItems(record as Character).map((id) => data.itemById.get(id)!.name) : [];
  return {
    name: record.name,
    effect,
    quality: "quality" in record ? record.quality : "",
    n: count,
    synergyWord: count === 1 ? "synergy" : "synergies",
    isAre: top.length === 1 ? "is" : "are",
    top: joinNames(top),
    itemKind: "type" in record ? words.itemKind[record.type] : "",
    poolsText: pools.length > 0 ? fill(words.pools[pools.length === 1 ? 0 : 1]!, { pools: joinNames(pools) }) : "",
    startsWith: start.length > 0 ? fill(words.startsWith, { items: joinNames(start) }) : "",
    unlockText: unlockText(data, record.unlock),
  };
}

/**
 * How to unlock it, for a description: only where the game's files explain it, since "Achievement 476" alone
 * helps nobody in a search result.
 */
function unlockText(data: GameData, unlock: number | undefined): string {
  if (unlock === undefined || !data.achievementById.get(unlock)?.how) return "";
  return fill(pagesJson.meta.unlock, { ...unlockLine(unlock, data.achievementById, pagesJson.facts) });
}

/**
 * A card's or pill's page (dev plans/contracts/cards-runes-pills-pages.md). The game's lines are not in it: they
 * load after the page has its title.
 */
function pocketValues(data: GameData, record: Card | Pill): Values {
  const type = "type" in record ? record.type : undefined;
  const words = type ? pagesJson.cardTypes[type] : { one: "", title: "" };
  const names = worksWith(record, data).map((other) => other.record.name);
  return {
    name: record.name,
    // "0 - The Fool" and "0 - The Fool?" are two cards: a title says which.
    titleName: type === "tarot_reverse" ? fill(pagesJson.meta.reversed, { name: record.name }) : record.name,
    typeTitle: words.title,
    typeLower: words.one.toLowerCase(),
    changesText: names.length > 0 ? fill(pagesJson.meta.changes, { names: joinNames(names) }) : "",
    unlockText: unlockText(data, record.unlock),
  };
}

/** What a character's page lists under "Starts with": the table's items, then the pocket active. */
export function startingItems(character: Character): number[] {
  return [
    ...(character.startingItems ?? []),
    ...(character.pocketActive !== undefined ? [character.pocketActive] : []),
  ];
}

function poolValues(pool: Pool): Values {
  return { name: pool.name, n: pool.items.length };
}

/** Necromancer counts only in Repentance+, so its page counts what Repentance+ counts and says so. */
function transformationValues(t: Transformation): Values {
  const { n, plusOnly } = transformationCount(t);
  const needs = transformationNeeds(t, "transformationNeeds");
  return {
    name: t.name,
    needs: t.needs,
    n,
    versionLead: plusOnly ? `${pagesJson.copy.plusOnlyTag}. ` : "",
    needsText: needs.charAt(0).toLowerCase() + needs.slice(1),
    choose: transformationNeeds(t, "transformationChoose"),
  };
}

/**
 * `record` is an item, trinket or character, whose synergies the page answers for; `extra` fills a page about
 * anything else (a pool, a card, a mod), which has no synergy answer.
 */
function page(
  data: GameData,
  domain: string,
  kind: PageKind,
  path: string,
  record?: Item | Trinket | Character,
  extra?: Values,
): PageMeta {
  const template = templates[kind];
  const values = siteValues(data, domain);
  let answer = "";
  let { titles, description } = template;
  if (extra) {
    Object.assign(values, extra);
  } else if (record) {
    Object.assign(values, subjectValues(data, kind as SubjectKind, record));
    answer = fill((values.n ? template.answer : template.answerNone) ?? "", values);
    if (!values.n) {
      titles = template.titlesNone ?? titles;
      description = template.descriptionNone ?? description;
    }
  }
  return {
    kind,
    path,
    title: fitTitle(titles, values),
    description: clamp(fill(description, values)),
    h1: fill(template.h1, values),
    lede: fill(template.lede, values),
    answer,
    subject: record,
  };
}

/**
 * The three list pages made of the game's own lines (dev plans/contracts/game-lines-and-lookups.md): every
 * Abyss locust, every Book of Virtues wisp, Birthright for every character. Mirrors LOOKUPS in pages.py.
 */
export const LOOKUPS = {
  abyssLocusts: "/abyss-locusts",
  virtuesWisps: "/book-of-virtues-wisps",
  birthright: "/birthright",
} as const;

const LISTS: Record<string, PageKind> = {
  "/items": "items",
  "/trinkets": "trinkets",
  "/characters": "characters",
  "/synergies": "synergies",
  "/pools": "pools",
  "/transformations": "transformations",
  "/cards": "cards",
  "/pills": "pills",
  "/unlocks": "unlocks",
  [LOOKUPS.abyssLocusts]: "abyssLocusts",
  [LOOKUPS.virtuesWisps]: "virtuesWisps",
  [LOOKUPS.birthright]: "birthright",
  "/strategies": "strategies",
  "/rooms": "rooms",
  "/bosses": "bosses",
  "/challenges": "challenges",
  "/mods": "mods",
  "/about": "about",
  // The owner's inbox. A page like the others, but never indexed and never in the sitemap.
  "/admin": "admin",
};

/** What one page of each guide is called (dev plans/contracts/guides.md). */
const GUIDES: Record<string, { section: GuideSection; kind: PageKind }> = {
  rooms: { section: "rooms", kind: "room" },
  bosses: { section: "bosses", kind: "boss" },
  challenges: { section: "challenges", kind: "challenge" },
};

/** The page at a path. An address the site does not have gets the notFound page. */
export function describePage(path: string, data: GameData = gameData, domain: string = SITE.domain): PageMeta {
  const clean = path.replace(/\/+$/, "") || "/";
  if (clean === "/") return page(data, domain, "home", "/");
  const list = LISTS[clean];
  if (list) return page(data, domain, list, clean);
  const parts = clean.replace(/^\/+/, "").split("/");
  if (parts.length === 2) {
    const [section, slug] = parts as [string, string];
    const record =
      section === "items"
        ? data.itemBySlug.get(slug)
        : section === "trinkets"
          ? data.trinketBySlug.get(slug)
          : section === "characters"
            ? data.characterBySlug.get(slug)
            : undefined;
    const kind = section === "items" ? "item" : section === "trinkets" ? "trinket" : "character";
    if (record) return page(data, domain, kind, clean, record);
    if (section === "pools") {
      const pool = poolList(data).find((p) => p.slug === slug);
      if (pool) return { ...page(data, domain, "pool", clean, undefined, poolValues(pool)), pool };
    }
    if (section === "transformations") {
      const t = data.transformations.find((x) => x.id === slug);
      if (t) return { ...page(data, domain, "transformation", clean, undefined, transformationValues(t)), transformation: t };
    }
    if (section === "cards" || section === "pills") {
      const found = data[section].find((r) => r.slug === slug);
      if (found) return page(data, domain, section === "cards" ? "card" : "pill", clean, undefined, pocketValues(data, found));
    }
    // A character's strategy and a path's share one address family: `validate` keeps their names apart.
    if (section === "strategies") {
      const character = data.characterBySlug.get(slug);
      if (character) return page(data, domain, "strategy", clean, undefined, { name: character.name });
      const path = data.paths.find((p) => p.slug === slug);
      if (path) return page(data, domain, "path", clean, undefined, { beat: path.beat });
    }
    const guide = Object.hasOwn(GUIDES, section) ? GUIDES[section] : undefined;
    const entry = guide && data.guides[guide.section].find((g) => g.slug === slug);
    if (entry) {
      const { name, note, number = "" } = entry;
      return page(data, domain, guide.kind, clean, undefined, { name, note, number });
    }
    const mod = section === "mods" ? data.mods.find((m) => m.slug === slug) : undefined;
    if (mod) {
      const status = pagesJson.modWords.status[mod.size === undefined ? "testing" : "ready"];
      return page(data, domain, "mod", clean, undefined, { name: mod.name, note: mod.note, status });
    }
  }
  return page(data, domain, "notFound", clean);
}
