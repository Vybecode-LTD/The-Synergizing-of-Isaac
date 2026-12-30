import { afterEach, describe, expect, it, vi } from "vitest";
import modsJson from "@data/mods.json";
import { gameData } from "./data";
import { loadMods, modDownload, modFile, type ModTexts, PAGE_MODS_ELEMENT_ID, readPageMods } from "./mods";

// dev plans/contracts/mods.md
const texts = modsJson as unknown as ModTexts;

afterEach(() => vi.restoreAllMocks());

it("has a page's words for every mod in the index, in its order", () => {
  expect(Object.keys(texts)).toEqual(gameData.mods.map((mod) => mod.slug));
  expect(gameData.mods.length).toBeGreaterThan(0);
});

it("says a download's size in whole kilobytes, and where it is", () => {
  expect([28317, 28499, 28500, 1_234_567].map(modFile)).toEqual(["28 kB zip", "28 kB zip", "29 kB zip", "1235 kB zip"]);
  expect(modDownload("pawn-shop")).toBe("/downloads/pawn-shop.zip");
});

describe("what the server sent with the page", () => {
  const block = (content: string) => {
    const doc = document.implementation.createHTMLDocument();
    const el = doc.createElement("script");
    el.id = PAGE_MODS_ELEMENT_ID;
    el.setAttribute("data-path", "/mods/pawn-shop");
    el.textContent = content;
    doc.head.append(el);
    return doc;
  };

  it("is read only at the address it was sent for", () => {
    const doc = block(JSON.stringify({ "pawn-shop": texts["pawn-shop"] }));
    expect(readPageMods(doc, "/mods/pawn-shop")).toEqual({ "pawn-shop": texts["pawn-shop"] });
    expect(readPageMods(doc, "/mods/loan-shark")).toBeNull();
  });

  it("is nothing where there is none, or where it can't be read", () => {
    expect(readPageMods(document.implementation.createHTMLDocument(), "/mods/pawn-shop")).toBeNull();
    for (const content of ["", "{", "null", "[]"]) expect(readPageMods(block(content), "/mods/pawn-shop"), content).toBeNull();
  });
});

describe("loading the file", () => {
  it("fetches it once for every page that asks", async () => {
    const first = loadMods();
    expect(loadMods()).toBe(first);
    expect(await first).toEqual(texts);
  });

  it("can be tried again after it failed", async () => {
    vi.resetModules();
    vi.doMock("@data/mods.json", () => {
      throw new Error("offline");
    });
    const fresh = await import("./mods");
    await expect(fresh.loadMods()).rejects.toThrow();
    vi.doUnmock("@data/mods.json");
    expect((await fresh.loadMods())["pawn-shop"]?.short).toBe(texts["pawn-shop"]!.short);
  });
});
