import { afterEach, describe, expect, it, vi } from "vitest";
import detailsJson from "@data/details.json";
import { pageContent } from "../seo";
import { gameData } from "./data";
import {
  type Detail,
  type Details,
  PAGE_DETAILS_ELEMENT_ID,
  birthrightLines,
  detailFor,
  detailTexts,
  loadDetails,
  readPageDetails,
} from "./details";

// dev plans/contracts/game-descriptions.md
const details = detailsJson as unknown as Details;
const words = pageContent.details;

/** Put a block in the page as the server does (api/app/server_copy.py, details_tag). */
function sent(text: string) {
  const el = document.createElement("script");
  el.type = "application/json";
  el.id = PAGE_DETAILS_ELEMENT_ID;
  el.textContent = text;
  document.head.append(el);
}

afterEach(() => {
  vi.doUnmock("@data/details.json");
  vi.resetModules();
  document.getElementById(PAGE_DETAILS_ELEMENT_ID)?.remove();
});

describe("the game's own descriptions", () => {
  it("finds an item's detail and a trinket's by their own ids", () => {
    expect(detailFor(details, "item", 2)).toEqual({
      lines: ["Fires 3 tears in a cone shape"],
      notes: [{ label: "With another copy", lines: ["Fires 1 additional tear"] }],
      abyss: ["x3 locusts 1.5x Isaac's damage"],
    });
    // Trinket 2 is Petrified Poop, not The Inner Eye.
    expect(detailFor(details, "trinket", 2)).not.toEqual(detailFor(details, "item", 2));
    expect(detailFor(details, "trinket", 23)?.notes?.map((note) => note.label)).toEqual([
      "Golden or with Mom's Box",
      "Golden and with Mom's Box",
    ]);
  });

  it("has nothing for a pickup the game gives no line", () => {
    expect(detailFor(details, "trinket", 27)).toBeUndefined();
    expect(detailFor(details, "item", 99_999)).toBeUndefined();
  });

  it("writes a detail as plain lines in the order the page shows it", () => {
    const detail: Detail = {
      lines: ["One", "Two"],
      notes: [
        { label: "As Judas", lines: ["Three", "Four"] },
        { label: "Golden", lines: ["Five"] },
      ],
      abyss: ["Six"],
      wisp: ["Seven"],
    };
    expect(detailTexts(detail, words)).toEqual([
      "One",
      "Two",
      "As Judas: Three",
      "As Judas: Four",
      "Golden: Five",
      "Abyss locust: Six",
      "Book of Virtues wisp: Seven",
    ]);
    expect(detailTexts({ abyss: ["Only a locust"] }, words)).toEqual(["Abyss locust: Only a locust"]);
    expect(detailTexts(undefined, words)).toEqual([]);
  });

  it("says what Birthright does for a character, and nothing for a name it does not know", () => {
    expect(birthrightLines(details, "azazel")).toEqual(["Massively increases the width of Azazel's Brimstone beam"]);
    expect(birthrightLines(details, "nobody")).toEqual([]);
  });

  it("describes only pickups and characters the site has, and every item and character", () => {
    const items = Object.keys(details.items).map(Number);
    expect(items.filter((id) => !gameData.itemById.has(id))).toEqual([]);
    expect(items).toHaveLength(gameData.items.length);
    const trinkets = new Set(gameData.trinkets.map((trinket) => trinket.id));
    expect(Object.keys(details.trinkets).filter((id) => !trinkets.has(Number(id)))).toEqual([]);
    expect(Object.keys(details.birthright).sort()).toEqual(gameData.characters.map((c) => c.slug).sort());
    // No markup from the game's file reaches a page.
    const every = [...Object.values(details.items), ...Object.values(details.trinkets)].flatMap((detail) =>
      detailTexts(detail, words),
    );
    expect(every.length).toBeGreaterThan(2500);
    expect(every.filter((line) => /[<>]/.test(line) || line.trim() !== line || line === "")).toEqual([]);
  });
});

describe("the page's own lines, sent with it", () => {
  const own = {
    source: details.source,
    version: details.version,
    items: { "2": details.items["2"] },
    trinkets: {},
    birthright: {},
  };

  it("reads the block the server put in the head, in the file's own shape", () => {
    expect(readPageDetails()).toBeNull();
    sent(JSON.stringify(own));
    const found = readPageDetails()!;
    expect(found).toEqual(own);
    expect(detailFor(found, "item", 2)).toEqual(details.items["2"]);
    // Only this page's: another item's lines wait for the whole file.
    expect(detailFor(found, "item", 105)).toBeUndefined();
    expect(birthrightLines(found, "azazel")).toEqual([]);
  });

  it.each([
    ["not JSON", "{oops"],
    ["a list", "[]"],
    ["a word", '"hello"'],
    ["nothing", "null"],
    ["no version", JSON.stringify({ ...own, version: undefined })],
    ["a version that is not text", JSON.stringify({ ...own, version: 1 })],
    ["no items", JSON.stringify({ ...own, items: undefined })],
    ["trinkets as a list", JSON.stringify({ ...own, trinkets: [] })],
    ["no Birthright lines", JSON.stringify({ ...own, birthright: null })],
    ["an empty block", ""],
  ])("takes %s for no block at all, so the page still opens", (_, text) => {
    sent(text);
    expect(readPageDetails()).toBeNull();
  });

  it("reads nothing where there is no page", () => {
    expect(readPageDetails(new Document())).toBeNull();
  });
});

describe("loading them", () => {
  it("fetches the file once however many pages ask", async () => {
    const first = loadDetails();
    expect(loadDetails()).toBe(first);
    expect((await first).version).toBe(details.version);
    expect((await first).items["2"]).toEqual(details.items["2"]);
  });

  it("can be tried again after a fetch that failed", async () => {
    vi.resetModules();
    vi.doMock("@data/details.json", () => {
      throw new Error("offline");
    });
    const fresh = await import("./details");
    await expect(fresh.loadDetails()).rejects.toThrow();
    // Positive control for the retry: the same module, once the file can be had.
    vi.doUnmock("@data/details.json");
    await expect(fresh.loadDetails()).resolves.toHaveProperty("version", details.version);
  });
});
