import { afterEach, describe, expect, it, vi } from "vitest";
import guidesJson from "@data/guides.json";
import { gameData } from "./data";
import { GUIDE_SECTIONS, type Guides, loadGuides, PAGE_GUIDES_ELEMENT_ID, readPageGuides } from "./guides";
import { type NamedPickups, strategyPickups } from "./strategies";

// dev plans/contracts/guides.md
const guides = guidesJson as unknown as Guides;

afterEach(() => vi.restoreAllMocks());

describe("the file", () => {
  it("has a guide for everything in the index, in its order", () => {
    for (const section of GUIDE_SECTIONS) {
      expect(Object.keys(guides[section])).toEqual(gameData.guides[section].map((g) => g.slug));
    }
    expect(gameData.guides.challenges.map((g) => g.number)).toEqual(Array.from({ length: 45 }, (_, n) => n + 1));
  });

  it("names only pickups the site has", () => {
    let count = 0;
    for (const guide of GUIDE_SECTIONS.flatMap((section) => Object.values(guides[section]))) {
      for (const record of [guide, guide.start ?? {}, { items: guide.avoid ?? [] }] as NamedPickups[]) {
        const names = [record.items, record.trinkets, record.cards, record.pills].flatMap((list) => list ?? []);
        expect(strategyPickups(record, gameData).map((pickup) => pickup.record.name)).toEqual(names);
        count += names.length;
      }
    }
    expect(count).toBeGreaterThan(400);
  });
});

describe("what the server sent with the page", () => {
  const block = (content: string, sentFor = "/bosses/hush") => {
    const doc = document.implementation.createHTMLDocument();
    const el = doc.createElement("script");
    el.id = PAGE_GUIDES_ELEMENT_ID;
    el.setAttribute("data-path", sentFor);
    el.textContent = content;
    doc.head.append(el);
    return doc;
  };

  it("is read only at the address it was sent for", () => {
    const doc = block(JSON.stringify({ rooms: {}, bosses: { hush: guides.bosses.hush }, challenges: {} }));
    expect(readPageGuides(doc, "/bosses/hush")?.bosses.hush).toEqual(guides.bosses.hush);
    expect(readPageGuides(doc, "/bosses/mother")).toBeNull();
  });

  it("is nothing where there is none, or where it can't be read", () => {
    expect(readPageGuides(document.implementation.createHTMLDocument(), "/bosses/hush")).toBeNull();
    for (const content of ["", "{", "null", "[]", '{"bosses":{}}']) {
      expect(readPageGuides(block(content), "/bosses/hush"), content).toBeNull();
    }
  });
});

describe("loading the file", () => {
  it("fetches it once for every page that asks", async () => {
    const first = loadGuides();
    expect(loadGuides()).toBe(first);
    expect((await first).bosses.hush).toEqual(guides.bosses.hush);
  });

  it("can be tried again after it failed", async () => {
    vi.resetModules();
    vi.doMock("@data/guides.json", () => {
      throw new Error("offline");
    });
    const fresh = await import("./guides");
    await expect(fresh.loadGuides()).rejects.toThrow();
    vi.doUnmock("@data/guides.json");
    await expect(fresh.loadGuides()).resolves.toHaveProperty("bosses.hush.short", guides.bosses.hush!.short);
  });
});
