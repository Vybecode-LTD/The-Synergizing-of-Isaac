import pagesJson from "@data/content/pages.json";
import type { GuideTable } from "./guides";
import { readPageBlock } from "./page-block";

/**
 * The mods made here (dev plans/contracts/mods.md). data/mods.json is what each one's page says, loaded on demand
 * in a chunk of its own, as guides.json is. The list of them is data/mod-index.json, which every page has.
 */

/** What a mod's page says, by part: a key of `modWords.parts` in pages.json, which orders and names them. */
export interface ModText {
  short: string;
  parts: Partial<Record<ModPart, string[]>>;
  table?: GuideTable;
  credit: string;
}

export type ModPart = keyof typeof pagesJson.modWords.parts;

/** The file, by slug, or the part of it a page was sent with: that mod's text alone. */
export type ModTexts = Partial<Record<string, ModText>>;

/** The element the server puts a page's own mod in (api/app/server_copy.py, MODS_ELEMENT_ID). */
export const PAGE_MODS_ELEMENT_ID = "page-mods";

/** Where a mod's zip is. The address never changes, so a shared link always gets the newest one. */
export const modDownload = (slug: string): string => `/downloads/${slug}.zip`;

/** "28 kB zip". Mirrors `mod_file` in api/app/server_copy.py. */
export const modFile = (size: number): string =>
  pagesJson.modWords.file.replace("{size}", String(Math.floor((size + 500) / 1000)));

/** What the server sent with this page, or null: on the dev server, in tests, and on any other page. */
export function readPageMods(doc?: Document, path?: string): ModTexts | null {
  return readPageBlock<ModTexts>(PAGE_MODS_ELEMENT_ID, [], doc, path);
}

let pending: Promise<ModTexts> | undefined;

/** What the pages say, fetched once however many ask. A failed fetch can be tried again. */
export function loadMods(): Promise<ModTexts> {
  pending ??= import("@data/mods.json")
    .then((module) => module.default as unknown as ModTexts)
    .catch((error: unknown) => {
      pending = undefined;
      throw error;
    });
  return pending;
}
