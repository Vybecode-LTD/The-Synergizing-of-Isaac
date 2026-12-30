import { readPageBlock } from "./page-block";
import type { NamedPickups, StrategySource } from "./strategies";
import type { GuideSection } from "./types";

/**
 * The guides to the rooms, the bosses and the challenges (dev plans/contracts/guides.md): data/guides.json,
 * written by hand from what the wiki says. Loaded on demand, in a chunk of its own, as strategies.json is. What
 * each page is about is data/guide-index.json, which every page has: the names are in titles and lists.
 */

export const GUIDE_SECTIONS = ["rooms", "bosses", "challenges"] as const satisfies readonly GuideSection[];

/** Numbers that belong side by side: what each sacrifice gives. */
export interface GuideTable {
  title: string;
  head: string[];
  rows: string[][];
}

export interface Guide extends NamedPickups {
  short: string;
  /** A label and its value, for the table under the first words. */
  facts?: [string, string][];
  /** What a challenge starts you with. */
  start?: NamedPickups;
  /** The guide itself, by part: a key of `guideWords.<section>.parts` in pages.json, which orders and names them. */
  parts: Record<string, string[]>;
  table?: GuideTable;
  /** Items to leave alone, by name. */
  avoid?: string[];
  /** Pages of this site that go with it, by address. */
  see?: string[];
  sources: StrategySource[];
}

/** The file, or the part of it a page was sent with: that page's guide alone. */
export type Guides = Record<GuideSection, Record<string, Guide>>;

/** The element the server puts a page's own guide in (api/app/server_copy.py, GUIDES_ELEMENT_ID). */
export const PAGE_GUIDES_ELEMENT_ID = "page-guides";

/** What the server sent with this page, or null: on the dev server, in tests, and on any other page. */
export function readPageGuides(doc?: Document, path?: string): Guides | null {
  return readPageBlock<Guides>(PAGE_GUIDES_ELEMENT_ID, GUIDE_SECTIONS, doc, path);
}

let pending: Promise<Guides> | undefined;

/** The guides, fetched once however many pages ask. A failed fetch can be tried again. */
export function loadGuides(): Promise<Guides> {
  pending ??= import("@data/guides.json")
    .then((module) => module.default as unknown as Guides)
    .catch((error: unknown) => {
      pending = undefined;
      throw error;
    });
  return pending;
}
